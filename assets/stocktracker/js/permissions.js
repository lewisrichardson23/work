
(function () {
  "use strict";

  let locationPermissions = [];
  let globalPermissions = [];
  let departmentPermissions = [];

  function getDb() {
    return window.stockTrackerDb;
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
  }

  async function load() {
    const db = getDb();
    const user = getUser();

    reset();

    if (!db || !user?.id) {
      return false;
    }

    const results = await Promise.all([
      db
        .from("user_location_permissions")
        .select("*")
        .eq("user_id", user.id),

      db
        .from("user_global_permissions")
        .select("permission_key, enabled")
        .eq("user_id", user.id),

      db
        .from("user_department_permissions")
        .select("department, can_approve_counts")
        .eq("user_id", user.id)
    ]);

    for (const result of results) {
      if (result.error) {
        console.error("StockTracker: Permission loading failed:", result.error);
        return false;
      }
    }

    locationPermissions = results[0].data || [];
    globalPermissions = results[1].data || [];
    departmentPermissions = results[2].data || [];

    return true;
  }

  function hasLocationPermission(permission, locationId = getLocationId()) {
    if (!locationId || !permission) return false;

    const user = getUser();

    if (user?.role === "admin" || user?.role === "manager") {
      return true;
    }

    const record = locationPermissions.find(
      (item) => item.location_id === locationId
    );

    if (!record) return false;

    const permissionMap = {
      view_stock: "view_stock",
      confirm_stock: "confirm_stock",
      add_stock: "add_stock",
      withdraw_stock: "withdraw_stock",
      view_history: "view_history",
      perform_stock_count: "perform_stock_count",
      submit_count_without_approval: "submit_count_without_approval"
    };

    const field = permissionMap[permission];

    return field ? record[field] === true : false;
  }

  function hasGlobalPermission(permission) {
    const user = getUser();

    if (user?.role === "admin") return true;

    return globalPermissions.some(
      (item) =>
        item.permission_key === permission &&
        item.enabled === true
    );
  }

  function canApproveDepartment(department) {
    const user = getUser();

    if (user?.role === "admin" || user?.role === "manager") {
      return true;
    }

    return departmentPermissions.some(
      (item) =>
        item.department === department &&
        item.can_approve_counts === true
    );
  }

  function canAccessLocation(locationId) {
    const user = getUser();

    if (user?.role === "admin" || user?.role === "manager") {
      return true;
    }

    return locationPermissions.some(
      (item) =>
        item.location_id === locationId &&
        item.view_stock === true
    );
  }

  function getLocationPermissions(locationId = getLocationId()) {
    if (!locationId) return null;

    return locationPermissions.find(
      (item) => item.location_id === locationId
    ) || null;
  }

  window.StockTrackerPermissions = Object.freeze({
    load,
    reset,
    hasLocationPermission,
    hasGlobalPermission,
    canApproveDepartment,
    canAccessLocation,
    getLocationPermissions
  });
})();
