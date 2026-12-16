# Source Stack

**FIND IT. SOURCE IT. KNOW THE NUMBERS.**

Source Stack is a private buying-intelligence workspace for UK resellers. It brings supplier discovery, product identity review, buying economics and purchase tracking into one workflow.

## Core workflow

1. Find a product in saved supplier catalogues.
2. Verify the exact brand, variant, size, barcode, Amazon listing and sell pack.
3. Check the current supplier quote, VAT basis, carriage, minimum order and availability.
4. Check current Amazon selling price, fees, demand, competition, account eligibility and expiry requirements.
5. Apply the buying rules and available-cash limits before deciding.
6. Record an order after it has actually been placed, then track selling and completed outcomes.

Source Stack does not place supplier orders or approve a purchase solely from a fuzzy product match.

## Current build

- Supplier catalogue collection and change history
- EAN/UPC and Amazon identity review with protected verified matches
- Buyer search with single-source leads and match explanations
- Buying Desk with FBA/FBM comparisons, cost assumptions, evidence expiry and budget controls
- BUY / TEST BUY / CONSIDER / WALK AWAY decision framework
- Database-backed opportunity and purchase lifecycle
- Mobile barcode scanner
- Supplier sync safeguards for partial or failed collections

## Operational launch warning

The production database has saved supplier records, but catalogue freshness must be checked before every buying session. A saved offer is not proof that the supplier still has the stock or price. Public discovery records marked as commercially held are not trade quotes.

Amazon fee estimates from a published rate card are estimates, not live account-specific fee quotes. Confirm the full fee stack, demand, competition and selling eligibility using current Amazon/SellerAmp evidence before placing an order.

See the launch-readiness checklist in docs/launch-readiness-2026-12-16.md for the latest production audit and remaining setup steps.

## Tech

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- Lucide icons
- pnpm 12

## Run locally

Install dependencies with pnpm install, then start the development server with pnpm dev. Open localhost on port 3000.

## Test and build

Run pnpm test, pnpm typecheck and pnpm build before deploying.

## Deploy

The project is designed for GitHub to Vercel deployment. Keep production access protection enabled; the workspace contains private commercial and buying information.

## Commercial code

No open-source licence is granted at this stage. All rights are reserved by the repository owner unless a licence is added later.
