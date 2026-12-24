/* =========================================================
   STOCKTRACKER - LOCATIONS
   File: assets/stocktracker/js/locations.js
   ========================================================= */

(function () {
  "use strict";

  let locations = [];
  let activeLocation = null;
  let loading = false;

  function getDb() {
    return window.stockTrackerDb || null;
  }

  function getElement(id) {
    return document.getElementById(id);
  }

  function getCurrentUser() {
    return window.StockTrackerAuth?.getCurrentUser() || null;
  }

  function getPermissions() {
    return window.StockTrackerPermissions || null;
  }

  function showMessage(message, type = "error") {
    if (typeof window.showMessage === "function") {
      window.showMessage(message, type);
      return;
    }

    const target = getElement("message");

    if (target) {
      target.textContent = message;
      target.className = type;
    } else {
      console.log(message);
    }
  }

  function getLocationId() {
    return activeLocation?.id || null;
  }

  function getLocation() {
    return activeLocation;
  }

  function getLocations() {
    return [...locations];
  }

  function canAccess(locationId) {
    const user = getCurrentUser();

    if (!user) return false;

    if (["admin", "manager"].includes(user.role)) {
      return true;
    }

    const permissions = getPermissions();

    if (!permissions) return false;

    return permissions.canAccessLocation(locationId);
  }

  function notifyLocationChange(location) {
    window.dispatchEvent(
      new CustomEvent("stocktracker:locationchange", {
        detail: {
          location,
          locationId: location?.id || null
        }
      })
    );
  }

  function setActiveLocation(locationId) {
    const selected = locations.find(
      location => location.id === locationId
    );

    if (!selected) {
      showMessage(
        "That location is not available.",
        "error"
      );

      return false;
    }

    if (!canAccess(selected.id)) {
      showMessage(
        "You do not have permission to access this location.",
        "error"
      );

      return false;
    }

    activeLocation = selected;

    const selector = getElement("locationSelector");

    if (selector) {
      selector.value = selected.id;
    }

    notifyLocationChange(selected);

    return true;
  }

  function renderLocationSelector() {
    const selector = getElement("locationSelector");

    if (!selector) return;

    selector.replaceChildren();

    locations.forEach(location => {
      const option = document.createElement("option");

      option.value = location.id;
      option.textContent = location.name;

      selector.appendChild(option);
    });

    if (activeLocation) {
      selector.value = activeLocation.id;
    }

    selector.disabled = locations.length === 0;
  }

  async function loadLocations() {
    const db = getDb();

    if (!db) {
      showMessage(
        "The database connection is not ready.",
        "error"
      );

      return [];
    }

    if (loading) return getLocations();

    loading = true;

    try {
      const { data, error } = await db
        .from("locations")
        .select(`
          id,
          name,
          slug,
          enable_view_stock,
          enable_confirm_stock,
          enable_add_stock,
          enable_withdraw_stock,
          enable_history,
          is_active,
          created_at
        `)
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) throw error;

      const user = getCurrentUser();

      if (!user) {
        locations = [];
        activeLocation = null;
        renderLocationSelector();
        return [];
      }

      const allLocations = data || [];

      locations = allLocations.filter(location =>
        canAccess(location.id)
      );

      if (
        activeLocation &&
        !locations.some(
          location => location.id === activeLocation.id
        )
      ) {
        activeLocation = null;
      }

      if (!activeLocation && locations.length > 0) {
        activeLocation = locations[0];
      }

      renderLocationSelector();

      if (activeLocation) {
        notifyLocationChange(activeLocation);
      }

      return getLocations();

    } catch (error) {
      console.error(
        "StockTracker: Could not load locations:",
        error
      );

      showMessage(
        "Could not load locations. Please refresh and try again."
      );

      return [];

    } finally {
      loading = false;
    }
  }

  function initialiseLocations() {
    const selector = getElement("locationSelector");

    if (selector && !selector.dataset.locationReady) {
      selector.dataset.locationReady = "true";

      selector.addEventListener("change", () => {
        setActiveLocation(selector.value);
      });
    }

    window.addEventListener(
      "stocktracker:locationchange",
      event => {
        if (event.detail?.location) {
          activeLocation = event.detail.location;
        }
      }
    );

    window.addEventListener(
      "stocktracker:authenticated",
      () => {
        loadLocations();
      }
    );
  }

  window.StockTrackerLocations = Object.freeze({
    initialise: initialiseLocations,
    load: loadLocations,
    getAll: getLocations,
    getCurrent: getLocation,
    getCurrentId: getLocationId,
    setCurrent: setActiveLocation,
    canAccess
  });

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialiseLocations,
      { once: true }
    );
  } else {
    initialiseLocations();
  }
})();
