# Source Stack â€” launch readiness audit

**Audit date:** 16 December 2026  
**Repository:** mattygribb-beep/stockwise  
**Production project:** stockwise

## Build verification

The launch-readiness branch was checked in an isolated Vercel development sandbox.

- pnpm test: 157 passed, 0 failed
- pnpm typecheck: passed
- pnpm build: passed
- A pnpm lockfile is now committed alongside the pinned pnpm 12.3.4 package manager.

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

Do not use saved supplier pr¶»§q«^