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
- Record every meaningful change and every check performed in the root `changes-history.md`, using UK local date and 24-hour time (HH:MM). Format change entries in **bold** and check-only entries in normal, non-bold text. If an exact time cannot be verified, write “time not recorded”; never guess.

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
- [~] Full permission overhaul remains outstanding. Design a secure bootstrap/default-permission strategy so an initially unprivileged Manager can be assigned their authorised permissions without bypassing delegation rules; add a whitelist for global permission keys; decide whether approval responsibility can be assigned initially by Admin; and define default role permissions plus per-location overrides. Do not change live policies or permission data until the design and test matrix are agreed.

### Agreed permission design — 2026-12-29

The following rules supersede any earlier proposed defaults in this checklist. They are agreed requirements, not yet implemented in the live database or website.

- [ ] **Level 1 Staff (FOH/BOH):** Every action that changes data or submits work must require approval before it takes effect. This includes stock additions, stock withdrawals, stock counts and other operational actions. Staff actions must be queued as pending requests; they must not change live stock until approved.
- [ ] **Level 2 Team Leaders (FOH/BOH):** Have Management access. Can approve Level 1 requests, including stock additions and withdrawals, only within their own department. They can approve stock counts only for their responsible department(s).
- [ ] **Level 3 Head Chef (BOH) / Deputy Manager (FOH):** Have Management access and can approve Level 1 requests and stock counts in any department.
- [ ] **Level 4 Manager:** Can perform any StockTracker action across FOH and BOH, including approvals and management. The Manager can change all configurable role defaults, individual permissions and location overrides.
- [ ] **Level 5 Admin:** Retains full system-administration authority.
- [ ] **Location permissions:** Each user's effective location permissions inherit their global permissions by default. An authorised manager can set an individual user's permission ON or OFF for a specific location; an explicit location override takes precedence over that user's global default and does not alter the global permission.
- [ ] New locations must use the same inherited-global-permission model; do not treat the previous “all location actions OFF” proposal as the default for individual user permissions.
- [ ] All Locations remains an aggregate read-only view, never a physical location for stock movements.
- [ ] Build pending-approval workflows for all Level 1 operational actions, with approval/rejection, audit history and safe stock updates only after approval.
- [ ] Implement the agreed approval scope: L2 approves Level 1 requests within their own department; L3 and above approve requests in any department.
- [ ] Centralise effective permission calculation and approval enforcement in Supabase. Frontend checks are display-only and must not be treated as security.
- [ ] Make all configurable permissions editable by the Level 4 Manager, including role defaults, individual user permissions and per-location overrides; enforce safe limits on any authority that could exceed the Manager's own level.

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
- [~] Review existing Supabase security policies
- [ ] Secure role-based permissions
- [ ] Create individual user permission system
- [ ] Create location-specific user permissions
- [ ] Create department-based access restrictions
- [ ] Prevent users managing higher-ranking roles
- [ ] Prevent users changing their own authority
- [ ] Protect Admin accounts
- [ ] Create secure account management functions
- [ ] Implement account deactivation/reactivation
- [ ] Create private Admin audit trail
- [ ] Create Management Actions logging
- [ ] Ensure sensitive information is never exposed to the browser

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
- [~] Level 2+ can approve registrations by default — role structure established; permission enforcement outstanding
- [x] Admin always has registration approval authority

### Configurable permissions
- [ ] Create central Permissions Settings
- [ ] Create default permissions for every role
- [ ] Allow authorised Managers to change individual permissions
- [ ] Allow permissions to be changed independently per location
- [ ] Allow permissions to be changed independently per action
- [ ] Prevent Managers granting authority beyond their own permissions
- [ ] Prevent lower-level users managing higher-level accounts
- [ ] Keep department responsibilities separate
- [ ] Allow Level 3+ to access both departments
- [ ] Separate department access from approval responsibility
- [ ] Ensure all permissions are checked server-side
- [ ] Record permission changes in Management Actions
- [ ] Make permission changes effective without editing website code

## PHASE 3 – LOCATION SYSTEM

### Database foundations
- [x] Create location database table
- [x] Create Warehouse location
- [x] Add selectable location action fields
- [x] Ensure no location actions are enabled by default
- [x] Make All Locations a permanent view option, not a real location

### Location website and management
- [ ] Create dynamic location page template
- [ ] Allow Managers and Admins to create locations
- [ ] Allow Managers and Admins to edit locations
- [ ] Allow Managers and Admins to deactivate locations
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
- [ ] Add permanent All Locations option
- [ ] Display Management button for authorised users
- [ ] Hide Management from unauthorised users
- [~] Add login/logout functionality — working login confirmed; navigation integration merged, but full end-to-end verification remains
- [x] Add house button to every inner page — static HTML navigation merged; verify all pages
- [ ] Add Pending Count Approvals banner
- [ ] Add Pending Registrations banner
- [ ] Add My Outstanding Draft Counts banner
- [ ] Only show approval banners to eligible users
- [ ] Show draft banner only to the draft owner
- [ ] Show draft count and storage area names
- [ ] Keep banners visible until the relevant task is completed

## PHASE 5 – LOCATION PAGES & STOCK

### Website structure
- [ ] Create location homepage template
- [ ] Create View Stock page
- [ ] Create Confirm Stock page
- [ ] Create Add Stock page
- [ ] Create Withdraw Stock page
- [ ] Create History page
- [ ] Only display actions enabled for that location
- [ ] Apply individual user permissions to every action
- [ ] Connect all actions to Supabase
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
- [ ] Create stock count database tables
- [ ] Create stock count drafts
- [ ] Create stock count submission system
- [ ] Create stock count approval system
- [ ] Create stock count rejection system
- [ ] Create stock count undo system
- [ ] Create count audit history

### Default count permissions
**Level 1 – Staff**
- [ ] Perform Stock Count (default OFF)
- [ ] Submit Count Without Approval (default OFF)

**Level 2 – Team Leader**
- [ ] Perform Stock Count (default ON)
- [ ] Submit Count Without Approval (default ON)

**Level 3 – Head Chef / Deputy Manager**
- [ ] Perform Stock Count (default ON)
- [ ] Submit Count Without Approval (default ON)

**Level 4 – Manager**
- [ ] Perform Stock Count (default ON)
- [ ] Submit Count Without Approval (default ON)

**Level 5 – Admin**
- [ ] Perform Stock Count (default ON)
- [ ] Submit Count Without Approval (default ON)

### Count approval rules
- [ ] Level 2+ counts are automatically authorised
- [ ] Level 1 counts require approval
- [ ] Approval must come from Level 2+ responsible for the storage area's department
- [ ] FOH approvers receive FOH count notifications
- [ ] BOH approvers receive BOH count notifications
- [ ] Level 3+ can access both departments
- [ ] Access to a department does not automatically grant approval responsibility
- [ ] Allow individual approval permissions to be changed
- [ ] Approval banner remains visible until count is dealt with
- [ ] Approve and Reject buttons
- [ ] Undo approval or rejection
- [ ] Undoing an approval returns count to pending
- [ ] Original approver may approve it again
- [ ] Rejection does not require a reason
- [ ] Rejection does not notify the original employee
- [ ] Rejected counts do not change stock
- [ ] Approved counts update stock
- [ ] Preserve all original actions in audit history

### Count drafts
- [ ] Automatically save progress
- [ ] Only draft owner can edit their draft
- [ ] Allow multiple simultaneous drafts
- [ ] Drafts never expire automatically
- [ ] Allow users to delete their own drafts
- [ ] Record draft deletions in history
- [ ] Lock counts after submission
- [ ] Prevent original employee editing submitted counts
- [ ] Add My Outstanding Draft Counts banner
- [ ] Show number of drafts and storage area names
- [ ] Allow employees to reopen their drafts
- [ ] Show saved-progress reminder when leaving

### Count interface
- [ ] Use individual product cards
- [ ] Group products by configurable brand/type/category
- [ ] No product images or image options
- [ ] Manual quantity entry only
- [ ] Quantity fields start blank
- [ ] Allow zero as a valid entered quantity
- [ ] Add Show 0 stock items checkbox
- [ ] Hide zero-stock items by default
- [ ] Show count progress bar
- [ ] Show number counted and total products
- [ ] Show completion percentage
- [ ] Create Missing Items Summary
- [ ] Allow missing quantities to be entered easily from summary
- [ ] Prevent submission while any required quantity is blank
- [ ] Distinguish zero from blank
- [ ] Show full count history where the user has permission

## PHASE 7 – MANAGEMENT

### Current state
- [~] Initial Admin account created and login tested
- [~] Basic pending registration, product and category interface exists in the current website version
- [ ] Correct Management navigation so it remains visible when changing pages
- [ ] Replace incomplete Admin area with full Management homepage

### Management features
- [ ] Create Management homepage
- [ ] Approve Members
- [ ] Reject registrations
- [ ] Configure registration approval permissions
- [ ] View all members
- [ ] Assign roles
- [ ] Change member roles
- [ ] Assign FOH or BOH department
- [ ] Set/reset specific member PINs
- [ ] Require PIN changes at next login
- [ ] Show PIN status beside member names
- [ ] Never display actual PINs
- [ ] Deactivate/reactivate accounts
- [ ] Manage Products & Categories
- [ ] Edit Locations
- [ ] Permissions Settings
- [ ] Manage individual permissions
- [ ] Manage location permissions
- [ ] Manage department approval responsibilities
- [ ] Management Actions
- [ ] Private Admin Audit History

## PHASE 8 – PRODUCTS & CATEGORIES

### Existing foundations
- [x] Initial product and category database tables
- [~] Basic add-product interface exists
- [~] Basic add-category interface exists

### Remaining functionality
- [ ] Create complete product management interface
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
- [ ] Test Staff permissions
- [ ] Test BOH Team Leader permissions
- [ ] Test FOH Team Leader permissions
- [ ] Test Head Chef permissions
- [ ] Test Deputy Manager permissions
- [ ] Test Manager permissions
- [ ] Test Admin permissions
- [ ] Test department restrictions
- [ ] Test Level 3+ cross-department access
- [ ] Test account approvals
- [ ] Test username formatting
- [ ] Test duplicate usernames
- [~] Test PIN login for all ten test accounts, including expected rejection of pending, rejected and inactive accounts — `FohStaff` login passed and `PendingFoh`, `RejectedBoh` and `InactiveFoh` were correctly blocked; `FohStaff`, `BohStaff`, `FohLeader`, `BohLeader`, `BohChef`, `FohDeputy` and `TestManager` logged in successfully; all ten account login scenarios have now been tested
- [ ] Test persistent login
- [ ] Test PIN changes and resets
- [ ] Test account deactivation
- [ ] Test location creation
- [ ] Test location editing
- [ ] Test individual permissions
- [ ] Test permission restrictions

### Stock and counts
- [ ] Test stock additions
- [ ] Test stock withdrawals
- [ ] Test stock confirmation
- [ ] Test count drafts
- [ ] Test count approval and rejection
- [ ] Test count undo
- [ ] Test missing quantity summary
- [ ] Test zero-stock display
- [ ] Test history visibility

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
- Managers and Admins can manage locations.
- No location actions enabled by default.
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
- [x] Reviewed all 19 `public` SECURITY DEFINER functions executable by `authenticated` and their effective EXECUTE grants. All 19 have an empty, pinned `search_path`; none are executable by `anon` or `PUBLIC`. Six additional `public` SECURITY DEFINER functions are restricted to backend roles (`postgres` / `service_role`); no browser-role grant was found on those functions.
- [~] Test the authorisation paths of all 19 callable functions using role-specific sessions. Static source/grant review is complete. `save_stock_count_line` runtime checks now confirm unauthenticated and unknown/unapproved identities are rejected; real-account positive and negative scenarios (deactivated, permission-revoked, non-owner) still require dedicated test accounts.
- [x] Hardened `save_stock_count_line`: it now requires an authenticated, approved and active user, verifies draft ownership and draft status, and re-checks the current `perform_stock_count` permission for the draft's location before saving. Migration `harden_save_stock_count_line_authorization` applied; deployed definition and grants verified. Unauthenticated and unknown/unapproved identity runtime checks passed without modifying live count data.
- [x] Fixed `review_member_registration` NULL decision validation by explicitly rejecting `p_decision IS NULL` before profile lookup/update.
- [ ] Fix the stock-count submission authorisation workflow: `submit_stock_count` currently sends every submitted count to `pending_approval`, so the agreed Level 2+ automatic-authorisation behaviour is not implemented. `set_location_permission` stores `submit_count_without_approval`, but `has_location_permission` does not evaluate it. Implement role defaults and the per-location override together, preserving Level 1 approval and the existing audit/stock-movement trail.
- [x] `role_level(text)` now has an empty pinned search path. Retested all six defined role levels plus an unknown role; mappings remain correct. The Security Advisor mutable-search-path finding has cleared.
- [x] `user_credentials` and `auth_rate_limits` have RLS enabled and table grants are restricted to `service_role`; no direct `anon` or `authenticated` table grants were found.
- [x] `profiles` has RLS policies allowing users to view their own profile and Admins to manage profiles.
- [~] User reconfirmed leaked-password protection is disabled and the website uses PIN-only login (internally generated Supabase Auth passwords). A live database check found one existing test profile named `Test Account` (FOH Staff, approved and active); its PIN cannot be retrieved because only a hash is stored. Additional accounts for pending, rejected, deactivated and role-specific scenarios are still needed. Keep leaked-password protection unchanged until registration and PIN-change/reset flows can be tested safely.

## IMMEDIATE NEXT DEVELOPMENT PRIORITIES
1. **Complete the full permissions overhaul before building further stock workflows.** First audit the existing permission tables, helper functions, RPCs, RLS policies and frontend checks; then define one authoritative role/department/location/action permission model; implement and enforce it server-side; build the Management permission settings; record permission changes; and test every role, department boundary and location.
2. Fix the Management navigation disappearing bug (a contained issue that can be addressed alongside the permissions work).
3. Complete the secure Management backend, including member approval, account management and permission administration.
4. Build secure PIN change and PIN reset functionality.
5. Complete the location system and connect the location pages, using the final permission model.
6. Build stock movement and stock-count workflows only after their permissions and server-side checks are in place.
7. Complete remaining website pages and shared assets using the agreed folder structure.
8. Finish role-based, department, location, security and end-to-end testing before launch.
9. Complete any remaining Supabase security-audit items; do not remove temporary resources or secrets until dependencies are verified.

## CHANGE LOG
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
