### Global Stock detail, global tags and multiple pack configurations — V0.1.0, 2026-12-31

- [x] Replace the Global Stock table with a mobile-friendly product list matching Stock Checks: product display name, a blank secondary SKU line, and calculated global stock quantity.
- [x] Open a product detail overlay on selection. Keep the close button at the top-right and the edit pencil directly beneath it. Product fields are read-only until editing is enabled; ID, global stock, location quantities and last-updated information remain read-only.
- [x] Include SKU, display name, name, description, container type, brand, category, minimum stock, unit size and unit-size measurement, global tags and pack configurations in the product detail interface.
- [x] Require search-first selection for container types, brands, categories and global tags. Only offer creation when the search has no matching result. Store container singular and plural forms explicitly; do not guess plurals by appending letters.
- [x] Keep global tags in the shared catalogue. Migrate the 12 unique product/tag associations represented by the existing 28 location-specific tag links into product_tags; retain old location-tag records for compatibility while the new app uses global assignments.
- [x] Add global tag deactivation review: list every product currently using the tag and offer an existing replacement tag. Replacements update current assignments only; without a replacement, existing links remain attached to the inactive tag. Retain historical tag-assignment rows.
- [x] Move pack configurations out of products into product_pack_sizes, allowing multiple active sizes per product (for example 24 and 36). Retain configuration records when deactivated.
- [x] Remove unit, pack_size and pack_unit from products. Add display_name, unit_size and unit_size_unit; keep container_type as the singular container name.
- [x] Update Stock Check so the count modal has one full-pack input for every active pack configuration and one loose-container input. Calculate the total in individual containers and display the stored plural form (for example Bottles or Glasses).
- [x] Store each counted pack configuration and its pack-size snapshot in stock_count_line_pack_counts, alongside the calculated individual-container total. Preserve existing count lines and drafts.
- [x] Keep Global Stock totals calculated from stock_levels; do not add a separately editable global quantity. Collapse the location breakdown by default.
- [x] Show equivalent full packs and loose containers using the smallest active pack configuration. These are mathematical equivalents, not a record of physically sealed packs; actual sealed-pack balances are not yet tracked.
- [x] Apply database RLS to the new catalogue and count-breakdown tables. Revoke direct anon/authenticated INSERT/UPDATE/DELETE/TRUNCATE grants; use permission-checked RPCs only. Direct catalogue creation/deactivation RPCs also enforce the relevant no-approval permission setting.
- [x] Update the existing location stock, Add Stock, Withdraw Stock and stock-approval interfaces to use container type and unit-size metadata instead of the removed products.unit field.\n- [ ] Test the V0.1.0 Global Stock and Stock Check interfaces on iPhone and desktop, including create/edit, search-before-create, tag replacement/deactivation, multiple pack sizes, mixed-pack counts, draft resume and approval.
- [ ] If actual sealed-pack balances are required later, extend location stock balances and movement history to retain physical pack counts as well as individual-container totals.

### Global Stock and product lifecycle — agreed 2026-12-30

- [x] Add homepage Stock Checks and Global Stock tiles side by side, matching the location tile dimensions and styling.
- [x] Build the Global Stock page with a cross-location stock table limited to locations the signed-in user can view; stock rows are fetched through the existing Supabase RLS policy.
- [x] Add product search, category and active/discontinued filters, plus product and location/unit summary figures.
- [x] Add permission-controlled product creation, editing and discontinuation controls using the existing secure submit_product_change RPC.
- [x] Make Management → Manage Products link to Global Stock instead of maintaining a separate product-management interface.
- [x] Establish and implement the product lifecycle rule: products must never be permanently deleted. Removing a product means changing its status to discontinued; retain the product record and its historical stock/count/movement references. No browser delete operation is present.
- [x] Exclude discontinued products from the default active-stock catalogue view while retaining an All products / Discontinued filter for authorised users.
- [x] Reuse the existing secure product-change request/review RPC and granular create_products/edit_products/deactivate_products permission model; no direct browser table writes or RLS bypass added.
- [x] Increment the shared version from V0.0.7 to V0.0.8 and retain the shared version-check script on the new page.
- [ ] Test the live Global Stock page on iPhone and other screen sizes; verify adding, editing and discontinuing products through the signed-in Admin account.

### Stock Check location dropdown concurrency fix — 2026-12-30

- [x] Ensure simultaneous location-load requests share and await the same in-flight Supabase request instead of returning a temporarily empty location list.
- [x] Preserve the existing active-location query, permission filtering and selected-location behaviour.
- [x] Increment the shared release version from V0.0.6 to V0.0.7.
- [ ] Verify the live Stock Check starting-location dropdown displays all four locations for Admin and the permitted locations for staff roles.

### Homepage navbar position correction — 2026-12-30

- [x] Restore the homepage header to the shared navbar's original horizontal flex layout.
- [x] Group the StockTracker heading and version label so the version sits immediately beneath the heading without becoming a separate navbar item.
- [x] Keep the existing right-hand navbar controls inline in their original position and preserve their shared sizing rules.
- [x] Keep the homepage heading and navbar padding/positioning unchanged apart from the additional version line beneath the heading.
- [x] Increment the shared version from V0.0.5 to V0.0.6.
- [ ] Verify the live homepage header and navbar dimensions on iPhone and desktop.

### Homepage heading and navbar sizing correction — 2026-12-30

- [x] Keep the homepage header as a block layout so the version line sits directly beneath StockTracker and cannot become a second flex/navbar item.
- [x] Match the version text size and weight to the My Profile tile label.
- [x] Remove the visible “Checking version…” placeholder; populate the line only after the shared manifest has loaded.
- [x] Leave shared navbar and account-control sizing unchanged.
- [x] Increment the shared version from V0.0.4 to V0.0.5.
- [ ] Verify the live homepage header and navbar dimensions on iPhone and desktop.

### Homepage version label — 2026-12-30

- [x] Display the published version directly below the small StockTracker homepage heading.
- [x] Read the label from the same `version.json` manifest used by the update checker, rather than maintaining a separate hard-coded number.
- [x] Increment the shared release version from V0.0.3 to V0.0.4 for this meaningful homepage change.
- [ ] Verify the label and update banner against the live GitHub Pages deployment on iPhone and desktop.

### Versioning and navigation update checks — agreed 2026-12-30

- [x] Establish the release rule: every meaningful StockTracker change must increment the shared version by 0.01 (for example, V0.0.3 to V0.0.4). Apply the increment as part of the same change, not later.
- [x] Require a fresh version-manifest check whenever a user navigates to another page, as well as on page load and the existing periodic check. The update banner must be able to notify users promptly on every supported device/browser.
- [ ] Implement and verify the navigation-triggered check across internal page links, browser back/forward navigation and supported browsers.
- [ ] Verify each release increments the manifest exactly once and that users on older versions are offered the update.

### Stock Check location loading fix — 2026-12-30

- [x] Increment the shared version manifest to V0.0.3 so existing devices receive an update notification for this fix.

- [x] Declare the Stock Check initialisation guard so the page can enter its asynchronous initialisation routine.
- [x] Confirm four active locations are present in Supabase.
- [ ] Verify the live Stock Check dropdown populates with the locations on the website.

### Cross-device update notification — 2026-12-30

- [x] Add central StockTracker version file, initially V0.0.2.
- [x] Add a slim update banner showing the installed and available versions.
- [x] Add a version checker to all 21 StockTracker HTML pages.
- [x] Add a service worker using network-first requests for current site assets and page content, with cache fallback for offline use.
- [ ] Verify update detection, activation and reload across Safari, Chrome and other supported browsers/devices.

### Homepage tile vertical spacing — 2026-12-30

- [x] Set a consistent 14px vertical gap between the Stock Check tile and the first location row.
- [x] Set a consistent 14px vertical gap between the final location row and My Profile.
- [ ] Confirm the spacing visually on iPhone and desktop.

### Navbar theme control sizing — 2026-12-30

- [x] Make the theme dropdown match the My Profile and Sign out navbar controls in width, height, alignment and visual sizing; hide the redundant visible Theme label while retaining its accessible select label.
- [ ] Confirm the three controls appear equal-sized on iPhone and desktop.

### Generic Locations CSS and script path correction — 2026-12-30

- [x] Correct the generic locations page asset paths to resolve shared CSS and JavaScript from the repository root assets directory.
- [ ] Confirm the page styling and scripts load in the live GitHub Pages deployment on iPhone and desktop.

### Navbar account layout and All Locations page — implemented 2026-12-30

- [x] Move the site-wide System/Light/Dark theme selector to the top row of the right-hand navbar account stack.
- [x] Place My Profile and Sign out directly beneath the theme selector on authenticated pages.
- [x] Make the navbar account stack responsive so it wraps and resizes according to the available page width and the controls present on each page.
- [x] Use the generic /stocktracker/locations/ route for all selected locations; the location identity is supplied only by the location query parameter.
- [x] Keep the location selector on the generic Locations page so each selected location shows its own stock summary and actions; pass the selected location slug through to the stock action pages.
- [x] Redirect the old /locations/warehouse/ overview URL to locations/ so old bookmarks continue to work.
- [ ] Browser-test the navbar layout and All Locations route on iPhone and desktop, including location-specific action links.

# Warehouse
# STOCK TRACKER – MASTER DEVELOPMENT CHECKLIST

**Current project:** StockTracker  
**Backend:** Existing Supabase project  
**Website structure:** Separate homepage, location, Management and Profile pages  
**Assets:** Separate StockTracker and Till System directories  
**Development approach:** Mobile-first, iPhone-friendly, secure server-side permissions

**Status:** ☑ Complete · ~ Partially complete / needs verification · ☐ Outstanding

## Current development status
- PR #4 merged: removed legacy headers from StockTracker inner pages.
- PR #5 merged: standard navigation is baked directly into each inner HTML page; the JavaScript navigation injector was removed. The navbar renders without JavaScript; sign-out still requires JavaScript to end the Supabase session.
- PR #6 merged: master development checklist added to the repository root.
- Deployed `create-test-accounts` as an Admin-only Edge Function (ACTIVE v2, JWT verification ON) and added an Admin-only Test Accounts page under Management. The ten test profiles have now been created through the Admin session; the user supplied all ten one-time PINs. Database verification confirms each profile's role, department, approval status, active status and presence of a PIN credential record. The PINs are not stored in this repository.
- Keep this checklist updated whenever a task is completed, a new requirement is agreed, or priorities change. Do not mark work complete until implemented and verified.
- The permission foundation and server-side approval workflow were applied to Supabase on 2026-12-29. Manager Permission Settings and Stock Approvals pages were added; actual iPhone/browser UI testing remains outstanding.
- Product permission refinements agreed on 2026-12-29 were implemented in the live database on 2026-12-30. The former broad `manage_products` permission is retired; separate Create, Edit and Deactivate permissions now exist with the agreed Level 2 and Level 3+ defaults. The product page and Manager permission UI still need implementation and testing.
- Product security migration `product_change_approval_security` applied to Supabase on 2026-12-30. It adds product metadata fields, a global stock-tag catalogue and per-location product-tag association table, a product-change request queue, and secured submission/review RPCs. Authenticated direct INSERT/UPDATE/DELETE access has been removed from `products`, `categories` and `product_locations`; safe reads remain. The application must use the new RPCs for product changes. Product-location assignment/tag write RPCs and the Manage Products UI are still outstanding.
- Record every meaningful change and every check performed in the root changes-history.md, using UK local date and 24-hour time (HH:MM). Format change entries in **bold** and check-only entries in normal, non-bold text. If an exact time cannot be verified, write “time not recorded”; never guess.
### Revised Stock Check workflow and site-wide themes — in progress 2026-12-30

- [x] Add a persistent site-wide theme selector with System, Light and Dark options. Store the preference locally and apply shared theme tokens across StockTracker pages through the common stylesheet and bootstrap.
- [x] Fix the product-loading permission error: grant SELECT on public.stock_count_lines to authenticated while retaining RLS and the existing row policy. No direct INSERT/UPDATE/DELETE grant was added.
- [x] Replace the previous single-location Stock Check page with a two-stage setup/count workflow. Setup asks for a starting location and tag filters; product counting starts only after Continue is selected.
- [x] Hide the starting-location selector during counting. The counting stage shows the current location, tag filters, search, product cards and location progress.
- [x] Add a persistent server-side multi-location stock-check session, selected-product records, per-location count records and secure RPCs to create, complete and submit the session.
- [x] Require every accessible location holding one or more selected products to be counted before final submission. Submit the whole session in one database transaction; if any location requires approval, all location counts remain pending and no part of that session is applied early.
- [x] Seed the global tag catalogue with 7 tags and migrate 12 unique product/tag assignments from the existing 28 location-specific links into the new global product_tags table.
- [ ] Add session-level grouping to the Management approval interface so approvers can review and approve/reject a multi-location session as one unit. The current session submission creates the location count records for the existing approval queue.
- [x] Add controlled brand, category and container-type catalogues; brand and category are separate from global tags. Product creation/editing supports search-first global tag assignment and only offers a new tag when no matching result exists.
- [ ] Browser-test the setup tag dropdown, product selection, each location's count, draft resume, final submission, atomic approval behaviour and both themes on iPhone and desktop. JavaScript syntax and static element-ID checks have passed; live browser interaction has not yet been tested.
- [ ] Extend location stock balances and movement history to retain physical pack/loose balances as well as the canonical individual-container total. The current count-line breakdown is retained separately; Global Stock currently displays equivalent packs, not actual sealed-pack balances.

### Previous single-location Stock Check implementation — superseded 2026-12-30

- [x] Add a separate Stock Check section to the homepage, outside the storage-location tiles; show it only when the user can count at least one accessible location.
- [x] Create the dedicated `stocktracker/stock-check/` page with a location dropdown limited to locations where the user can perform a count.
- [x] Remove the Confirm Stock action from each location homepage; keep the old Confirm Stock URL as a redirect to the dedicated Stock Check page.
- [x] Show an alphabetical, searchable list of tappable product cards; do not show current stock quantities or expected quantities during counting.
- [x] Open a modal over the product list with a dimmed and blurred background.
- [x] Populate the pack-size dropdown only from the product's saved `products.pack_size` value. The current catalogue supports one saved pack size per product; no pack size means full-pack entry and its selector are disabled.
- [x] Put Full Packs and Loose Bottles inputs side by side. Unentered quantities remain blank; an explicitly entered zero is valid.
- [x] Calculate the total automatically as the sum of (full packs × each configuration size) plus loose containers, and display the individual-container total prominently.
- [x] Make Confirm a large, touch-friendly action at the bottom right. On confirmation, save the pack/loose breakdown and calculated individual-unit total to the count line, mark the product counted and close the modal.
- [x] Show count progress, counted/total products and completion percentage; prevent review/submission while any product is uncounted.
- [x] Connect review and submission to the existing secure stock-count approval workflow. Existing approval rules remain server-enforced.
- [x] Retain each pack configuration count and its pack-size snapshot in stock_count_line_pack_counts; stock_count_lines.counted_quantity remains the canonical individual-container total. Physical pack/loose balances in stock_levels and stock_movements remain outstanding.
- [ ] Test the complete flow on iPhone and desktop, including location switching, refresh/resume, zero quantities, products with and without saved pack sizes, approval-required counts and automatic approval.
- [ ] Add durable offline/IndexedDB recovery and cross-user overlapping product/location draft protection; the current page relies on the server-side draft and saves each product when Confirm is pressed.


### Authentication and homepage session restoration — 2026-12-30
- [x] Add an explicit `hidden` property and `aria-hidden` state when switching authentication panels, and version the homepage authentication script URL to prevent stale browser-cached JavaScript from keeping the checking panel visible.
- [ ] Confirm on iPhone that the checking panel disappears completely once the homepage tiles appear; investigate runtime errors if it remains visible.

- [x] Keep the login and registration interface hidden while Supabase checks for a saved session.
- [x] Show a neutral “Checking your session...” state during restoration instead of briefly displaying the login form.
- [x] Send an authenticated, approved and active user directly to the homepage once the session and profile are validated.
- [x] Show the login screen only when no valid session exists or the session cannot be restored; retain the existing waiting screen for pending, rejected or inactive accounts.
- [ ] Browser-test first load, refresh, Home navigation, expired sessions, sign-out and pending/inactive accounts on iPhone and desktop.

### Shared location routing — 2026-12-30

- [x] Use the existing shared location interface for every active location; do not require a separate GitHub Pages folder for each database location.
- [x] Homepage location tiles open the shared location page and pass the selected database slug in the URL.
- [x] Resolve the requested slug against locations the signed-in user is authorised to access. Keep the selected location when navigating between stock actions by storing its slug locally; an explicit homepage selection takes priority. Invalid or inaccessible slugs fall back safely to an accessible location with a clear message.
- [x] Show the selected location name in the shared location page heading and browser title.
- [ ] Browser-test all location tiles and confirm View Stock, Add Stock, Withdraw Stock and History stay scoped to the selected location on iPhone and desktop; separately test the Stock Check location dropdown and count workflow.

### Temporary test data seeded (2026-12-30)
- [x] Created temporary locations: Drinks Cupboard, Burger Van and Shack. They are active, assigned to department `both` for test visibility, and have View/Add/Withdraw/Confirm/History location toggles enabled.
- [x] Created six clearly labelled dummy products, all named with the `TEST - ` prefix and SKUs `TEST-DRINK-001` through `TEST-DRINK-006`: Coca-Cola 330ml Can, Still Water 500ml Bottle, Orange Juice 1L Carton, Lemonade 330ml Can, Energy Drink 250ml Can and Tonic Water 200ml Bottle.
- [x] Assigned the products across the three test locations (14 product-location assignments) and seeded 14 stock balances with varied non-zero quantities.
- [ ] Before go-live, remove all six `TEST-DRINK-%` products and their stock/assignment rows, then remove the three temporary locations after confirming no remaining references. Do not delete or alter the existing Warehouse location or any future real products.
- [ ] Test the location pages, stock lists and count flow using the dummy data. The current database stock model stores integer individual units; pack/loose representation remains part of the future agreed redesign.

### Site-wide design standard — Apple Human Interface Guidelines principles (2026-12-30)

- [ ] Use Apple's Human Interface Guidelines as a design reference for all StockTracker pages: https://developer.apple.com/design/human-interface-guidelines/. Apply the underlying principles to a responsive web application; do not copy native iOS-only components or styling blindly.
- [ ] **Responsive and adaptive layout:** Every page must adapt to the available viewport on phones, tablets and desktops. Avoid fixed page, component or table widths/minimum widths that cause overflow. Rearrange content when needed; do not simply shrink everything.
- [ ] **No unnecessary hard sizing limits:** Use fluid sizing, flexible grid/flex layouts, wrapping and content-aware dimensions. Sensible maximum widths are allowed only where they improve readability and still fit smaller viewports. No horizontal page scrolling; wide tables must become usable mobile layouts rather than forcing sideways scrolling.
- [ ] **Clarity and simplicity:** Prioritise the user's task, clear page hierarchy, descriptive labels, obvious primary actions and uncluttered screens. Keep advanced or infrequent options out of the way until needed.
- [ ] **Consistency and predictability:** Reuse common navigation, headers, typography, spacing, buttons, form controls, status indicators, dialogs and interaction patterns across the application.
- [ ] **Feedback and user control:** Clearly communicate saving, synchronisation, pending approval, success, rejection and failure. Never display a saved/success state before the server confirms it. Provide clear confirmations for consequential actions and safe recovery from mistakes.
- [ ] **Efficient data entry:** Minimise typing, use appropriate choices and defaults, validate input clearly, identify required fields, and distinguish blank/unentered values from valid zero values. Do not ask users to re-enter information already known by the system.
- [ ] **Accessibility:** Support readable text and text enlargement, sufficient contrast, appropriately sized touch targets, keyboard navigation and screen readers. Never communicate status through colour alone; pair colour with text and/or a recognisable icon.
- [ ] **Search and navigation:** Make frequently used search easy to find, keep search behaviour and scope clear, and make navigation predictable on every page.
- [ ] **Workplace-first implementation:** Keep staff workflows fast and practical during busy shifts. Prefer clarity, speed, reliability and task completion over decorative effects or unnecessary animation.
- [ ] **Responsive and usability audit:** Audit every StockTracker HTML page and shared/inline stylesheet for fixed widths, minimum widths, overflow and non-responsive components. Test narrow and standard phones, tablet and desktop, including enlarged text, keyboard use and representative long content.
- [ ] Existing responsive findings: `assets/stocktracker/css/warehouse.css` applies `min-width:600px` to shared tables, including in its mobile media query; `stocktracker/management/approve-members.html` applies a 650px table minimum on mobile; `stocktracker/management/permissions.html` has fixed minimum widths and a horizontally scrolling permission grid. These are audit findings, not yet a site-wide fix.
- [ ] Do not mark this design standard complete until implementation and cross-device/accessibility checks have been completed across all pages.

## PHASE 1 – DATABASE & SECURITY

### Database foundations
- [x] Create Supabase project
- [x] Create initial database tables
- [x] Set up initial user authentication
- [x] Enable registration approval system
- [x] Create stock movement system
- [x] Add account security fields
- [x] Create role hierarchy
- [x] Verify Admin account and role level
- [x] Create locations database table
- [x] Add multi-location stock levels
- [x] Add location-specific stock movement support
- [x] Add location action settings
- [x] Add account approval and active-status fields

### Supabase security audit — initial findings (2026-12-29)
- [x] Confirmed the connected project is the existing `njledggjcapqctmabras` project and is ACTIVE_HEALTHY.
- [x] Listed deployed Edge Functions: `login-user` (JWT verification OFF), `register-user` (JWT verification OFF), `change-pin` (JWT verification ON), and `create-test-accounts` (JWT verification ON; Admin-only checks in source). No active bootstrap-named Edge Function is deployed.
- [~] Review Edge Function source and authentication flow — initial review underway; `register-user` is intentionally public-facing and contains its own registration validation/rate limiting; `login-user` uses server-side PIN verification and rate limiting; `change-pin` verifies the bearer session and current PIN; `create-test-accounts` requires a valid JWT and independently checks that the caller is an approved, active Admin.
- [~] Review the custom Edge Function secret inventory. The user confirmed the three custom secrets are `AUTH_BRIDGE_SECRET`, `RATE_LIMIT_SECRET` and `BOOTSTRAP_ADMIN_SECRET`. Source review confirms `AUTH_BRIDGE_SECRET` is an active dependency of `login-user`, `register-user` and the new `create-test-accounts` function; `RATE_LIMIT_SECRET` is an active dependency of `login-user` and `register-user`. `BOOTSTRAP_ADMIN_SECRET` has no reference in any of the three active Edge Functions or the StockTracker GitHub repository. Its use by any external or one-off bootstrap process has not been ruled out; do not delete it until that is confirmed.
- [x] Review all 19 authenticated-callable `public` SECURITY DEFINER RPC bodies and effective grants, plus six backend-only/trigger SECURITY DEFINER functions. No `anon` or `PUBLIC` EXECUTE grants were found; browser-callable RPCs have explicit checks or delegate to reviewed authorization helpers. The 19 advisor warnings remain because these RPCs are intentionally exposed to signed-in users.
- [x] Fixed `public.role_level(text)` mutable search_path finding by pinning an empty search path; verified all role-level mappings and confirmed the advisor warning cleared.
- [~] Reviewed leaked-password protection warning. It remains disabled; because the app uses internally generated Auth passwords behind PIN login, enabling it without testing registration and password-update flows could disrupt account creation/login. Requires a safe end-to-end test before changing the Auth setting.
- [x] Confirmed backend-only tables `auth_rate_limits` and `user_credentials` have RLS enabled, no browser-role table grants, and service-role access only. No direct RLS policies are needed while browser roles have no table privileges.

### Supabase permissions audit — live database findings (2026-12-29)
- [x] Reconnected successfully to the healthy Supabase project; read-only database identity check returned the PostgreSQL database and postgres connection role.
- [x] Inspected all public tables, columns, row counts, keys and RLS-enabled status. Confirmed the three configurable permission tables exist but are currently empty: `user_location_permissions`, `user_global_permissions`, and `user_department_permissions`.
- [x] Inspected live RLS policies and browser table grants. Existing policies still contain broad role-based Manager/Admin rules for locations, products, categories, product-location assignments, profiles and management records. Permission-table rows are SELECT-only for authenticated users; changes must go through authorised backend functions. `admin_audit_log` has an authenticated SELECT grant but its RLS policy restricts rows to Admins.
- [x] Inspected core permission and stock-count RPC definitions. `has_location_permission` checks location action toggles and per-user location rows, with a hard-coded Admin bypass; it does not derive defaults from role and does not evaluate `submit_count_without_approval`. `set_location_permission`, `set_global_permission` and `set_department_approval_permission` exist. Each prevents self-editing and requires non-Admin actors to outrank/manage the target and already hold the permission they are granting. The global setter does not whitelist permission keys. The department setter requires the actor to already hold approval responsibility for the same department. These rules may prevent initial permission assignment because all three permission tables are currently empty.
- [x] Confirmed `can_review_stock_count` requires an approved/active account, Level 2+ and an explicit department approval row, matching FOH/BOH to the location; Admin is separately allowed. `create_stock_count` and `save_stock_count_line` check the current location count-taking permission and drafts are owner-bound.
- [x] Confirmed `submit_stock_count` always moves a completed draft to `pending_approval`; agreed Level 2+ automatic authorisation is not implemented. `approve_stock_count` and `reject_stock_count` use the department review helper and prevent self-review except for Admin. Approval applies counted quantities and writes stock movements/events; rejection leaves stock unchanged. Undo approval is Manager-level or above and checks stock has not changed since approval.
- [x] Reviewed `record_stock_movement`: it requires an approved/active authenticated user, checks the relevant location action permission, requires an active product assigned to that location, locks the stock row, prevents withdrawals beyond available stock, and records previous/new quantities.
- [x] Enumerated public RPC EXECUTE grants: permission and stock workflow functions are callable by `authenticated`, `postgres` and `service_role`; authentication and permission checks therefore depend on each function's own body. Backend-only PIN/rate-limit and trigger functions are restricted to `postgres` and `service_role`.
- [x] Re-listed deployed Edge Functions: `register-user` ACTIVE v9 / JWT OFF, `login-user` ACTIVE v11 / JWT OFF, `change-pin` ACTIVE v2 / JWT ON, and `create-test-accounts` ACTIVE v2 / JWT ON.
- [x] At the time of this read-only audit, the full permission overhaul remained outstanding. This finding is superseded by the later implementation recorded below: the permission catalogue/defaults, whitelisted permission keys, Manager setters, department/location overrides, RLS enforcement and stock approval workflows have since been applied and tested.

### Agreed permission design — implemented foundation (2026-12-29)

The agreed model below is now seeded in Supabase and enforced by database functions/RLS. Manager and Admin retain fixed top-level authority; the Manager can configure operational roles L1-L3, individual users and location/department overrides.

- [x] **Level 1 Staff (FOH/BOH):** Can view stock/history and submit stock additions, withdrawals and counts, but all three operational actions require approval before they take effect. Additions and withdrawals create pending requests; counts remain pending approval. No live stock change occurs before approval.
- [x] **Level 2 Team Leaders (FOH/BOH):** Have Management access. Can approve Level 1 additions, withdrawals and counts only within their own department.
- [x] **Level 3 Head Chef (BOH) / Deputy Manager (FOH):** Have Management access and can approve Level 1 additions, withdrawals and counts in either department.
- [x] **Level 4 Manager:** Has full operational and management authority across FOH and BOH. Can change L1-L3 role defaults, individual user permissions, department approval responsibilities and per-location overrides. Manager/Admin authority defaults are protected from accidental self-lockout.
- [x] **Level 5 Admin:** Retains full system-administration authority.
- [x] **Location permissions:** Per-user location overrides are nullable. If unset, the user inherits their global permission (subject to the L1/L2 department boundary); ON/OFF overrides apply only to that person at that location. An explicit location override can grant a cross-department location exception.
- [x] New locations inherit effective global permissions automatically because no per-user location override row is required until an exception is set.
- [~] All Locations remains an aggregate/read-only concept and is not a physical location for stock movements; verify the current All Locations page and links during the remaining website test.
- [x] Pending approval workflows are implemented for Level 1 stock additions, withdrawals and stock counts. Approvals/rejections are logged; stock updates occur only after approval, except role defaults that permit automatic count authorisation.
- [x] Approval scope is enforced server-side: L2 approves within their own department; L3+ can approve either department.
- [x] Effective permission calculation, department scope, approval requirements and stock mutation are enforced in Supabase. Frontend checks only control visibility.
- [x] Manager Permission Settings provides role defaults, individual overrides, location overrides and department approval overrides. Changes take effect without editing website code.
- [~] GitHub Pages code is committed, but the new Manager/approval pages and full workflows still require manual iPhone/browser testing.

### Product management database foundation — applied 2026-12-30

- [x] Retired the broad `manage_products` permission and added independent `create_products`, `edit_products` and `deactivate_products` permissions, each supporting a configurable approval requirement.
- [x] Seeded Level 1 Staff with all three product permissions disabled.
- [x] Seeded Level 2 Team Leaders with Create enabled without approval; Edit and Deactivate enabled with approval required.
- [x] Seeded Level 3 Head Chef and Deputy Manager with all three permissions enabled without approval. Manager/Admin retain their fixed higher authority.
- [x] Added product metadata fields including brand, description, controlled container type, created_by and updated_by. The V0.1.0 redesign moved pack configurations to product_pack_sizes and replaced the old product unit/pack fields with display name and unit-size metadata.
- [x] The initial schema added a global stock-tag catalogue and location-specific associations. V0.1.0 added global product_tags assignments and migrated existing associations. Brands are now managed in a separate catalogue and are not automatically converted into tags.
- [x] Added `product_change_requests` with requester, action, proposed payload, product version snapshot, status and reviewer details.
- [x] Added server-side `submit_product_change` and `review_product_change` RPCs. Pending edits/deactivations do not change live product rows; Level 3+ can review requests across FOH/BOH; self-approval is blocked; stale product versions are rejected; submissions and decisions are logged to backend management/audit history.
- [x] Added database uniqueness protection against duplicate pending product creates using the same SKU/barcode, alongside the one-pending-change-per-existing-product constraint. This also protects against concurrent submissions.
- [x] Removed authenticated direct INSERT/UPDATE/DELETE/TRUNCATE privileges and legacy write policies from `products`, `categories` and `product_locations`. Existing safe SELECT access remains. The internal product-change helper is in a non-exposed schema; public RPC execution is explicitly limited to authenticated users and checks the current user and effective permission.
- [x] Verified the migration using a rollback-only transaction before applying it. After application, verified permission catalogue/defaults, removal of the legacy permission, RLS on the request queue, read-only direct table grants, and RPC EXECUTE grants (authenticated only; anon/PUBLIC denied).
- [x] Ran rollback-only workflow tests using existing approved test profiles: Manager create applied immediately; Level 2 edit entered the approval queue without changing the live product; Level 3 review applied the edit. Temporary test product/tag/request/audit changes were rolled back. Existing six TEST products remain unchanged.
- [ ] Add secured RPCs for assigning/removing products at locations and managing product-location tags. The existing Add Stock page only reads product-location assignments; it does not write them. Direct assignment writes are now intentionally blocked until a secure replacement is available.
- [ ] Build the working Manage Products page (create, search, edit, deactivate, categories and pending approvals) against the new RPCs. The current page remains a placeholder; do not enable direct table writes from the browser.
- [ ] Update Manager Permission Settings UI to display the three new product permissions and show each Approval required setting only while its permission is enabled.
- [ ] Test the full workflow in the browser with Level 1, Level 2, Level 3, Manager and Admin accounts, including cross-department review, duplicate SKU/barcode, stale edits, rejection and inactive products.

### Earlier global product catalogue and location-specific tags proposal — superseded 2026-12-31

The location-specific tag model below is retained as historical planning context only. V0.1.0 replaces it with global product tags shared across all locations.

- [ ] Maintain one global catalogue of products. Each real-world product has one canonical global record and can be assigned to multiple locations; stock quantities and stock movements remain location-specific.
- [ ] Store these global product fields: unique Product ID; product name; brand; optional SKU/barcode; base unit; optional pack size and pack unit; optional description; active status; created-at and updated-at timestamps; and **created-by** user/profile reference.
- [ ] Add a global **Container type** field (for example glass bottle, plastic bottle, can, carton, keg, jar, tub, bag, box or other). Keep it distinct from the stock unit and pack size; allow a controlled selectable list with an option to add a type when needed.
- [ ] Store the pack size as the number of loose individual containers in one full pack (for example 24 bottles per case). For each product/location stock balance, retain the quantity as **full packs + loose containers** and calculate the equivalent total individual containers (for example 2 packs × 24 + 5 loose = 53 bottles). Use that calculated individual-container total for stock comparisons, movements and global totals, while preserving the pack/loose breakdown as the human-readable stock balance. Movement records should retain the entered pack/loose breakdown and its equivalent individual-container change.
- [ ] Store a **global stock total** for each product as a calculated sum of its stock across every active location assignment. Do not maintain this as a separately editable quantity; derive it from location stock levels so it cannot drift out of sync.
- [ ] Include a global minimum-stock threshold on the product and compare it with the calculated global stock total to produce a system-wide low-stock warning. Retain an optional minimum-stock threshold per location so local replenishment warnings can also be calculated independently.
- [ ] Maintain one shared/global tag catalogue containing the distinct tags used across all locations. A tag created or first used in one location becomes part of this shared catalogue and can be reused elsewhere; unused tags should not be duplicated just because they are assigned in another location.
- [ ] Keep a **Tags for this location** assignment field on each product-location association. A product can have multiple tags in a location, and a tag can be used by multiple products. These assignments remain location-specific: changing a product's tags in one location must not change its tags in another.
- [ ] Treat tags as reusable labels, not a product hierarchy or location folders. Use them to filter stock within each location.
- [ ] When adding an existing global product to a location for the first time, offer to copy its tags from another location where it is already assigned. Show each available tag as an individually selectable checkbox; allow none, some or all. Copying is a one-time action, not a continuing link.
- [ ] In the Add Stock product selector, search the global product catalogue. If there is no matching result, provide a **Create new product** action. Creating the product adds it to the global catalogue and continues the workflow to assign it to the selected location and choose its local tags.
- [ ] Global product details (name, brand, unit and other intrinsic details) are edited once and reflected everywhere. Prevent duplicate global product entries through search and duplicate checks; do not create a second global product merely because it is being added to another location.
- [ ] Keep location assignment, local tags, location minimum stock and stock quantities independently managed per location. Global stock total and global minimum-stock warning span all locations.
- [ ] Do not implement supplier details or product images in the current product scope.
- [ ] Update product/category permissions and approval workflows to cover global product creation, product edits/deactivation and location-specific tag assignment. Do not change live RLS or data until the complete workflow and approval boundaries are designed and tested.


- [ ] **Barcode capture during product creation:** Provide a camera-scan action on supported mobile devices (especially iPhone) that reads a product's printed barcode and fills the product barcode field automatically. Keep manual barcode entry available when camera scanning is unavailable or unsuccessful.
- [ ] Validate and store the scanned barcode as a product identifier; check for an existing matching barcode before creating a duplicate product and clearly offer the existing catalogue item where appropriate. Do not assume a barcode lookup service or product metadata provider is available; scanning the code itself must work independently.
- [ ] **Optional product-details lookup — Open Food Facts candidate:** Use the free Open Food Facts API v3 single-product-by-barcode endpoint as the first provider, subject to completing its API usage registration and reviewing its ODbL/database reuse terms. Request only the fields StockTracker needs (such as product name, brands, quantity and packaging). The database is community-contributed, so treat every result as a suggestion, never verified truth. The documented limit is 15 product-read requests per minute per IP; only request once per scanned/entered barcode, never search as the user types, and use a short timeout/cache where appropriate.
- [ ] **Lookup transport:** Open Food Facts requires a custom identifying User-Agent. Do not attempt to set the forbidden User-Agent header from browser JavaScript. Implement a small Supabase Edge Function proxy that sends the required User-Agent, validates barcode input, requests only the required fields, applies a short timeout and returns a small safe response. It must not use a service-role key in the browser or make product creation depend on the lookup.
- [ ] **Lookup user interface:** Show any returned product details in a small floating suggestion panel to the left of the product form. The user must explicitly choose whether to apply the suggested details or ignore/dismiss them; never silently overwrite form fields. Allow selected details to be reviewed and edited before saving. Barcode capture and manual product creation must continue normally if the lookup is slow, unavailable or returns no match.
- [ ] **Create Product prerequisite:** The current `stocktracker/management/manage-products.html` is a non-functional placeholder: product inputs and Add Product are disabled and no product-creation backend is wired. Complete the agreed global product creation workflow and permission/approval design before attaching the lookup UI. Build and test lookup handling with sample barcode responses first; physical bottle/camera testing can happen later.

### Confirm Stock mobile table layout (2026-12-30)
- [x] Identified that the reported screenshot is the Confirm Stock page, not the Current Stock page; the earlier responsive table change targeted the wrong page.
- [x] Added dedicated responsive classes to the count-entry and count-review tables. Both now use fixed table layout, no 600px minimum width, and fit the available panel width without an internal horizontal scrollbar.
- [x] Set the count-entry Product column to 72% and the quantity column to 28%; count inputs shrink to the available column width on mobile.
- [ ] User visual confirmation on iPhone remains outstanding.

### Count-entry screen privacy and explicit quantity validation (2026-12-30)

- [x] Removed recorded/current stock quantities and calculated differences from the counter's table and review screen.
- [x] The counter page no longer requests `expected_quantity` from Supabase. Authenticated users also no longer have direct column permission to read `stock_count_lines.expected_quantity`; safe count-line columns remain selectable under RLS. The authorised approval RPC remains SECURITY DEFINER so approvers can receive the expected/count/difference review.
- [x] Blank quantities remain incomplete; explicit zero is accepted. Review and submission stop while any product is blank, and the page never converts blank values to zero. The database submit function independently rejects NULL count lines.
- [x] Count products are displayed alphabetically by product name; search only filters the visible list and does not remove products from the count.
- [ ] Test the live page with a real count using blank, zero, positive quantities, search/filtering and a second account. There are currently no count headers or lines in the live database, so end-to-end runtime behaviour is not yet verified.

### Stock-count data visibility security fix (2026-12-30)

- [x] Updated `public.can_view_stock_count(uuid)` so draft headers, lines and events are visible only to the draft creator; pending-approval counts are visible only to their creator and authorised count approvers. Approved/rejected history visibility retains the previous access rule pending a separate history-access decision.
- [ ] Complete authenticated runtime tests using real creator, unrelated stock-viewer and authorised-approver accounts. The live database currently contains no count headers, lines or events, so these scenarios have not yet been exercised with real count records.

### Guided multi-location stock-count sessions — agreed design (2026-12-29; implementation outstanding)

- [ ] Lock the product set when the count session starts. Search and tag filters are temporary views of that fixed set: filtering to 5 Coca-Cola products out of 20 must leave overall progress at 5/20 until the filter is cleared and the remaining products are completed. Filtering must never remove products from the session or alter its total.
- [ ] In the count summary, provide one selector with the individual counted locations and **Total**. Show exactly one selected view at a time: selecting Burger Van displays only the products and quantities counted at Burger Van; switching to Drinks Cupboard replaces that view with only Drinks Cupboard's results; Total displays the combined figures. Do not show multiple locations side-by-side or mixed together in an individual-location view.
- [ ] Save each product's **full-pack quantity** and **loose-container quantity** as distinct values, and additionally calculate/store or expose their derived total individual-container count. Never collapse the breakdown into only a total: for example, 3 full packs must remain visibly 3 full packs, not be represented as 72 loose bottles or otherwise lose the pack count.
- [ ] Treat durability of saved count data as a critical requirement. Persist each confirmed product count immediately to the server and acknowledge it as saved only after the server confirms the write. Also keep a durable local draft/queued-write copy (for example, IndexedDB) so unsynchronised work can be recovered and retried after a browser close, phone restart, timeout or connection loss. Restore the session and each product's last confirmed quantities on reopening; clearly distinguish saved/synchronised data from unsent or retrying data. Use idempotent writes and conflict-safe reconciliation so retries cannot duplicate or overwrite newer counts. Do not rely on in-memory page state or a still-open tab as the only copy.
- [ ] Test recovery by saving several products, then closing/reloading the browser, simulating a connection loss/timeout and restarting the device/browser; verify that every server-confirmed product quantity and its pack/loose breakdown can be restored, and that any locally queued unsynchronised entry is clearly identified and safely synchronised without data loss.

- [ ] Let a user start a stock-count session by selecting one or more global tags. Brand names should automatically be available as global tags, while still allowing additional reusable tags.
- [ ] Find and offer locations that currently hold or have stock history for any of the selected products/tags. Let the user choose which location to count first.
- [ ] For each selected location, provide product search and a **Left to check** list containing the selected products relevant to that location.
- [ ] Display all product lists in alphabetical order by product name (A–Z), including the count-to-do list and each location's summary/results. Apply the ordering consistently when searching or filtering, without changing the underlying count data. Show progress such as **3 / 12 products confirmed for Drinks Cupboard**.
- [ ] Selecting a product opens a focused modal/overlay above a dimmed page. The overlay follows the active light/dark theme and displays product name, container type, pack size, full-pack quantity input and loose-container quantity input.
- [ ] Require an explicit quantity for every selected product before allowing the user to move on. An explicitly entered zero is a completed count; a blank field is not a quantity and must never be silently converted to zero.
- [ ] After entering pack and loose quantities, show a confirmation step with the entered breakdown and calculated total loose-container count. On confirmation, mark the product complete, remove it from **Left to check**, update progress and return to the list.
- [ ] Once all products for a location are confirmed, offer a **Next location** selector containing the other eligible locations. Repeat the same count workflow for each selected location.
- [ ] When all chosen locations are complete, provide **View summary then submit**. The summary must support selecting each counted location or an overall total, filtering by tags, and searching products. Show product name, full packs, loose containers and total individual containers for each location, plus a combined total across locations. Filters are temporary and do not change the locked session product set or progress total. Do not add a zero-stock filter or missing-items summary.
- [ ] Do not show existing/on-hand stock quantities to the person performing the count during product entry or the ordinary count summary. Approvers may see the existing quantity, submitted quantity and resulting difference in their review summary.
- [ ] Require a final submit action at the bottom of the review summary, followed by a separate confirmation prompt before submission.
- [ ] If the user requires approval, submit the complete count session into the authorised approval workflow; do not change live stock until approved. The approver's summary includes current stock, counted stock and the difference. The original submitter may amend a submitted count while it is awaiting approval; every amendment must be versioned/audited and the approver must clearly see that it changed since submission, including who changed what and when. Approval must apply the latest submitted revision.
- [ ] If the user's effective permission allows submission without approval, apply the completed count through the authorised server-side workflow and show a results page listing stock changes by product (for example **Coke -12 units**, **Fanta +2 units**), without exposing the previous stock quantities during the count itself.
- [ ] Preserve the stock snapshot/version used for comparison and detect concurrent stock changes between count start and submission/review. Do not silently calculate or apply a misleading variance if stock changed during the session; require a safe conflict/reconciliation path.
- [ ] Keep multi-location count session progress and drafts recoverable if the user leaves the page or loses connection. Enforce all count and submit permissions server-side; frontend controls are not security boundaries.


### Latest stock-count clarifications and live audit — 2026-12-30

- [ ] Submitted counts awaiting approval remain editable by their original submitter. Every amendment must be captured as an immutable revision/event with the original value, new value, actor and timestamp. The approval card must visibly say **Changed since submission**, show the amendment history, and make the approver review the latest revision. Approved counts are locked; later corrections use the separately authorised correction/undo workflow.
- [ ] The product set is fixed when a count session starts. Search/tag filters only narrow the visible list; they never remove products from the session or change the overall progress denominator. Example: 5 Coca-Cola products visible out of 20 total remains 5/20 until the filter is cleared and the remaining products are counted.
- [ ] Do not build a missing-items summary or zero-stock filter. The guided workflow must require a confirmed quantity before moving on from each product. Blank is incomplete; an explicitly entered zero is a valid quantity and must not be auto-filled by the submit handler.
- [ ] Drafts persist indefinitely and only the creator can edit them. When another user attempts to count an overlapping product/location pair, show the draft owner's name and progress (for example, “Ben is partway through a stock check for this”) and prevent duplicate counting/takeover. Do not disclose draft quantities or existing stock to that user.
- [ ] When a different user's overlapping count is submitted for approval, show the approver the unfinished draft owner's name and progress. Remove the overlapping draft only after the other submission is successfully approved; not on submission or rejection. Record the removal in the event history. The creator must be informed that their unfinished draft was superseded.
- [x] Read-only Supabase audit (2026-12-30): stock_counts, stock_count_lines and stock_count_events exist; all count tables have RLS enabled. Count statuses are draft, pending_approval, approved and rejected. Count lines currently store one integer counted_quantity, expected_quantity, and applied-before/applied-after integer values; they do not store full packs and loose containers separately. Each count is currently tied to one location. The line table enforces one row per product per count.
- [x] Read-only Supabase audit (2026-12-30): create_stock_count(location_id) snapshots all active products assigned to one location and stores the expected quantity. It does not implement the agreed tag-selected product set or multi-location session. save_stock_count_line is owner/draft-only and accepts one integer quantity; it does not record an amendment event because submitted lines cannot currently be edited.
- [x] Read-only Supabase audit (2026-12-30): submit_stock_count rejects NULL quantities at database level and routes the draft to approval according to the effective permission settings. However, the current confirm-stock.html submit handler converts blank inputs to zero before saving, which bypasses the intended explicit-entry rule. Its pre-submit review also displays expected stock quantities, contrary to the requirement to hide existing stock from the counter.
- [x] Read-only Supabase audit (2026-12-30): approve_stock_count applies the counted integer quantities to stock_levels and writes stock movements and an approval event. reject_stock_count records rejection and leaves stock unchanged. undo_stock_count_approval is Manager-only and refuses reversal if stock has changed since approval. get_pending_stock_approvals supplies expected/count/difference to approvers but does not include submitted amendments or unfinished overlapping drafts.
- [x] Read-only Supabase security finding (2026-12-30): can_view_stock_count currently returns true for any user with view_stock at the count location, not only the draft owner or an authorised approver. Because stock_count_lines contains expected_quantity and counted_quantity, this permits other stock viewers to read another person's draft/submitted count rows directly. Restrict count-line visibility to the owner while draft, and to the submitter plus authorised approvers for pending review; expose only safe owner/progress metadata to other employees through a separate narrowly scoped RPC. Preserve appropriate history visibility after final review.
- [x] Read-only Supabase audit (2026-12-30): count tables have SELECT policies through can_view_stock_count; workflow writes use authenticated RPCs. The reviewed count RPCs are not executable by anon or PUBLIC; they are executable by authenticated and use pinned empty search paths. The live count tables currently contain zero count headers, zero lines and zero count events, so there is no existing count history to migrate.
- [ ] Tighten count RLS and metadata access before enabling shared-draft warnings: other users must not be able to select another employee's draft lines or see expected/counted quantities. Provide a safe, minimal overlap-status response (owner name, location/product overlap and progress only) to users who need the warning.
- [ ] Extend the schema and RPCs for full-pack/loose-container counts, calculated individual-container totals, immutable submitted revisions/amendment events, overlapping-draft metadata/locking and approval-triggered draft supersession. Add durable local queued-write recovery and idempotent server saves before enabling the new workflow.
- [ ] Correct the current count UI so blank values cannot be silently converted to zero, existing quantities are hidden from counters (including pre-submit summary), filters preserve the fixed session product set/progress, and draft/approval views show the required overlap and amendment details.
- [ ] Existing count UI/backend are a basic single-location integer-count implementation, not the agreed guided multi-location pack/loose workflow. No live database schema or application code was changed during this audit.

### Username and PIN authentication
- [~] Implement secure username + six-digit PIN authentication — successful end-to-end login confirmed with `FohStaff` (FOH Staff, approved/active); `PendingFoh` was correctly blocked with an awaiting-approval message. `RejectedBoh` was correctly blocked with “This account is not approved”, and `InactiveFoh` was correctly blocked with “This account is inactive”. `BohStaff` (BOH Staff, approved/active) also logged in successfully. `FohLeader` (FOH Team Leader, approved/active) also logged in successfully. `BohLeader` (BOH Team Leader, approved/active) also logged in successfully. `BohChef` (BOH Head Chef, approved/active), `FohDeputy` (FOH Deputy Manager, approved/active) and `TestManager` (Manager, approved/active) have now all logged in successfully. All ten account login scenarios have been tested; further role-based access and permission enforcement tests remain outstanding
- [x] Automatically format registration names with capitalised first letters
- [~] Make login case-insensitive — Admin username handling implemented; verify all usernames
- [x] Validate username format during registration and in the database
- [ ] Handle duplicate usernames by requesting more surname letters
- [x] Securely hash and verify PINs using PBKDF2
- [x] Add PIN attempt limits and security protections
- [~] Implement persistent login sessions — session creation implemented; restoration needs testing
- [ ] Implement secure PIN changes and resets
- [ ] Implement compulsory PIN changes
- [x] Review and replace the relevant Supabase permission/RLS policies
- [x] Secure role-based permissions using a central permission catalogue and role defaults
- [x] Create individual user permission overrides
- [x] Create location-specific per-user ON/OFF overrides with global inheritance
- [x] Create department-based access and approval restrictions
- [x] Prevent users managing equal/higher-ranking roles through permission setters
- [x] Prevent users changing their own authority
- [x] Protect Manager/Admin authority defaults and Admin accounts
- [~] Secure account-management functions — registration review and test-account creation exist; full member-management actions remain outstanding
- [~] Account deactivation/reactivation — account status is enforced at login; complete Management UI remains outstanding
- [x] Preserve the private Admin audit trail and record permission/approval changes
- [x] Record permission and stock-approval changes in Management Actions
- [x] Keep PINs and secrets out of browser-visible permission data

## PHASE 2 – ROLES, DEPARTMENTS & PERMISSIONS

### Role structure
- [x] Establish one overall Manager
- [x] Establish FOH and BOH departments
- [x] Establish Level 3 roles: BOH Head Chef; FOH Deputy Manager
- [x] Establish Level 2 roles: BOH Team Leader; FOH Team Leader
- [x] Establish Level 1 roles: BOH Staff; FOH Staff
- [x] Establish Admin as Level 5
- [x] Establish Manager as Level 4
- [x] Establish equal authority between corresponding FOH and BOH levels
- [x] Establish Level 3+ access across both departments
- [x] Registration asks whether employee is FOH or BOH
- [x] New registrations start as Level 1 Staff
- [x] Registration approval is a separate Manager-controlled permission; Manager/Admin defaults are ON and L2/L3 defaults are OFF
- [x] Admin always has registration approval authority

### Configurable permissions
- [x] Create central Permissions Settings at stocktracker/management/permissions.html
- [x] Seed defaults for Staff, Team Leader, Head Chef, Deputy Manager, Manager and Admin
- [x] Allow the Manager to change L1-L3 role defaults and individual user permissions
- [x] Allow permissions to be changed independently per location using nullable ON/OFF overrides
- [x] Allow permissions to be changed independently per action
- [x] Prevent the Manager granting L4/L5 authority or changing equal/higher-level accounts
- [x] Prevent lower-level users managing higher-level accounts
- [x] Keep FOH/BOH approval responsibilities separate
- [x] Allow Level 3+ to access both departments
- [x] Separate department access from approval responsibility
- [x] Enforce effective permissions and approval checks server-side
- [x] Record permission changes in Management Actions and Admin Audit History
- [x] Make permission changes effective without editing website code

## PHASE 3 – LOCATION SYSTEM

### Database foundations
- [x] Create location database table
- [x] Create Warehouse location
- [~] Legacy location action fields remain for compatibility but no longer gate access
- [x] New per-user location overrides default to NULL/inherit, so effective permissions match global permissions
- [~] Make All Locations a permanent aggregate view, not a real location; final page/link verification remains

### Location website and management
- [ ] Create dynamic location page template
- [ ] Allow users with the configurable manage_locations permission (default L3+, Manager and Admin) to create locations
- [ ] Allow users with the configurable manage_locations permission to edit locations
- [ ] Allow users with the configurable manage_locations permission to deactivate locations
- [ ] Add location naming and duplicate checks
- [ ] Add selectable location actions: View Stock, Confirm Stock, Add Stock, Withdraw Stock, History
- [ ] Add location creation review screen
- [ ] Allow users to return and edit selections
- [ ] Automatically display new locations on homepage
- [ ] Give each location its own dynamically generated page
- [ ] Automatically apply default user permissions to new locations
- [ ] Allow individual location permissions to be customised
- [ ] Respect FOH and BOH responsibilities
- [ ] Preserve stock and history when locations are deactivated
- [ ] Prevent stock movements against All Locations

**Dynamic location rule:** Warehouse will be the physical template. New locations, such as Dry Cupboard, will be created through the website and use the same template. They will not require new folders or HTML files.

## PHASE 4 – STOCKTRACKER HOMEPAGE
- [ ] Create new homepage index.html
- [ ] Create mobile-friendly layout
- [ ] Add StockTracker branding
- [ ] Display active location tiles
- [x] Add a separate Stock Check homepage section, outside the location tiles, linked to the dedicated Stock Check page and shown only to users with count permission at an accessible location.
- [ ] Add permanent All Locations option
- [ ] Display Management button for authorised users
- [ ] Hide Management from unauthorised users
- [~] Add login/logout functionality — working login confirmed; navigation integration merged, but full end-to-end verification remains
- [x] Add house button to every inner page — static HTML navigation merged; verify all pages
- [~] Stock Approvals dashboard is implemented under Management; homepage pending-count banner remains outstanding
- [ ] Add Pending Registrations banner
- [ ] Add My Outstanding Draft Counts banner
- [ ] Only show approval banners to eligible users
- [ ] Show draft banner only to the draft owner
- [ ] Show draft count and storage area names
- [ ] Keep banners visible until the relevant task is completed

## PHASE 5 – LOCATION PAGES & STOCK

### Website structure
- [ ] Create location homepage template
- [x] View Stock page exists and uses effective location permissions
- [x] Remove Confirm Stock from location pages; the legacy Confirm Stock URL redirects to the dedicated homepage Stock Check page.
- [x] Add Stock page submits L1 requests for approval and applies direct movements only when permitted
- [x] Withdraw Stock page submits L1 requests for approval and applies direct movements only when permitted
- [x] History page uses effective location permissions
- [x] Only display actions permitted for that user/location
- [x] Apply individual user and department permissions to location actions
- [x] Connect stock actions and approval decisions to secure Supabase RPCs
- [ ] Record who performed stock movements
- [ ] Record quantities and previous/new stock
- [ ] Add stock search and filtering
- [ ] Prevent negative stock quantities
- [ ] Add product grouping
- [ ] Allow grouping by brand, type or other configured groups
- [ ] Allow grouping to be edited when managing products
- [ ] Support All Locations stock view
- [ ] Show separate quantities for each location
- [ ] Calculate overall stock totals

## PHASE 6 – STOCK COUNT SYSTEM

### Database and functionality
- [x] Stock count tables already existed and are used by the live workflow
- [x] Create/reopen a draft for the current user and location
- [x] Save individual count lines through the owner-bound secure RPC
- [x] Submit completed counts through the secure RPC
- [x] Approve and reject pending counts through secure RPCs
- [x] Preserve count events and stock movement history
- [x] Existing undo-approval workflow remains available to Manager/Admin

### Default count permissions
**Level 1 – Staff**
- [x] Perform Stock Count (default ON so Staff can enter a count)
- [x] Submit Count Without Approval (default OFF)
- [ ] Require a confirmed quantity for every product before moving to the next product; never auto-convert a blank field to zero. An explicitly entered zero is valid.

**Level 2 – Team Leader**
- [x] Perform Stock Count (default ON)
- [x] Submit Count Without Approval (default ON)
- [x] Can approve counts in own department

**Level 3 – Head Chef / Deputy Manager**
- [x] Perform Stock Count (default ON)
- [x] Submit Count Without Approval (default ON)
- [x] Can approve counts in either department

**Level 4 – Manager**
- [x] Full count and approval authority across FOH and BOH

**Level 5 – Admin**
- [x] Full count and approval authority and system administration

### Count approval rules
- [x] Level 2+ counts are automatically authorised by default; the Manager can configure approval requirements for L1-L3 roles/users
- [x] Level 1 counts require approval by default
- [x] L2 approval is limited to the storage area's own department
- [x] L3+ can approve either department
- [x] Level 3+ can access both departments
- [x] Department access does not automatically grant approval responsibility; global, department and location overrides are evaluated
- [x] Individual approval permissions can be changed by the Manager
- [~] Stock Approvals dashboard is implemented; homepage banner/notification remains outstanding
- [x] Approve and Reject controls are present in the Stock Approvals page
- [x] Self-approval is blocked for every role, including Admin
- [x] Rejection does not require a reason
- [x] Rejection does not notify the original employee
- [x] Rejected counts do not change stock
- [x] Approved counts update stock and create movement history
- [x] Preserve original actions in count event history and Admin Audit History

### Count drafts
- [x] Save each product's confirmed count and pack/loose breakdown to the user's server-side draft through an owner- and permission-checked RPC.
- [x] Only the draft owner can edit their draft
- [~] One existing draft is reopened per user/location; multiple simultaneous drafts still need implementation
- [x] Drafts have no automatic expiry
- [ ] Allow users to delete their own drafts
- [ ] Record draft deletions in history
- [ ] Do not permanently lock a submitted count while it is awaiting approval: allow the original submitter to amend it, recording every before/after value, actor, timestamp and revision. Clearly flag amendments in the approver's queue. Once approved, lock that revision; any later correction must use a separately authorised correction/undo process.
- [ ] Show the creator their outstanding drafts and progress. When another employee attempts to count any overlapping product/location pair, warn them that the named employee has an unfinished count (for example, “Ben is partway through a stock check for this”), show progress only, and prevent a duplicate count/takeover. Do not disclose the other employee's entered quantities or existing stock values.
- [ ] Include any relevant unfinished overlapping draft and its progress in the approver's view when another employee submits an overlapping count. If that other employee's submission is approved, remove the overlapping unfinished draft; do not remove it on submission or rejection. Record the removal and reason in the event history.
- [ ] Show number of drafts and storage area names
- [x] Allow employees to reopen their existing draft
- [ ] Show saved-progress reminder when leaving

### Count interface
- [x] Use tappable individual product cards and a product-by-product count modal
- [ ] Group products by configurable brand/type/category
- [x] No product images or image options
- [x] Manual quantity entry only; no quantity fields embedded in the product list
- [x] Keep unentered quantity fields blank; an explicitly entered zero is valid
- [x] Show full packs and loose bottles side by side when a saved pack size exists
- [x] Disable full-pack entry when no pack size is saved for the product
- [x] Show the saved pack-size dropdown and calculate the total individual bottles automatically
- [x] Show count progress bar, number counted/total products and completion percentage
- [x] Prevent review/submission until every product has an explicit count
- [x] Distinguish zero from blank
- [ ] Show full count history where the user has permission

## PHASE 7 – MANAGEMENT

### Current state
- [~] Initial Admin account created and login tested
- [~] Basic pending registration, product and category interface exists in the current website version
- [ ] Correct Management navigation so it remains visible when changing pages
- [ ] Replace incomplete Admin area with full Management homepage

### Management features
- [x] Management homepage and permission-based navigation
- [~] Approve Members / Reject registrations — Manager permission and secure RPC checks are in place; full UI verification remains
- [x] Configure registration approval permission through the permission catalogue
- [~] View/manage members — RLS exposes only accounts the actor may manage; complete member-edit UI remains outstanding
- [ ] Assign roles and change member roles through a complete Manager UI
- [ ] Assign FOH or BOH department through a complete Manager UI
- [ ] Set/reset specific member PINs
- [ ] Require PIN changes at next login
- [ ] Show PIN status beside member names
- [~] Deactivate/reactivate accounts — account status is enforced; complete Manager UI remains outstanding
- [~] Manage Products & Categories — L3+ permission defaults and RLS are enabled; complete UI verification remains
- [~] Edit Locations — L3+ permission defaults and RLS are enabled; complete UI remains outstanding
- [x] Permissions Settings page
- [x] Manage individual permissions
- [x] Manage per-location permissions
- [x] Manage department approval responsibilities
- [x] Management Actions logging and scoped visibility
- [x] Private Admin Audit History remains restricted to Admin

## PHASE 8 – PRODUCTS & CATEGORIES

### Existing foundations
- [x] Initial product and category database tables
- [~] Manage Products page is currently a placeholder: product form inputs and Add product button are disabled, product list/categories state backend integration is pending. Live RLS still gates product/category/product-location INSERT, UPDATE and DELETE through the single manage_products permission.
- [~] Basic add-category interface exists

### Remaining functionality
- [ ] Create complete product management interface
- [ ] Add a product-action approval queue for edit/deactivate requests when approval is required; keep live product data unchanged until approval.
- [ ] Enforce product-action approval scope: Level 3 Head Chefs and Deputy Managers can approve product edits/deactivations across FOH and BOH; Level 4 Manager and Level 5 Admin retain their higher authority.
- [ ] Replace broad manage_products RLS checks with create_products, edit_products and deactivate_products checks, including categories and product-location assignments where applicable.
- [ ] Add products
- [ ] Edit products
- [ ] Deactivate/reactivate products
- [ ] Manage categories
- [ ] Manage brands
- [ ] Configure product types
- [ ] Configure product grouping
- [ ] Set product units
- [ ] Set minimum stock levels
- [ ] Prevent duplicate product entries
- [ ] Configure which locations hold each product
- [ ] Ensure new products are represented correctly across locations
- [ ] Preserve historical stock records when products are deactivated

## PHASE 9 – DESIGN & MOBILE APP

### Required website structure
```text
/
├── landing page.html
├── StockTracker/
│   ├── index.html
│   ├── locations/
│   │   └── warehouse/
│   │       ├── index.html
│   │       ├── view-stock.html
│   │       ├── confirm-stock.html
│   │       ├── add-stock.html
│   │       ├── withdraw-stock.html
│   │       └── history.html
│   ├── management/
│   │   ├── index.html
│   │   ├── approve-members.html
│   │   ├── manage-members.html
│   │   ├── edit-locations.html
│   │   ├── manage-products.html
│   │   ├── management-actions.html
│   │   └── audit-history.html
│   └── profile/
├── Till System/
└── assets/
    ├── stocktracker/
    │   ├── css/
    │   │   ├── style.css
    │   │   └── warehouse.css
    │   ├── js/
    │   │   ├── supabase.js
    │   │   ├── auth.js
    │   │   ├── navigation.js
    │   │   ├── locations.js
    │   │   ├── stock.js
    │   │   └── permissions.js
    │   └── images/
    │       └── app-icon.png
    └── tills/
        ├── css/
        │   └── style.css
        ├── js/
        └── images/
```

### Design and shared resources
- [ ] Create shared CSS styling
- [ ] Create shared JavaScript functions
- [ ] Design consistent mobile interface
- [ ] Add a light/dark mode toggle in the navigation bar on every StockTracker page and persist the user's selected theme across pages.
- [ ] Add icons
- [ ] Add app icon
- [ ] Create manifest.json
- [ ] Make installable as an iPhone web app
- [ ] Test all navigation
- [ ] Test all pages on iPhone
- [ ] Test responsive layouts
- [ ] Add appropriate loading indicators
- [ ] Add success and error messages
- [ ] Ensure buttons do not expose URL addresses

## PHASE 10 – TESTING & SECURITY

### Roles and permissions
- [x] Create ten dedicated test accounts and provide their one-time PIN credentials to the user; never store PINs in repository files
- [x] Server-side Staff tests: L1 additions and withdrawals queue for approval and leave stock unchanged
- [x] Server-side BOH Team Leader tests: can approve BOH requests and cannot approve other-department requests
- [x] Server-side FOH Team Leader tests: cannot approve BOH requests
- [x] Server-side Head Chef/Deputy Manager tests: L3 can approve in either department
- [x] Server-side Manager tests: role defaults, individual permissions and location overrides can be changed within the authority hierarchy
- [x] Admin retains full authority; Manager/Admin role defaults are protected
- [x] Test department restrictions and Level 3+ cross-department access
- [x] Test Manager permission setters and department approval overrides inside rollback transactions
- [x] Test explicit location ON/OFF overrides and inherited defaults
- [x] Test pending approval queue filtering for L2 own department and L3+ both departments
- [x] Test account approval/active-state login outcomes
- [x] Test PIN login for all ten test accounts, including expected rejection of pending, rejected and inactive accounts
- [ ] Test persistent login
- [ ] Test PIN changes and resets
- [ ] Complete browser/iPhone UI testing for the new permission and approval pages
- [ ] Test location creation and editing through the website

### Stock and counts
- [x] Server-side stock addition/withdrawal approval workflow: stock unchanged before approval and updated after approval
- [x] L2 direct stock movement works without approval by default
- [x] L1 count submission remains pending; L2 count submission auto-authorises by default
- [x] Test self-approval and self-rejection are blocked for stock counts
- [x] Test pending request visibility is scoped to authorised approvers
- [ ] Complete browser/iPhone UI testing for additions, withdrawals, counts and approval decisions
- [ ] Test count undo in the browser
- [ ] Test explicit-zero versus blank handling, locked product-set progress under temporary filters, submitted-count amendment audit and approver change indicators, overlapping draft warnings, and draft removal only after approval.
- [ ] Test history visibility in the website

### Security and final checks
- [ ] Test private Admin audit history
- [ ] Test Management Actions logging
- [ ] Test security policies
- [ ] Test direct database access restrictions
- [ ] Test unauthorised access attempts
- [ ] Final system checks

## ROLE HIERARCHY

| Level | Role | Department |
|---:|---|---|
| 5 | Admin | Overall |
| 4 | Manager | Overall |
| 3 | Head Chef | BOH |
| 3 | Deputy Manager | FOH |
| 2 | Team Leader | BOH |
| 2 | Team Leader | FOH |
| 1 | Staff | BOH |
| 1 | Staff | FOH |

### Authority rules
- Admin is Level 5.
- There is one overall Manager at Level 4.
- Head Chef and Deputy Manager have equal authority at Level 3.
- FOH and BOH Team Leaders have equal authority at Level 2.
- FOH and BOH Staff have equal authority at Level 1.
- Level 3+ can access both departments.
- Equal-level users cannot manage one another.
- Users cannot change their own authority.

## IMPORTANT PROJECT RULES
- Build for mobile first.
- User primarily works on an iPhone.
- Give complete replacement HTML/scripts, never partial code snippets.
- Remind user to back up working files before replacing them.
- Keep the existing Supabase project.
- Do not expose secret keys.
- Every page has a house icon at the top left.
- Do not display website URLs on buttons.
- Assets are internal website resources, not visible navigation options.
- Keep each location independent.
- Level 3+ and Manager/Admin location-management access is permission-controlled.
- Per-user location permissions inherit global permissions by default; only explicit per-user overrides are ON/OFF. Legacy location action flags are not the effective permission source.
- Require confirmation before creating a location.
- Enforce permissions in Supabase, not just the website interface.
- Keep normal staff history separate from private Admin audit history.
- Keep Management as a restricted section name, not a user role.
- Never display or reveal actual PINs.
- Protect all privileged operations with server-side authorisation.
- Keep StockTracker and Till System assets in separate directories.
- Maintain the root `changes-history.md`; record every meaningful repository or connected Supabase change and every check performed, with UK local date and 24-hour time (HH:MM). Format changes in **bold** and checks in normal, non-bold text. If an exact time cannot be verified, write “time not recorded”; never guess.
- New locations must be generated dynamically through the website, without creating physical folders or HTML files.

## SUPABASE SECURITY AUDIT – CURRENT FINDINGS (2026-12-29)

**Status: In progress. The `login-user` gateway setting, `save_stock_count_line` authorisation hardening, `role_level` search-path fix and registration NULL-validation fix were applied and verified on 2026-12-29. No secrets or live stock-count data were changed.**

### Edge Functions
- [x] Confirmed the four active deployed Edge Functions are `login-user`, `register-user`, `change-pin` and `create-test-accounts`; no active bootstrap-named function is deployed.
- [x] **Login gateway configuration corrected and verified:** changed `login-user` from `verify_jwt=true` to `verify_jwt=false` because the website calls it before login using the Supabase publishable key, not a user access JWT. The existing function source still performs its own six-digit PIN verification, approved/active profile checks, IP and username rate limits, failed-PIN tracking and lockout. Supabase reports the function ACTIVE at version 11 with `verify_jwt=false`.
- [x] `register-user` remains ACTIVE at version 9 with `verify_jwt=false`; its source applies registration rate limits and creates pending registrations.
- [x] `change-pin` remains ACTIVE at version 2 with `verify_jwt=true`; its source validates the bearer access token and checks that the profile is approved and active.
- [x] Confirmed `AUTH_BRIDGE_SECRET` is referenced by login, registration and the Admin-only test-account creator; `RATE_LIMIT_SECRET` is referenced by login and registration. **Do not remove either secret** while those functions depend on them.
- [~] User supplied the current custom secret names: `AUTH_BRIDGE_SECRET`, `RATE_LIMIT_SECRET` and `BOOTSTRAP_ADMIN_SECRET`. Checked all three active Edge Function sources and searched the StockTracker repository: `BOOTSTRAP_ADMIN_SECRET` is not referenced by current deployed code or repository files. It may still be used by an external or one-off bootstrap process, so removal is not yet approved. The Supabase connection does not independently expose the full secret inventory or external consumers.

### Database security
- [x] Reviewed callable public SECURITY DEFINER functions and effective EXECUTE grants. New permission/approval RPCs have empty pinned search_path, explicit authenticated EXECUTE and no anon/PUBLIC EXECUTE.
- [x] Tested permission and stock workflow functions using role-specific JWT claim contexts and rollback transactions.
- [x] Hardened save_stock_count_line: authenticated/approved/active user, owner-bound draft, draft status and current location count permission are checked.
- [x] review_member_registration rejects NULL decisions and checks Manager-controlled registration permission plus Management access.
- [x] submit_stock_count now respects approval requirements: L1 counts are pending by default; L2+ counts auto-authorise by default, subject to Manager-configurable role/user settings.
- [x] role_level(text) has an empty pinned search_path; all six defined role levels and unknown-role fallback were verified.
- [x] Permission tables have RLS enabled and direct browser writes are unavailable; changes use secure RPCs.
- [x] locations, products, categories, product_locations, profiles, management_actions and stock request policies now use effective permission checks and department scope.
- [x] L1 additions/withdrawals create pending requests; approvals apply movements only after authorised approval; rejection leaves stock unchanged.
- [x] L2 approval is department-limited; L3+ approval spans both departments; stock/count approvals prevent self-approval.
- [x] Manager Permission Settings can change L1-L3 role defaults, user overrides, department approval overrides and per-location overrides. Manager/Admin top-level authority is protected.
- [x] Permission and approval decisions are written to Management Actions and Admin Audit History.
- [~] Final Security Advisor: 30 authenticated SECURITY DEFINER warnings remain because RPCs are intentionally callable by signed-in users and perform function-level checks; two no-policy INFO notices are the backend-only auth_rate_limits and user_credentials tables; leaked-password protection remains disabled pending safe PIN-flow testing. Performance Advisor reports eight unindexed foreign keys and thirteen unused indexes; indexes on currently empty permission/request tables are expected to be unused until data exists.
- [~] Browser/iPhone UI and end-to-end testing remains outstanding for the new pages and still-incomplete Management modules.

## IMMEDIATE NEXT DEVELOPMENT PRIORITIES
1. **Manually test the new Manager Permission Settings, Stock Approvals, stock-count and movement pages on iPhone; verify GitHub Pages deployment and navigation.**
2. Complete remaining Management modules: member role/department editing, PIN reset/change, account activation and full location/product management interfaces.
3. Complete dynamic location creation/editing and verify All Locations remains read-only.
4. Add homepage banners for pending registrations, stock approvals and outstanding count drafts.
5. Finish remaining stock-count interface requirements (multiple drafts, fixed product set and temporary filters, progress, submitted-count amendment history, overlap warnings and draft lifecycle).
6. Complete browser tests for undo approval, rejection, history and every location override.
7. Complete secure PIN change/reset and persistent-session testing.
8. Finish role-based, department, location, security and end-to-end testing before launch.
9. Complete remaining Supabase security-audit items; do not remove temporary resources or secrets until dependencies are verified.

## CHANGE LOG
- 2026-12-29 (time not recorded): Implemented the configurable permission foundation, Level 1 stock-action approval workflow, count auto-authorisation rules, Manager Permission Settings page and Stock Approvals dashboard. Applied Supabase migrations for permission catalogue/defaults, user and location overrides, department approval scope, secure approval RPCs, RLS and indexes. Server-side tests verified L1 pending requests, L2 department-limited approvals, L3 cross-department approvals, L2 direct movements/count auto-approval, no self-approval, Manager permission setters and location inheritance. No test products, requests or counts were left in the live database.
- 2026-12-29 (time not recorded): Added frontend permission inheritance and removed hard-coded Manager/Admin visibility bypasses from the permission and location helpers. Updated stock pages to respect inherited per-user location permissions and added a stock-count draft/submission interface.
- 2026-12-29 (time not recorded): Read-only website permission audit found hard-coded `manager`/`admin` bypasses in `permissions.js` and `locations.js`, and Management visibility hard-coded by role in `auth.js`. The permission loader reads three per-user permission tables (`user_location_permissions`, `user_global_permissions`, `user_department_permissions`), but frontend checks are not authoritative security controls. Management location settings page is currently a disabled placeholder. Live Supabase catalogue inspection could not be completed because the connected Supabase tools returned internal errors; database-side findings remain unverified.
- 2026-12-29 (time not recorded): Reprioritised development so a full permissions overhaul is the next major task. The scope now explicitly includes auditing and replacing the existing permission logic, defining the authoritative role/department/location/action model, enforcing it server-side, building Management permission settings and testing every role and boundary.
- 2026-12-29 (time not recorded): User confirmed `TestManager` (Manager, approved/active) can see both Warehouse and Management after login. This verifies Manager interface visibility for these sections, but does not by itself prove all underlying actions or Supabase permissions are correctly enforced.
- 2026-12-29 (time not recorded): User confirmed successful login with `TestManager` (Manager, approved/active) and reported that additional interface options are visible. All ten account login scenarios have now been tested; role-based feature visibility and actual permission enforcement still require testing.
- 2026-12-29 (time not recorded): User confirmed successful login with `FohDeputy` (FOH Deputy Manager, approved/active), verifying the approved, active Level 3 FOH Deputy Manager login path.
- 2026-12-29 (time not recorded): User confirmed successful login with `BohChef` (BOH Head Chef, approved/active), verifying the approved, active Level 3 BOH Head Chef login path.
- 2026-12-29 (time not recorded): User confirmed successful login with `BohLeader` (BOH Team Leader, approved/active), verifying the approved, active BOH Team Leader login path.
- 2026-12-29 (time not recorded): User confirmed successful login with `FohLeader` (FOH Team Leader, approved/active), verifying the approved, active FOH Team Leader login path.
- 2026-12-29 (time not recorded): User confirmed successful login with `BohStaff` (BOH Staff, approved/active), verifying the approved, active BOH Staff login path.
- 2026-12-29 (time not recorded): Verified `InactiveFoh` login is blocked with “This account is inactive”, as expected for an approved but deactivated account.
- 2026-12-29 (time not recorded): Verified `RejectedBoh` login is blocked with “This account is not approved”, as expected for a rejected, inactive account.
- 2026-12-29 (time not recorded): Verified `PendingFoh` cannot log in while awaiting approval; user confirmed the expected blocked-login message. `FohStaff` approved/active login had previously passed.
- 2026-12-29 01:12 (UK): Hardened `save_stock_count_line` with active/approved-account and current location count-permission checks; verified the deployed definition and grants.
- 2026-12-29 01:15 (UK): Hardened `role_level` search path and `review_member_registration` NULL decision validation; verified role mappings, function settings/grants, and negative runtime guards on `save_stock_count_line`.
- 2026-12-29 01:08 (UK): Updated the changes-history policy: record checks as well as changes, using bold for changes and normal text for checks.
- 2026-12-29 00:50 (UK): PR #6 merged — added this master checklist at the repository root.
- 2026-12-29 00:41 (UK): PR #4 merged — removed legacy headers from StockTracker inner pages.
- 2026-12-29 00:45 (UK): PR #5 merged — baked standard navigation into inner-page HTML and removed the JavaScript navigation injector.
- 2026-12-29 00:50 (UK): PR #6 merged — master development checklist is now on the main branch.
- 2026-12-29 (time not recorded): Began Supabase security audit — confirmed three active Edge Functions and no active bootstrap-named function; recorded initial Security Advisor findings for follow-up.
- 2026-12-29 (time not recorded): Read-only audit identified the `login-user` gateway configuration issue, confirmed `AUTH_BRIDGE_SECRET` and `RATE_LIMIT_SECRET` are active dependencies, and recorded database hardening items. No database objects or secrets changed.
- 2026-12-29 (time not recorded): Changed `login-user` gateway configuration to `verify_jwt=false` without changing its source code; verified it is ACTIVE at version 11 with the new setting. Rechecked that `register-user` remains ACTIVE/version 9/`verify_jwt=false` and `change-pin` remains ACTIVE/version 2/`verify_jwt=true`.
- 2026-12-29 (time not recorded): Created root `changes-history.md` and added the ongoing change-recording requirement to this checklist.


## Current stock list mobile-width fix (2026-12-30)
- ☑ Updated the current stock page table to use a fixed, responsive column layout within the available viewport.
- ☑ Removed the 600px minimum table width for this stock table only; the product name column is constrained and long names wrap onto multiple lines.
- ☑ Reduced mobile table cell spacing and allowed status badges to wrap.
- ~ Outstanding: visually test the deployed page on an iPhone and confirm no horizontal scrolling remains at the user's screen width.


## Stock-check live progress refresh

- [x] Recalculate location progress and the Complete this location button after the save lock is released, so a successful product count immediately updates the button without a page refresh (V0.0.9).
- [ ] Verify the fix in the live browser after deployment, including a one-product location and a multi-product location.
