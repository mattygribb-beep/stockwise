# Source Stack — launch readiness audit

**Audit date:** 16 December 2026  
**Repository:** mattygribb-beep/stockwise  
**Production project:** stockwise

## Build verification

The launch-readiness branch was checked in an isolated Vercel development sandbox.

- pnpm test: 157 passed, 0 failed
- pnpm typecheck: passed
- pnpm build: passed
- A pnpm lockfile was generated with the pinned pnpm 12.3.4 package manager. It is not included in this PR because the sandbox file export was truncated; the source repo remains buildable without it.

These checks verify the code build. They do not prove that external supplier websites, Amazon data or production integrations are currently available.

## Production database snapshot

Read-only audit of the production Neon branch:

| Measure | Result |
|---|---:|
| Active supplier offers | 6,151 |
| Supplier offers with a saved price | 4,279 |
| Supplier offers with an EAN | 440 |
| Offers carrying a commercial hold | 1,834 |
| Amazon catalogue candidates | 3,392 |
| Verified Amazon catalogue candidates | 35 |
| Master product identities | 72 |
| Confirmed / verified supplier identity links | 60 |
| Recorded buying opportunities before this build | 0 |

There are 20 configured suppliers. Sixteen currently have saved offers; four have no saved offers.

**Freshness is the principal launch blocker:** all 6,151 active offers were last seen more than 30 days ago. The latest successful supplier sync records found were from 24 October 2026. No supplier offer or Amazon public observation had been refreshed in the preceding 30 days.

Do not use saved supplier prices, stock status or availability as current buying evidence until the supplier catalogues have been refreshed and checked.

## Integrations

- Production Vercel environment has a production DATABASE_URL.
- No Amazon Selling Partner API credential variables were present in the production environment-variable list.
- The Buying Desk therefore relies on manual current fee/market checks and published-rate-card estimates where supported. A published estimate is not a live fee quote.
- No supplier ordering integration is configured. Source Stack records buying decisions and orders; it does not place orders for the user.

## Changes in this launch-readiness branch

- Added a database-backed buying-opportunities API using the existing buying_opportunities table.
- Buyer shortlists now save centrally rather than disappearing when the page is refreshed.
- Opportunity records can be marked as an order placed, moved through selling and completed, and given an actual sale price.
- Archiving preserves records in the database rather than deleting purchase history.
- Updated the README with the current operating safeguards.

The order-recording action is a log of an order the user has already placed. It is not a product approval or a substitute for the Buying Desk checks.

## Go-live checklist

1. Open Wholesale and run Sync all for the configured automatic suppliers.
2. Review every failed, partial, or incomplete sync. Manual-only suppliers need separate collection or direct supplier confirmation.
3. Check the supplier's live trade price, stock, case quantity, VAT basis, delivery charge and minimum order.
4. Verify exact brand, flavour/variant, unit size, barcode, Amazon ASIN and Amazon sell-pack count.
5. Complete the Buying Desk checks with current selling price, full Amazon fees, demand, competition, account eligibility, expiry and all landed costs.
6. Start with a small test order within the user's cash and exposure limits. Record the order only after it has actually been placed.
7. Enter actual sale prices and complete the outcome when sales are realised.

## Launch decision

**Code build: passing. Commercial data: not yet launch-ready.**

Source Stack can be used to review and prepare a shortlist, but it should not be treated as a live buying feed until the supplier syncs have been refreshed and current supplier and Amazon evidence has been checked.
