
(function () {
  "use strict";

  let stockItems = [];
  let loading = false;

  function getDb() {
    return window.stockTrackerDb;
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

    console.log(message);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  async function loadStock() {
    const db = getDb();
    const locationId = getLocationId();

    if (!db || !locationId) {
      stockItems = [];
      return [];
    }

    if (loading) return stockItems;

    loading = true;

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
            unit,
            minimum_stock,
            category_id,
            active
          )
        `)
        .eq("location_id", locationId)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      stockItems = (data || []).filter(
        (item) => item.products?.active !== false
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
      console.error("StockTracker: Stock loading failed:", error);
      notify("Could not load stock for this location.");
      return [];
    } finally {
      loading = false;
    }
  }

  function getStock() {
    return [...stockItems];
  }

  function getProductStock(productId) {
    const item = stockItems.find(
      (stock) => stock.product_id === productId
    );

    return item?.quantity ?? 0;
  }

  function getLowStockItems() {
    return stockItems.filter((item) => {
      const minimum = item.products?.minimum_stock ?? 0;
      return item.quantity <= minimum;
    });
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
      throw new Error("Select a location before recording stock.");
    }

    if (!getUser()) {
      throw new Error("You must be signed in.");
    }

    if (!productId) {
      throw new Error("Select a product.");
    }

    if (!["addition", "removal"].includes(movementType)) {
      throw new Error("Invalid stock movement type.");
    }

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount <= 0) {
      throw new Error("Quantity must be a positive whole number.");
    }

    const permission = movementType === "addition"
      ? "add_stock"
      : "withdraw_stock";

    if (
      !window.StockTrackerPermissions?.hasLocationPermission(
        permission,
        locationId
      )
    ) {
      throw new Error("You do not have permission to perform this action.");
    }

    const { data, error } = await db.rpc("record_stock_movement", {
      p_product_id: productId,
      p_location_id: locationId,
      p_movement_type: movementType,
      p_quantity: amount,
      p_notes: notes || null
    });

    if (error) throw error;

    await loadStock();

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

    return data;
  }

  function renderStockTable(targetId = "stockTableBody") {
    const target = getElement(targetId);

    if (!target) return;

    if (stockItems.length === 0) {
      target.innerHTML = `
        <tr>
          <td colspan="5">No stock records found for this location.</td>
        </tr>
      `;
      return;
    }

    target.innerHTML = stockItems.map((item) => {
      const product = item.products || {};
      const minimum = product.minimum_stock ?? 0;
      const lowStock = item.quantity <= minimum;

      return `
        <tr>
          <td>${escapeHTML(product.name || "Unknown product")}</td>
          <td>${escapeHTML(product.sku || "—")}</td>
          <td>${escapeHTML(item.quantity)}</td>
          <td>${escapeHTML(product.unit || "units")}</td>
          <td>${lowStock ? "Low stock" : "In stock"}</td>
        </tr>
      `;
    }).join("");
  }

  function initialiseStock() {
    window.addEventListener("stocktracker:locationchange", async () => {
      await loadStock();
      renderStockTable();
    });
  }

  window.StockTrackerStock = Object.freeze({
    initialise: initialiseStock,
    load: loadStock,
    getAll: getStock,
    getProductStock,
    getLowStockItems,
    recordMovement,
    render: renderStockTable
  });
})();
