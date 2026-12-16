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
    identityId: row.identit¶»§q«^