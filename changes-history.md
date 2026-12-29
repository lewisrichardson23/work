# Changes History

A brief record of changes made to the StockTracker repository and its connected Supabase project.

## 2026-12-29

- **Navigation (PR #4):** Removed legacy page headers from StockTracker inner pages.
- **Navigation (PR #5):** Replaced the JavaScript-injected navigation with navigation markup baked into each page, so it remains visible when JavaScript is disabled.
- **Project checklist (PR #6):** Added `STOCKTRACKER-MASTER-CHECKLIST.md` to the repository root.
- **Supabase login:** Changed the `login-user` Edge Function gateway setting from `verify_jwt=true` to `verify_jwt=false`. Kept its existing PIN verification, account checks, rate limits and lockout logic unchanged. Verified the function is ACTIVE at version 11.
- **Documentation:** Created this history file so future changes can be recorded here.

---

For future work, add a short dated bullet describing each meaningful change made. Keep implementation status and outstanding tasks in `STOCKTRACKER-MASTER-CHECKLIST.md`.
