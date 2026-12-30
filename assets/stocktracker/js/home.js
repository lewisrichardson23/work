/* =====================================
   STOCKTRACKER HOMEPAGE
   File: assets/stocktracker/js/home.js
   ===================================== */

(function () {
  "use strict";

  const BASE = "/work/stocktracker/";
  const SHARED_LOCATION_PAGE = BASE + "locations/";

  let refreshPromise = null;

  function el(id) { return document.getElementById(id); }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function setHidden(element, hidden) {
    if (!element) return;
    element.classList.toggle("hidden", hidden);
    element.classList.toggle("home-hidden", hidden);
  }

  function showLocationMessage(message) {
    const target = el("locationCards");
    if (!target) return;
    target.innerHTML = `<div class="home-empty">${escapeHTML(message)}</div>`;
  }

  function renderLocations() {
    const target = el("locationCards");
    if (!target) return;
    const locations = window.StockTrackerLocations?.getAll() || [];
    const permissions = window.StockTrackerPermissions;

    if (!permissions || !permissions.hasLoaded()) {
      showLocationMessage("Loading locations...");
      return;
    }

    const accessibleLocations = locations.filter(location =>
      location && location.id && location.slug &&
      location.is_active !== false &&
      permissions.canAccessLocation(location.id)
    );

    if (!accessibleLocations.length) {
      showLocationMessage("No locations are currently available.");
      return;
    }

    target.innerHTML = accessibleLocations.map(location => {
      const slug = encodeURIComponent(location.slug);
      return `
        <a class="home-tile"
           href="${SHARED_LOCATION_PAGE}?location=${slug}">
          <span class="home-tile-icon">📦</span>
          <span class="home-tile-name">${escapeHTML(location.name)}</span>
        </a>
      `;
    }).join("");
  }

  function renderStockCheck() {
    const card = el("stockCheckCard");
    if (!card) return;
    const permissions = window.StockTrackerPermissions;
    const locations = window.StockTrackerLocations?.getAll() || [];
    const allowed = Boolean(
      permissions && permissions.hasLoaded() &&
      locations.some(location =>
        location && location.is_active !== false &&
        permissions.hasLocationPermission("perform_stock_count", location.id)
      )
    );
    setHidden(card, !allowed);
  }

  function renderGlobalStock() {
    const card = el("globalStockCard");
    if (!card) return;
    const permissions = window.StockTrackerPermissions;
    const locations = window.StockTrackerLocations?.getAll() || [];
    const allowed = Boolean(
      permissions && permissions.hasLoaded() &&
      locations.some(location =>
        location && location.is_active !== false &&
        permissions.canAccessLocation(location.id)
      )
    );
    setHidden(card, !allowed);
  }

  function renderHomeFeatures() {
    renderHomeFeatures();
    renderGlobalStock();
    const wrapper = el("homeFeatureCards");
    if (wrapper) {
      const visible = [el("stockCheckCard"), el("globalStockCard")]
        .some(card => card && !card.classList.contains("hidden"));
      setHidden(wrapper, !visible);
    }
  }

  function renderManagement() {
    const card = el("managementCard");
    if (!card) return;
    const permissions = window.StockTrackerPermissions;
    const allowed = Boolean(
      permissions && permissions.hasLoaded() &&
      permissions.canViewManagement()
    );
    setHidden(card, !allowed);
  }

  function waitForPermissions() {
    const permissions = window.StockTrackerPermissions;
    if (!permissions) return Promise.resolve(false);
    if (permissions.hasLoaded()) return Promise.resolve(true);

    return new Promise(resolve => {
      let finished = false;
      let timeout;
      function finish(result) {
        if (finished) return;
        finished = true;
        window.removeEventListener("stocktracker:permissionsloaded", onLoaded);
        clearTimeout(timeout);
        resolve(result);
      }
      function onLoaded() { finish(permissions.hasLoaded()); }
      window.addEventListener("stocktracker:permissionsloaded", onLoaded);
      timeout = setTimeout(() => finish(permissions.hasLoaded()), 12000);
      if (permissions.hasLoaded()) finish(true);
    });
  }

  async function refreshDashboard() {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async function () {
      const permissions = window.StockTrackerPermissions;
      const locations = window.StockTrackerLocations;
      if (!permissions || !locations) {
        showLocationMessage("Could not load the application.");
        return;
      }

      showLocationMessage("Loading locations...");
      const permissionsReady = await waitForPermissions();
      if (!permissionsReady) {
        showLocationMessage("Could not load your locations. Please refresh.");
        setHidden(el("managementCard"), true);
        return;
      }

      try {
        await locations.load();
        renderLocations();
        renderManagement();
        renderHomeFeatures();
      } catch (error) {
        console.error("StockTracker homepage error:", error);
        showLocationMessage("Could not load your locations.");
      }
    })();

    try { await refreshPromise; }
    finally { refreshPromise = null; }
  }

  window.refreshDashboard = refreshDashboard;
  window.addEventListener("stocktracker:authenticated", refreshDashboard);
  window.addEventListener("stocktracker:permissionsloaded", () => {
    if (window.StockTrackerAuth?.isAuthenticated()) {
      renderLocations();
      renderManagement();
      renderHomeFeatures();
    }
  });
  window.addEventListener("stocktracker:locationchange", () => {
    renderLocations();
    renderHomeFeatures();
  });
})();
