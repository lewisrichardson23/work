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
- 01:09 — Supabase security audit check: Reviewed source and effective EXECUTE grants for all 19 `public` SECURITY DEFINER functions callable by `authenticated`. All 19 have an empty pinned `search_path`; none are executable by `anon` or `PUBLIC`. Six additional `public` SECURITY DEFINER functions are restricted to backend roles. Identified a missing active/approved/permission recheck in `save_stock_count_line` and a NULL decision-validation gap in `review_member_registration`. No database changes were made.
- **01:09 — Documentation:** Updated the master checklist with the first-pass SECURITY DEFINER source/grant review and the outstanding findings.
- 01:09 — Documentation verification check: Re-fetched both root documents from `main` after updating them and confirmed the audit results and outstanding actions were recorded.
- **01:12 — Supabase security fix:** Updated `public.save_stock_count_line` to require an authenticated, approved and active account, retain draft-owner and draft-status checks, and re-check the current `perform_stock_count` permission for the draft's location before saving. Applied as migration `harden_save_stock_count_line_authorization`.
- 01:12 — Supabase verification check: Re-read the deployed function definition and confirmed all four authorisation checks are present, the empty pinned `search_path` is retained, and EXECUTE grants remain limited to `authenticated`, `postgres` and `service_role`. No live draft data was modified; role-specific runtime scenarios remain to be tested.

---

For every meaningful repository or connected Supabase action, record a dated and timed entry here. Record changes in **bold** and checks in normal, non-bold text. Keep implementation status and outstanding tasks in `STOCKTRACKER-MASTER-CHECKLIST.md`.
