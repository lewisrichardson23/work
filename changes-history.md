# Changes History

A brief record of changes made to the StockTracker repository and its connected Supabase project.

## 2026-12-29 (UK local time)

- **00:41 — Navigation (PR #4):** Removed legacy page headers from StockTracker inner pages.
- **00:45 — Navigation (PR #5):** Replaced the JavaScript-injected navigation with navigation markup baked into each page, so it remains visible when JavaScript is disabled.
- **00:50 — Project checklist (PR #6):** Added `STOCKTRACKER-MASTER-CHECKLIST.md` to the repository root.
- **Time not recorded — Supabase login:** Changed the `login-user` Edge Function gateway setting from `verify_jwt=true` to `verify_jwt=false`. Kept its existing PIN verification, account checks, rate limits and lockout logic unchanged. Verified the function is ACTIVE at version 11.
- **Time not recorded — Documentation:** Created this history file so future changes can be recorded here.

---

For future work, add a short dated bullet with the UK local date and 24-hour time (HH:MM) describing each meaningful change made. Keep implementation status and outstanding tasks in `STOCKTRACKER-MASTER-CHECKLIST.md`.
