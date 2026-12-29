# Changes History

A brief record of changes made to the StockTracker repository and checks performed on its code, configuration and connected Supabase project.

**Formatting:** Bold entries are changes. Normal, non-bold entries are checks only. Use UK local date and 24-hour time (HH:MM). If an exact time cannot be verified, write "time not recorded" rather than estimating.

## 2026-12-29 (UK local time)

- **01:18 — Documentation:** Reordered this history so the newest entries appear first and the oldest entries appear last. Future entries must be added at the top of the dated section.
- 01:18 — Documentation verification check: Re-fetched `changes-history.md` from `main` and confirmed entries are ordered newest first, with the oldest known timed entries at the bottom; change entries remain bold and check entries remain normal text.
- 01:15 — Supabase stock-count workflow check: Inspected `submit_stock_count` and confirmed it always changes submitted drafts to `pending_approval`; it does not implement the agreed Level 2+ automatic-authorisation behaviour. The `submit_count_without_approval` permission is stored but is not checked by `has_location_permission`. Recorded as an outstanding workflow/permission fix; no live counts were changed.
- 01:15 — Supabase permission-model check: Confirmed the outstanding mismatch that `set_location_permission` accepts/stores `submit_count_without_approval`, while `has_location_permission` does not evaluate that key. No change made pending review of the intended Level 1/Level 2 count-submission rules.
- 01:15 — Supabase configuration limitation check: Reviewed the Auth leaked-password warning and the generated internal Auth-password design. Did not enable the setting without a safe registration/password-flow test. The connected tools do not expose Auth configuration controls or a complete Edge Function secret inventory; no secrets were deleted or rotated. Source review confirms `SUPABASE_SECRET_KEYS`, `SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_URL`, `AUTH_BRIDGE_SECRET` and `RATE_LIMIT_SECRET` are active dependencies across the deployed functions.
- 01:15 — Supabase Security Advisor check: The mutable-search-path warning for `role_level` is cleared. The 19 authenticated SECURITY DEFINER warnings remain because those RPCs are intentionally callable and protected by function-level authorisation; the two no-policy notices relate to backend-only tables. Leaked-password protection remains disabled.
- 01:15 — Supabase backend-table check: Confirmed `user_credentials` and `auth_rate_limits` both have RLS enabled, no SELECT/INSERT/UPDATE/DELETE grants for `anon` or `authenticated`, and the required `service_role` access. Their lack of RLS policies is intentional while browser roles have no table grants.
- 01:15 — Supabase security audit check: Re-reviewed the 19 authenticated-callable `public` SECURITY DEFINER RPCs and their grants, alongside six backend-only/trigger SECURITY DEFINER functions. No `anon` or `PUBLIC` EXECUTE grants were found; the 19 browser-callable RPCs retain their explicit checks or delegate to the reviewed authorisation helpers. The separate mutable-search-path finding on `role_level` is now fixed.
- 01:15 — Supabase runtime check: Exercised `save_stock_count_line` with an unauthenticated identity and a non-existent/unapproved identity; both were rejected by the authentication/approval guard before count lookup. No live stock-count data was changed. Tests using real approved, deactivated, permission-revoked and non-owner accounts remain outstanding.
- 01:15 — Supabase verification check: Confirmed `role_level` returns the expected levels (Staff 1, Team Leader 2, Deputy Manager/Head Chef 3, Manager 4, Admin 5; unknown role 0), both changed functions have an empty pinned `search_path`, and their EXECUTE grants remain unavailable to `anon` and `PUBLIC`.
- **01:15 — Supabase security fixes:** Applied migration `harden_role_level_and_registration_review_validation`. Set an empty, pinned `search_path` on `public.role_level(text)` and added an explicit NULL rejection for `p_decision` in `public.review_member_registration`.
- 01:12 — Supabase verification check: Re-read the deployed function definition and confirmed all four authorisation checks are present, the empty pinned `search_path` is retained, and EXECUTE grants remain limited to `authenticated`, `postgres` and `service_role`. No live draft data was modified; role-specific runtime scenarios remain to be tested.
- **01:12 — Supabase security fix:** Updated `public.save_stock_count_line` to require an authenticated, approved and active account, retain draft-owner and draft-status checks, and re-check the current `perform_stock_count` permission for the draft's location before saving. Applied as migration `harden_save_stock_count_line_authorization`.
- 01:09 — Documentation verification check: Re-fetched both root documents from `main` after updating them and confirmed the audit results and outstanding actions were recorded.
- **01:09 — Documentation:** Updated the master checklist with the first-pass SECURITY DEFINER source/grant review and the outstanding findings.
- 01:09 — Supabase security audit check: Reviewed source and effective EXECUTE grants for all 19 `public` SECURITY DEFINER functions callable by `authenticated`. All 19 have an empty pinned `search_path`; none are executable by `anon` or `PUBLIC`. Six additional `public` SECURITY DEFINER functions are restricted to backend roles. Identified a missing active/approved/permission recheck in `save_stock_count_line` and a NULL decision-validation gap in `review_member_registration`. No database changes were made.
- 01:09 — Project status check: Re-read `STOCKTRACKER-MASTER-CHECKLIST.md` and `changes-history.md` on `main` to confirm the current priority order and outstanding security-audit items.
- 01:08 — GitHub verification check: Re-fetched both root documentation files from `main` and confirmed the new formatting and logging rules were saved.
- **01:08 — Documentation:** Defined the change-history formatting rule: bold entries for changes and normal entries for checks; updated the ongoing recording requirement.
- **Time not recorded — Supabase function check:** Rechecked that `register-user` remains ACTIVE at version 9 with `verify_jwt=false` and `change-pin` remains ACTIVE at version 2 with `verify_jwt=true`.
- Time not recorded — Supabase function check: Verified `login-user` is ACTIVE at version 11 with `verify_jwt=false`; its existing PIN verification, account checks, rate limits and lockout logic remain in the function source.
- Time not recorded — Security audit check: Confirmed `AUTH_BRIDGE_SECRET` and `RATE_LIMIT_SECRET` are referenced by both login and registration functions. No secrets were deleted or rotated.
- Time not recorded — Security audit check: Confirmed `user_credentials` and `auth_rate_limits` have RLS enabled and table grants restricted to `service_role`; no direct `anon` or `authenticated` table grants were found.
- Time not recorded — Security audit check: Confirmed 19 SECURITY DEFINER functions are executable by authenticated users and all 19 have an empty, pinned `search_path`. Further authorisation review remains outstanding.
- Time not recorded — Supabase function check: Verified `login-user` gateway setting was changed from `verify_jwt=true` to `verify_jwt=false`.
- **Time not recorded — Documentation:** Created this history file so repository and Supabase work can be tracked.
- **00:50 — Project checklist (PR #6):** Added `STOCKTRACKER-MASTER-CHECKLIST.md` to the repository root.
- **00:45 — Navigation (PR #5):** Replaced the JavaScript-injected navigation with navigation markup baked into each page, so it remains visible when JavaScript is disabled.
- **00:41 — Navigation (PR #4):** Removed legacy page headers from StockTracker inner pages.

---

For every meaningful repository or connected Supabase action, record a dated and timed entry here. Record changes in **bold** and checks in normal, non-bold text. Keep implementation status and outstanding tasks in `STOCKTRACKER-MASTER-CHECKLIST.md`.
