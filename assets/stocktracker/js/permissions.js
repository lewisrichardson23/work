/* =========================================================
   STOCKTRACKER - PERMISSIONS
   File: assets/stocktracker/js/permissions.js
   Role defaults -> user overrides -> location overrides.
   ========================================================= */

(function () {
  "use strict";

  let locationPermissions = [];
  let globalPermissions = [];
  let departmentPermissions = [];
  let roleDefaults = [];

  let loaded = false;

  const LOCATION_FIELDS = {
    view_stock: "view_stock",
    add_stock: "add_stock",
    withdraw_stock: "withdraw_stock",
    view_history: "view_history",
    perform_stock_count: "perform_stock_count",
    submit_count_without_approval: "submit_count_without_approval",
    approve_stock_additions: "approve_stock_additions",
    approve_stock_withdrawals: "approve_stock_withdrawals",
    approve_stock_counts: "approve_stock_counts"
  };

  function getDb() {
    return window.stockTrackerDb || null;
  }

  function getUser() {
    return window.StockTrackerAuth?.getCurrentUser() || null;
  }

  function getLocationId() {
    return window.StockTrackerLocations?.getCurrentId() || null;
  }

  function reset() {
    locationPermissions = [];
    globalPermissions = [];
    departmentPermissions = [];
    roleDefaults = [];
    loaded = false;
  }

  let loadPromise = null;

  function load() {
    if (loaded) return Promise.resolve(true);
    if (loadPromise) return loadPromise;

    const db = getDb();
    const user = getUser();

    reset();

    if (!db || !user?.id || !user?.role) {
      return Promise.resolve(false);
    }

    loadPromise = (async function () {
      try {
        const results = await Promise.all([
          db
            .from("user_location_permissions")
            .select("*")
            .eq("user_id", user.id),

          db
            .from("user_global_permissions")
            .select("permission_key, enabled, requires_approval")
            .eq("user_id", user.id),

          db
            .from("user_department_permissions")
            .select("department, can_approve_counts, can_approve_additions, can_approve_withdrawals")
            .eq("user_id", user.id),

          db
            .from("role_permission_defaults")
            .select("permission_key, enabled, requires_approval")
            .eq("role", user.role)
        ]);

        for (const result of results) {
          if (result.error) throw result.error;
        }

        locationPermissions = results[0].data || [];
        globalPermissions = results[1].data || [];
        departmentPermissions = results[2].data || [];
        roleDefaults = results[3].data || [];

        loaded = true;

        window.dispatchEvent(
          new CustomEvent("stocktracker:permissionsloaded")
        );

        return true;

      } catch (error) {
        console.error(
          "StockTracker: Permission loading failed:",
          error
        );
        return false;

      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  function getRoleDefault(permission) {
    return roleDefaults.find(
      item => item.permission_key === permission
    ) || null;
  }

  function getGlobalOverride(permission) {
    return globalPermissions.find(
      item => item.permission_key === permission
    ) || null;
  }

  function hasGlobalPermission(permission) {
    if (!permission || !loaded) return false;

    if (roleLevel(getUser()?.role) >= 4) return true;

    const override = getGlobalOverride(permission);

    if (override && override.enabled !== null && override.enabled !== undefined) {
      return override.enabled === true;
    }

    return getRoleDefault(permission)?.enabled === true;
  }

  function getEffectiveLocationPermission(
    permission,
    locationId = getLocationId()
  ) {
    if (!permission || !locationId || !loaded) return false;

    const key = permission === "confirm_stock"
      ? "perform_stock_count"
      : permission;

    const field = LOCATION_FIELDS[key];
    const record = locationPermissions.find(
      item => item.location_id === locationId
    );

    if (record && field) {
      let value = record[field];

      if (key === "perform_stock_count" && value == null) {
        value = record.confirm_stock;
      }

      if (value !== null && value !== undefined) {
        return value === true;
      }
    }

    const user = getUser();
    const location = (window.StockTrackerLocations?.getAll() || []).find(
      item => item.id === locationId
    );

    if (
      user &&
      location &&
      roleLevel(user.role) < 3 &&
      location.department !== "both" &&
      user.department !== location.department
    ) {
      return false;
    }

    return hasGlobalPermission(key);
  }

  function hasLocationPermission(
    permission,
    locationId = getLocationId()
  ) {
    return getEffectiveLocationPermission(permission, locationId);
  }

  function canAccessLocation(locationId) {
    return hasLocationPermission("view_stock", locationId);
  }

  function getDepartmentOverride(department) {
    return departmentPermissions.find(
      item => item.department === department
    ) || null;
  }

  function canApproveDepartment(department) {
    const user = getUser();

    if (!user || !department || !canViewManagement()) return false;
    if (!hasGlobalPermission("approve_stock_counts")) return false;

    const level = roleLevel(user.role);

    if (level < 2) return false;
    if (level === 2 && user.department !== department) return false;

    const override = getDepartmentOverride(department);

    return override?.can_approve_counts == null
      ? true
      : override.can_approve_counts === true;
  }

  function canApproveStockAction(actionType, locationId = getLocationId()) {
    const user = getUser();
    const locations = window.StockTrackerLocations;
    const location = (locations?.getAll() || []).find(
      item => item.id === locationId
    );

    if (!user || !location || !canViewManagement()) return false;

    const permission = {
      addition: "approve_stock_additions",
      removal: "approve_stock_withdrawals",
      count: "approve_stock_counts"
    }[actionType];

    if (!permission || !hasLocationPermission(permission, locationId)) {
      return false;
    }

    const level = roleLevel(user.role);

    if (level < 2) return false;
    if (level === 2 && user.department !== location.department) {
      return false;
    }

    const override = getDepartmentOverride(location.department);

    if (!override) return true;

    const field = {
      addition: "can_approve_additions",
      removal: "can_approve_withdrawals",
      count: "can_approve_counts"
    }[actionType];

    return override[field] == null ? true : override[field] === true;
  }

  function requiresApproval(
    permission,
    locationId = getLocationId()
  ) {
    const user = getUser();
    if (!user || !permission) return false;

    if (roleLevel(user.role) >= 4) return false;

    const key = permission === "confirm_stock"
      ? "perform_stock_count"
      : permission;

    const override = getGlobalOverride(key);
    const roleDefault = getRoleDefault(key);

    let required = override?.requires_approval;

    if (required === null || required === undefined) {
      required = roleDefault?.requires_approval;
    }

    required = required === true;

    if (
      key === "perform_stock_count" &&
      !hasLocationPermission("submit_count_without_approval", locationId)
    ) {
      required = true;
    }

    return required;
  }

  function roleLevel(role) {
    return ({
      staff: 1,
      team_leader: 2,
      deputy_manager: 3,
      head_chef: 3,
      manager: 4,
      admin: 5
    })[role] || 0;
  }

  function getLocationPermissions(locationId = getLocationId()) {
    if (!locationId) return null;

    return locationPermissions.find(
      item => item.location_id === locationId
    ) || null;
  }

  function getGlobalPermissions() {
    return [...globalPermissions];
  }

  function getDepartmentPermissions() {
    return [...departmentPermissions];
  }

  function getLocationPermissionList() {
    return [...locationPermissions];
  }

  function getRoleDefaults() {
    return [...roleDefaults];
  }

  function canManageMembers() {
    return roleLevel(getUser()?.role) >= 4 ||
      (canViewManagement() && hasGlobalPermission("manage_members"));
  }

  function canManageLocations() {
    return roleLevel(getUser()?.role) >= 4 ||
      (canViewManagement() && hasGlobalPermission("manage_locations"));
  }

  function canManageProducts() {
    return roleLevel(getUser()?.role) >= 4 ||
      (canViewManagement() && hasGlobalPermission("manage_products"));
  }

  function canManagePermissions() {
    return roleLevel(getUser()?.role) >= 4;
  }

  function canViewManagement() {
    return roleLevel(getUser()?.role) >= 4 || hasGlobalPermission("view_management");
  }

  function canViewAuditHistory() {
    return getUser()?.role === "admin";
  }

  window.StockTrackerPermissions = Object.freeze({
    load,
    reset,
    hasLoaded: () => loaded,

    hasLocationPermission,
    getEffectiveLocationPermission,
    hasGlobalPermission,
    requiresApproval,
    canApproveDepartment,
    canApproveStockAction,
    canAccessLocation,

    getLocationPermissions,
    getGlobalPermissions,
    getDepartmentPermissions,
    getLocationPermissionList,
    getRoleDefaults,

    canManageMembers,
    canManageLocations,
    canManageProducts,
    canManagePermissions,
    canViewManagement,
    canViewAuditHistory
  });

  window.addEventListener(
    "stocktracker:authenticated",
    () => load()
  );
})();
