import { NextResponse } from 'next/server'
import { getSql } from '../../../lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const statusLabels: Record<string, string> = {
  shortlisted: 'Shortlisted',
  analysed: 'Analysed',
  purchased: 'Purchased',
  selling: 'Selling',
  completed: 'Completed',
  archived: 'Archived',
}

function parseNotes(value: unknown): Record<string, unknown> {
  if (typeof value !== 'string' || !value.trim()) return {}
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function toClient(row: any) {
  const qty = Math.max(1, Number(row.case_qty) || 1)
  const caseCost = Number(row.case_cost) || 0
  const notes = parseNotes(row.notes)
  const actualSell = Number(notes.actualSell)
  return {
    id: String(row.id),
    product: row.product,
    ean: row.ean || '',
    supplier: row.supplier,
    buy: caseCost > 0 ? caseCost / qty : 0,
    sell: Number(row.sell_price) || 0,
    qty,
    status: statusLabels[String(row.status || 'shortlisted').toLowerCase()] || 'Shortlisted',
    decision: row.decision || 'CONSIDER',
    ...(Number.isFinite(actualSell) && actualSell > 0 ? { actualSell } : {}),
    asin: row.asin || '',
    identityStatus: String(notes.identityStatus || 'UNVERIFIED'),
    finnStatus: String(notes.finnStatus || 'NOT READY'),
    offerId: String(row.supplier_offer_id),
    identityId: row.identity_id == null ? undefined : Number(row.identity_id),
  }
}

export async function GET() {
  try {
    const sql = getSql()
    const rows = await sql`
      SELECT id,identity_id,supplier,supplier_offer_id,product,asin,ean,status,decision,
             case_qty,case_cost,amazon_pack_qty,sell_price,notes
      FROM buying_opportunities
      WHERE status <> 'archived'
      ORDER BY updated_at DESC,id DESC
    `
    return NextResponse.json({ ok: true, opportunities: rows.map(toClient) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ ok: false, error: 'Unable to load saved opportunities' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const supplier = String(body.supplier || '').trim()
    const offerId = String(body.offerId || '').trim()
    const unitCost = Number(body.unitCost)
    const requestedQty = Number(body.caseQty)
    const amazonPackQty = Number(body.amazonPackQty || 1)
    if (!supplier || !offerId || !Number.isFinite(unitCost) || unitCost <= 0 ||
        !Number.isInteger(requestedQty) || requestedQty < 1 ||
        !Number.isInteger(amazonPackQty) || amazonPackQty < 1) {
      return NextResponse.json({ ok: false, error: 'Save a priced supplier offer with a valid case quantity.' }, { status: 400 })
    }

    const sql = getSql()
    const source = await sql`
      SELECT s.name AS supplier,o.supplier_product_id,o.product,o.case_qty,o.ean,pio.identity_id,pio.match_status AS identity_match_status
      FROM suppliers s
      JOIN supplier_offers o ON o.supplier_id=s.id
      LEFT JOIN product_identity_offers pio
        ON pio.supplier=s.name
       AND pio.supplier_offer_id=o.supplier_product_id::text
       AND pio.match_status IN ('confirmed','verified')
      WHERE s.name=${supplier}
        AND o.supplier_product_id=${offerId}
        AND o.is_active=true
      ORDER BY CASE WHEN pio.match_status='verified' THEN 0 ELSE 1 END
      LIMIT 1
    `
    if (!source.length) {
      return NextResponse.json({ ok: false, error: 'That supplier offer is no longer active. Refresh the catalogue before saving it.' }, { status: 409 })
    }

    const caseQty = Number(source[0].case_qty)
    if (!Number.isInteger(caseQty) || caseQty < 1 || requestedQty !== caseQty) {
      return NextResponse.json({ ok: false, error: 'The supplier case quantity has changed. Refresh the catalogue before saving it.' }, { status: 409 })
    }

    const notes = JSON.stringify({
      identityStatus: source[0].identity_match_status === 'verified' ? 'VERIFIED' : source[0].identity_match_status === 'confirmed' ? 'CONFIRMED' : 'UNVERIFIED',
      finnStatus: 'NOT READY',
      amazonPackQtyConfirmed: false,
      source: 'Buyer shortlist',
    })
    const inserted = await sql`
      INSERT INTO buying_opportunities
        (identity_id,supplier,supplier_offer_id,product,asin,ean,status,decision,case_qty,case_cost,amazon_pack_qty,notes)
      VALUES
        (${source[0].identity_id ?? null},${source[0].supplier},${offerId},${source[0].product},
         ${String(body.asin || '')},${String(source[0].ean || '')},'shortlisted','CONSIDER',
         ${caseQty},${Math.round(unitCost * caseQty * 100) / 100},${amazonPackQty},${notes})
      ON CONFLICT (supplier,supplier_offer_id) DO UPDATE
        SET identity_id=EXCLUDED.identity_id,product=EXCLUDED.product,asin=EXCLUDED.asin,ean=EXCLUDED.ean,
            status='shortlisted',decision='CONSIDER',case_qty=EXCLUDED.case_qty,case_cost=EXCLUDED.case_cost,
            amazon_pack_qty=EXCLUDED.amazon_pack_qty,sell_price=NULL,profit_per_sale=NULL,roi=NULL,margin=NULL,case_profit=NULL,
            updated_at=now(),notes=EXCLUDED.notes
        WHERE buying_opportunities.status='archived'
      RETURNING id,identity_id,supplier,supplier_offer_id,product,asin,ean,status,decision,
                case_qty,case_cost,amazon_pack_qty,sell_price,notes
    `
    let row = inserted[0]
    if (!row) {
      const existing = await sql`
        SELECT id,identity_id,supplier,supplier_offer_id,product,asin,ean,status,decision,
               case_qty,case_cost,amazon_pack_qty,sell_price,notes
        FROM buying_opportunities
        WHERE supplier=${supplier} AND supplier_offer_id=${offerId}
        LIMIT 1
      `
      row = existing[0]
    }
    return NextResponse.json({ ok: true, opportunity: toClient(row) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ ok: false, error: 'Unable to save this opportunity. Your existing records have been kept.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json()
    const id = Number(body.id)
    const status = String(body.status || '').toLowerCase()
    const allowed = new Set(['shortlisted','analysed','purchased','selling','completed','archived'])
    const hasActualSell = Object.prototype.hasOwnProperty.call(body, 'actualSell')
    const clearActualSell = hasActualSell && (body.actualSell === null || body.actualSell === '')
    const actualSell = Number(body.actualSell)
    if (!Number.isInteger(id) || id < 1 || (body.status !== undefined && !allowed.has(status)) ||
        (hasActualSell && !clearActualSell && (!Number.isFinite(actualSell) || actualSell <= 0))) {
      return NextResponse.json({ ok: false, error: 'Invalid opportunity update.' }, { status: 400 })
    }

    const sql = getSql()
    const current = await sql`SELECT notes,status FROM buying_opportunities WHERE id=${id} LIMIT 1`
    if (!current.length) return NextResponse.json({ ok: false, error: 'Opportunity not found.' }, { status: 404 })
    const notes = parseNotes(current[0].notes)
    if (clearActualSell) delete notes.actualSell
    else if (hasActualSell) notes.actualSell = Math.round(actualSell * 100) / 100
    const saleValue = clearActualSell ? 0 : hasActualSell ? actualSell : Number(notes.actualSell)
    const resultingStatus = body.status === undefined ? String(current[0].status || '') : status
    if (resultingStatus === 'completed' && !(saleValue > 0)) {
      return NextResponse.json({ ok: false, error: 'Enter the actual sale price before completing this outcome.' }, { status: 400 })
    }
    const nextStatus = body.status === undefined ? null : status
    const rows = await sql`
      UPDATE buying_opportunities
      SET status=COALESCE(${nextStatus},status),
          notes=${JSON.stringify(notes)},
          updated_at=now()
      WHERE id=${id}
      RETURNING id,identity_id,supplier,supplier_offer_id,product,asin,ean,status,decision,
                case_qty,case_cost,amazon_pack_qty,sell_price,notes
    `
    return NextResponse.json({ ok: true, opportunity: toClient(rows[0]) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ ok: false, error: 'Unable to update this opportunity.' }, { status: 500 })
  }
}
