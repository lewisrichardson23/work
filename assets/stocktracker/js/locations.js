/* =========================================================
   STOCKTRACKER - LOCATIONS
   File: assets/stocktracker/js/locations.js
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "stocktracker.selectedLocationSlug";
  let locations = [];
  let activeLocation = null;
  let loadPromise = null;

  function getDb() { return window.stockTrackerDb || null; }
  function getElement(id) { return document.getElementById(id); }
  function getCurrentUser() { return window.StockTrackerAuth?.getCurrentUser() || null; }
  function getPermissions() { return window.StockTrackerPermissions || null; }
  function getLocationId() { return activeLocation?.id || null; }
  function getLocation() { return activeLocation; }
  function getLocations() { return [...locations]; }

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

  function canAccess(locationId) {
    const user = getCurrentUser();
    const permissions = getPermissions();
    return Boolean(user && permissions?.hasLoaded() &&
      permissions.canAccessLocation(locationId));
  }

  function notifyLocationChange(location) {
    window.dispatchEvent(new CustomEvent("stocktracker:locationchange", {
      detail: { location, locationId: location?.id || null }
    }));
  }

  function getRequestedSlug() {
    try {
      return new URLSearchParams(window.location.search).get("location")?.trim() || "";
    } catch (_) {
      return "";
    }
  }

  function getStoredSlug() {
    try { return localStorage.getItem(STORAGE_KEY) || ""; }
    catch (_) { return ""; }
  }

  function storeSlug(slug) {
    try {
      if (slug) localStorage.setItem(STORAGE_KEY, slug);
      else localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  function setActiveLocation(locationId) {
    const selected = locations.find(location => location.id === locationId);
    if (!selected) {
      showMessage("That location is not available.", "error");
      return false;
    }
    if (!canAccess(selected.id)) {
      showMessage("You do not have permission to access this location.", "error");
      return false;
    }

    activeLocation = selected;
    storeSlug(selected.slug);
    const selector = getElement("locationSelector");
    if (selector) selector.value = selected.id;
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
    if (activeLocation) selector.value = activeLocation.id;
    selector.disabled = locations.length === 0;
  }

  async function loadLocations() {
    const db = getDb();
    if (!db) {
      showMessage("The database connection is not ready.", "error");
      return [];
    }
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
    try {
      const { data, error } = await db
        .from("locations")
        .select("id,name,slug,enable_view_stock,enable_confirm_stock,enable_add_stock,enable_withdraw_stock,enable_history,department,is_active,created_at")
        .eq("is_active", true)
        .order("name", { ascending: true });
      if (error) throw error;

      const user = getCurrentUser();
      const permissions = getPermissions();
      if (!user || !permissions?.hasLoaded()) {
        locations = [];
        activeLocation = null;
        renderLocationSelector();
        return [];
      }

      locations = (data || []).filter(location => canAccess(location.id));
      const requestedSlug = getRequestedSlug();
      const storedSlug = getStoredSlug();
      const requestedLocation = requestedSlug
        ? locations.find(location => location.slug === requestedSlug)
        : null;
      const storedLocation = storedSlug
        ? locations.find(location => location.slug === storedSlug)
        : null;

      // Explicit homepage selection takes priority; otherwise preserve the
      // user's last permitted location when moving between action pages.
      const selected = requestedLocation || storedLocation ||
        (activeLocation && locations.find(location => location.id === activeLocation.id)) ||
        locations[0] || null;

      activeLocation = selected;
      if (selected) storeSlug(selected.slug);
      else storeSlug("");

      renderLocationSelector();
      if (activeLocation) notifyLocationChange(activeLocation);

      if (requestedSlug && !requestedLocation) {
        showMessage("That location is unavailable or you do not have permission to access it. Showing your default location.", "error");
      }
      return getLocations();

    } catch (error) {
      console.error("StockTracker: Could not load locations:", error);
      showMessage("Could not load locations. Please refresh and try again.");
      return [];
    } finally {
      // The shared promise is cleared by the outer finally below.
    }
    })();

    try {
      return await loadPromise;
    } finally {
      loadPromise = null;
    }
  }

  function initialiseLocations() {
    const selector = getElement("locationSelector");
    if (selector && !selector.dataset.locationReady) {
      selector.dataset.locationReady = "true";
      selector.addEventListener("change", () => setActiveLocation(selector.value));
    }

    window.addEventListener("stocktracker:locationchange", event => {
      if (event.detail?.location) activeLocation = event.detail.location;
    });

    window.addEventListener("stocktracker:authenticated", async () => {
      const permissions = getPermissions();
      if (!permissions?.hasLoaded()) await permissions?.load();
      await loadLocations();
    });

    window.addEventListener("stocktracker:permissionsloaded", () => {
      if (getCurrentUser()) loadLocations();
    });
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
    document.addEventListener("DOMContentLoaded", initialiseLocations, { once: true });
  } else {
    initialiseLocations();
  }
})();
