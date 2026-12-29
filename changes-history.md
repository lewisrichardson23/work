# Changes History

A brief record of changes made to the StockTracker repository and checks performed on its code, configuration and connected Supabase project.

**Formatting:** Bold entries are changes. Normal, non-bold entries are checks only. Use UK local date and 24-hour time (HH:MM). If an exact time cannot be verified, write "time not recorded" rather than estimating.

## 2026-12-29 (UK local time)

- **00:41 — Navigation (PR #4):** Removed legacy page headers from StockTracker inner pages.
- **00:45 — Navigation (PR #5):** Replaced the JavaScript-injected navigation with navigation markup baked into each page, so it remains visible when JavaScript is disabled.
- **00:50 — Project checklist (PR #6):** Added `STOCKTRACKER-MASTER-CHECKLIST.md` to the repository root.
- **Time not recorded — Supabase login:** Changed the `login-user` Edge Function gateway setting from `verify_jwt=true` to `verify_jwt=false`.
- Time not recorded — Supabase function check: Verified `login-user` is ACTIVE at version 11 with `verify_jwt=false`; its existing PIN verification, account checks, rate limits and lockout logic remain in the function source.
- Time not recorded — Supabase function check: Rechecked that `register-user` remains ACTIVE at version 9 with `verify_jwt=false` and `change-pin` remains ACTIVE at version 2 with `verify_jwt=true`.
- Time not recorded — Security audit check: Confirmed 19 SECURITY DEFINER functions are executable by authenticated users and all 19 have an empty, pinned `search_path`. Further authorisation review remains outstanding.
- Time not recorded — Security audit check: Confirmed `user_credentials` and `auth_rate_limits` have RLS enabled and table grants restricted to `service_role`; no direct `anon` or `authenticated` table grants were found.
- Time not recorded — Security audit check: Confirmed `AUTH_BRIDGE_SECRET` and `RATE_LIMIT_SECRET` are referenced by both login and registration functions. No secrets were deleted or rotated.
- **Time not recorded — Documentation:** Created this history file so repository and Supabase work can be tracked.
- **01:08 — Documentation:** Defined the change-history formatting rule: bold entries for changes and normal entries for checks; updated the ongoing recording requirement.
- 01:08 — GitHub verification check: Re-fetched both root documentation files from `main` and confirmed the new formatting and logging rules were saved.
- 01:09 — Project status check: Re-read `STOCKTRACKER-MASTER-CHECKLIST.md` and `changes-history.md` on `main` to confirm the current priority order and outstanding security-audit items.

---

For every meaningful repository or connected Supabase action, record a dated and timed entry here. Record changes in **bold** and checks in normal, non-bold text. Keep implementation status and outstanding tasks in `STOCKTRACKER-MASTER-CHECKLIST.md`.
