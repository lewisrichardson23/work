/* =========================================================
   STOCKTRACKER - STOCK MANAGEMENT
   File: assets/stocktracker/js/stock.js
   ========================================================= */

(function () {
  "use strict";

  let stockItems = [];
  let allLocationStock = [];
  let loading = false;
  let currentRequest = 0;

  function getDb() {
    return window.stockTrackerDb || null;
  }

  function getLocationId() {
    return window.StockTrackerLocations?.getCurrentId() || null;
  }

  function getUser() {
    return window.StockTrackerAuth?.getCurrentUser() || null;
  }

  function getElement(id) {
    return document.getElementById(id);
  }

  function notify(message, type = "error") {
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

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]
    );
  }

  async function loadStock() {
    const db = getDb();
    const locationId = getLocationId();

    const requestId = ++currentRequest;

    if (!db || !locationId) {
      stockItems = [];
      renderStockTable();
      return [];
    }

    try {
      const { data, error } = await db
        .from("stock_levels")
        .select(`
          id,
          product_id,
          location_id,
          quantity,
          updated_at,
          products (
            id,
            name,
            sku,
            container_type, unit_size, unit_size_unit,
            minimum_stock,
            category_id,
            active,
            group_type,
            group_value
          )
        `)
        .eq("location_id", locationId)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      if (requestId !== currentRequest) {
        return stockItems;
      }

      stockItems = (data || []).filter(
        item => item.products?.active !== false
      );

      window.dispatchEvent(
        new CustomEvent("stocktracker:stockloaded", {
          detail: {
            locationId,
            items: stockItems
          }
        })
      );

      return getStock();

    } catch (error) {
      console.error(
        "StockTracker: Stock loading failed:",
        error
      );

      notify(
        "Could not load stock for this location."
      );

      return [];

    } finally {
      if (requestId === currentRequest) {
        loading = false;
      }
    }
  }

  async function loadAllLocationsStock() {
    const db = getDb();

    if (!db) return [];

    const locations =
      window.StockTrackerLocations?.getAll() || [];

    if (locations.length === 0) {
      allLocationStock = [];
      return [];
    }

    try {
      const locationIds = locations.map(
        location => location.id
      );

      const { data, error } = await db
        .from("stock_levels")
        .select(`
          id,
          product_id,
          location_id,
          quantity,
          updated_at,
          products (
            id,
            name,
            sku,
            container_type, unit_size, unit_size_unit,
            minimum_stock,
            category_id,
            active,
            group_type,
            group_value
          )
        `)
        .in("location_id", locationIds)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      allLocationStock = (data || []).filter(
        item => item.products?.active !== false
      );

      return getAllLocationsStock();

    } catch (error) {
      console.error(
        "StockTracker: All-location stock loading failed:",
        error
      );

      notify(
        "Could not load stock across all locations."
      );

      return [];
    }
  }

  function getStock() {
    return [...stockItems];
  }

  function getAllLocationsStock() {
    return [...allLocationStock];
  }

  function getProductStock(productId) {
    const item = stockItems.find(
      stock => stock.product_id === productId
    );

    return item?.quantity ?? 0;
  }

  function getProductStockAtLocation(
    productId,
    locationId
  ) {
    const item = allLocationStock.find(
      stock =>
        stock.product_id === productId &&
        stock.location_id === locationId
    );

    return item?.quantity ?? 0;
  }

  function getLowStockItems() {
    return stockItems.filter(item => {
      const minimum =
        item.products?.minimum_stock ?? 0;

      return item.quantity <= minimum;
    });
  }

  function getTotalUnits() {
    return stockItems.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );
  }

  function getUniqueProductCount() {
    return stockItems.length;
  }

  async function recordMovement({
    productId,
    movementType,
    quantity,
    notes = ""
  }) {
    const db = getDb();
    const locationId = getLocationId();

    if (!db || !locationId) {
      throw new Error(
        "Select a location before recording stock."
      );
    }

    if (!getUser()) {
      throw new Error("You must be signed in.");
    }

    if (!productId) {
      throw new Error("Select a product.");
    }

    if (
      !["addition", "removal"].includes(movementType)
    ) {
      throw new Error(
        "Invalid stock movement type."
      );
    }

    const amount = Number(quantity);

    if (
      !Number.isInteger(amount) ||
      amount <= 0
    ) {
      throw new Error(
        "Quantity must be a positive whole number."
      );
    }

    const permission =
      movementType === "addition"
        ? "add_stock"
        : "withdraw_stock";

    if (
      !window.StockTrackerPermissions?.hasLocationPermission(
        permission,
        locationId
      )
    ) {
      throw new Error(
        "You do not have permission to perform this action."
      );
    }

    const { data, error } = await db.rpc(
      "record_stock_movement",
      {
        p_product_id: productId,
        p_location_id: locationId,
        p_movement_type: movementType,
        p_quantity: amount,
        p_notes: notes || null
      }
    );

    if (error) throw error;

    const { data: pendingRequest, error: requestError } = await db
      .from("stock_action_requests")
      .select("id, status")
      .eq("id", data)
      .eq("requester_id", getUser().id)
      .maybeSingle();

    if (requestError) throw requestError;

    if (pendingRequest?.status === "pending_approval") {
      window.dispatchEvent(
        new CustomEvent("stocktracker:stockrequestsubmitted", {
          detail: {
            requestId: pendingRequest.id,
            locationId,
            productId,
            movementType,
            quantity: amount
          }
        })
      );

      return {
        id: pendingRequest.id,
        status: "pending_approval"
      };
    }

    await loadStock();
    await loadAllLocationsStock();

    window.dispatchEvent(
      new CustomEvent("stocktracker:stockchanged", {
        detail: {
          locationId,
          productId,
          movementType,
          quantity: amount
        }
      })
    );

    return {
      id: data,
      status: "completed"
    };
  }

  function renderStockTable(
    targetId = "stockTableBody",
    items = stockItems
  ) {
    const target = getElement(targetId);

    if (!target) return;

    if (!items.length) {
      target.innerHTML = `
        <tr>
          <td colspan="5">
            No stock records found for this location.
          </td>
        </tr>
      `;

      return;
    }

    target.innerHTML = items.map(item => {
      const product = item.products || {};
      const minimum = product.minimum_stock ?? 0;
      const quantity = Number(item.quantity || 0);

      const lowStock = quantity <= minimum;

      return `
        <tr>
          <td>${escapeHTML(product.name || "Unknown product")}</td>
          <td>${escapeHTML(product.sku || "—")}</td>
          <td>${escapeHTML(quantity)}</td>
          <td>${escapeHTML([product.container_type, product.unit_size ? String(product.unit_size) + (product.unit_size_unit || "") : ""].filter(Boolean).join(" ") || "units")}</td>
          <td>
            <span class="badge ${lowStock ? "low" : "good"}">
              ${lowStock ? "Low stock" : "In stock"}
            </span>
          </td>
        </tr>
      `;
    }).join("");
  }

  function initialiseStock() {
    window.addEventListener(
      "stocktracker:locationchange",
      async () => {
        await loadStock();
        renderStockTable();
      }
    );

    window.addEventListener(
      "stocktracker:stockchanged",
      () => {
        loadStock();
      }
    );
  }

  window.StockTrackerStock = Object.freeze({
    initialise,

    load: loadStock,
    loadAllLocations: loadAllLocationsStock,

    getAll: getStock,
    getAllLocations: getAllLocationsStock,

    getProductStock,
    getProductStockAtLocation,

    getLowStockItems,
    getTotalUnits,
    getUniqueProductCount,

    recordMovement,
    render: renderStockTable
  });

  function initialise() {
    initialiseStock();
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialise,
      { once: true }
    );
  } else {
    initialise();
  }
})();
