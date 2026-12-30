/* =========================================================
   STOCKTRACKER - GLOBAL STOCK AND PRODUCT CATALOGUE
   ========================================================= */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const state = { products: [], categories: [], locations: [], stock: [], editingId: null, busy: false };
  const db = () => window.stockTrackerDb;
  const permissions = () => window.StockTrackerPermissions;

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
  }
  function message(text, kind = "info") {
    const target = $("globalStockMessage");
    target.textContent = text;
    target.className = "global-stock-message " + kind;
    target.hidden = !text;
  }
  function can(key) { return Boolean(permissions()?.hasGlobalPermission(key)); }
  function renderPermissionControls() {
    const create = can("create_products");
    $("showAddProduct").hidden = !create;
    const any = create || can("edit_products") || can("deactivate_products");
    $("productPermissionHint").textContent = any ? "" : "You have view-only access to the product catalogue.";
  }
  function categoryName(id) {
    return state.categories.find(c => c.id === id)?.name || "Uncategorised";
  }
  function stockFor(productId, locationId) {
    const row = state.stock.find(x => x.product_id === productId && x.location_id === locationId);
    return row ? Number(row.quantity || 0) : null;
  }
  function visibleProducts() {
    const q = $("globalProductSearch").value.trim().toLowerCase();
    const category = $("globalCategoryFilter").value;
    const status = $("globalStatusFilter").value;
    return state.products.filter(p => {
      const matchesText = !q || [p.name,p.brand,p.sku,p.description].some(v => String(v || "").toLowerCase().includes(q));
      const matchesCategory = !category || p.category_id === category;
      const matchesStatus = status === "all" || (status === "discontinued" ? !p.active : p.active);
      return matchesText && matchesCategory && matchesStatus;
    });
  }
  function renderTable() {
    const head = $("globalStockHead"), body = $("globalStockBody");
    head.innerHTML = "<tr><th>Product</th><th>Brand / SKU</th><th>Category</th>" +
      state.locations.map(l => "<th>" + esc(l.name) + "</th>").join("") +
      "<th>Status</th><th>Actions</th></tr>";
    const products = visibleProducts();
    $("globalTableCount").textContent = products.length + (products.length === 1 ? " product" : " products");
    if (!products.length) {
      body.innerHTML = '<tr><td colspan="' + (5 + state.locations.length) + '">No matching products found.</td></tr>';
    } else {
      body.innerHTML = products.map(p => {
        const cells = state.locations.map(l => {
          const qty = stockFor(p.id,l.id);
          return "<td class=\"global-quantity\">" + (qty === null ? "—" : esc(qty) + " " + esc(p.unit || "units")) + "</td>";
        }).join("");
        const actions = [
          can("edit_products") && p.active ? '<button type="button" class="btn btn-small btn-secondary" data-edit="' + esc(p.id) + '">Edit</button>' : "",
          can("deactivate_products") && p.active ? '<button type="button" class="btn btn-small btn-danger" data-discontinue="' + esc(p.id) + '">Discontinue</button>' : ""
        ].filter(Boolean).join(" ");
        return "<tr><td><strong>" + esc(p.name) + "</strong>" + (p.description ? '<small class="global-product-description">' + esc(p.description) + '</small>' : "") + "</td>" +
          "<td>" + esc(p.brand || "—") + "<small class=\"global-product-description\">" + esc(p.sku || "No SKU") + "</small></td>" +
          "<td>" + esc(categoryName(p.category_id)) + "</td>" + cells +
          '<td><span class="global-status ' + (p.active ? "active" : "discontinued") + '">' + (p.active ? "Active" : "Discontinued") + "</span></td>" +
          "<td class=\"global-product-actions\">" + (actions || "—") + "</td></tr>";
      }).join("");
    }
    const active = state.products.filter(p => p.active);
    const totalUnits = state.stock.reduce((sum,row) => sum + Number(row.quantity || 0),0);
    const low = active.filter(p => {
      const total = state.stock.filter(s => s.product_id === p.id).reduce((sum,s) => sum + Number(s.quantity || 0),0);
      return total <= Number(p.minimum_stock || 0);
    }).length;
    $("globalProductCount").textContent = active.length;
    $("globalLocationCount").textContent = state.locations.length;
    $("globalUnitCount").textContent = totalUnits;
  }
  function fillCategorySelects() {
    const options = state.categories.map(c => '<option value="' + esc(c.id) + '">' + esc(c.name) + "</option>").join("");
    $("globalCategoryFilter").innerHTML = '<option value="">All categories</option>' + options;
    $("globalProductCategory").innerHTML = '<option value="">No category</option>' + options;
  }
  async function loadData() {
    if (!db() || !permissions()) throw new Error("The database connection is not ready.");
    if (!permissions().hasLoaded()) {
      const ok = await permissions().load();
      if (!ok) throw new Error("Your permissions could not be loaded.");
    }
    const allLocations = await window.StockTrackerLocations.load();
    state.locations = (allLocations || []).filter(l => permissions().canAccessLocation(l.id));
    if (!state.locations.length) throw new Error("You do not currently have permission to view stock at any active location.");
    const [productsResult,categoriesResult,stockResult] = await Promise.all([
      db().from("products").select("id,name,brand,sku,category_id,unit,minimum_stock,active,description,container_type,pack_size,pack_unit,group_type,group_value,updated_at").order("name",{ascending:true}),
      db().from("categories").select("id,name,description").order("name",{ascending:true}),
      db().from("stock_levels").select("id,product_id,location_id,quantity,updated_at").in("location_id",state.locations.map(l=>l.id))
    ]);
    if (productsResult.error) throw productsResult.error;
    if (categoriesResult.error) throw categoriesResult.error;
    if (stockResult.error) throw stockResult.error;
    state.products = productsResult.data || [];
    state.categories = categoriesResult.data || [];
    state.stock = stockResult.data || [];
    fillCategorySelects();
    renderPermissionControls();
    renderTable();
  }
  function openEditor(product) {
    state.editingId = product?.id || null;
    $("globalProductForm").reset();
    $("productEditorTitle").textContent = product ? "Edit product" : "Add product";
    $("globalProductName").value = product?.name || "";
    $("globalProductBrand").value = product?.brand || "";
    $("globalProductSku").value = product?.sku || "";
    $("globalProductCategory").value = product?.category_id || "";
    $("globalProductUnit").value = product?.unit || "individual";
    $("globalProductMinimum").value = product?.minimum_stock ?? 0;
    $("globalProductPackSize").value = product?.pack_size ?? "";
    $("globalProductPackUnit").value = product?.pack_unit || "";
    $("globalProductDescription").value = product?.description || "";
    $("saveGlobalProduct").textContent = product ? "Save changes" : "Add product";
    $("productEditor").hidden = false;
    $("productEditor").scrollIntoView({behavior:"smooth",block:"start"});
    $("globalProductName").focus({preventScroll:true});
  }
  function closeEditor() {
    state.editingId = null;
    $("productEditor").hidden = true;
    $("globalProductForm").reset();
  }
  async function saveProduct(event) {
    event.preventDefault();
    if (state.busy) return;
    const action = state.editingId ? "update" : "create";
    const permission = action === "create" ? "create_products" : "edit_products";
    if (!can(permission)) { message("You do not have permission to " + action + " products.","error"); return; }
    const packSize = $("globalProductPackSize").value.trim();
    const packUnit = $("globalProductPackUnit").value.trim();
    if ((packSize && !packUnit) || (!packSize && packUnit)) {
      message("Enter both pack size and pack unit, or leave both blank.","error"); return;
    }
    const payload = {
      name:$("globalProductName").value.trim(),
      brand:$("globalProductBrand").value.trim(),
      sku:$("globalProductSku").value.trim(),
      category_id:$("globalProductCategory").value,
      unit:$("globalProductUnit").value.trim(),
      minimum_stock:Number($("globalProductMinimum").value),
      pack_size:packSize || null,
      pack_unit:packUnit || null,
      description:$("globalProductDescription").value.trim()
    };
    state.busy = true;
    $("saveGlobalProduct").disabled = true;
    try {
      const {data,error} = await db().rpc("submit_product_change",{
        p_action:action,p_product_id:state.editingId,p_payload:payload
      });
      if (error) throw error;
      closeEditor();
      await loadData();
      message(data?.status === "pending_approval" ? "Product change submitted for approval." : (action === "create" ? "Product added successfully." : "Product updated successfully."),"success");
    } catch (error) {
      console.error("Global Stock product save failed:",error);
      message(error.message || "Could not save the product.","error");
    } finally {
      state.busy = false;
      $("saveGlobalProduct").disabled = false;
    }
  }
  async function discontinueProduct(id) {
    const product = state.products.find(p=>p.id===id);
    if (!product || !product.active || !can("deactivate_products")) return;
    if (!window.confirm('Discontinue "' + product.name + '"? It will remain in the database and its stock history will be retained.')) return;
    try {
      const {data,error} = await db().rpc("submit_product_change",{
        p_action:"deactivate",p_product_id:id,p_payload:{}
      });
      if (error) throw error;
      await loadData();
      message(data?.status === "pending_approval" ? "Discontinuation submitted for approval." : "Product discontinued. Its database record and history have been retained.","success");
    } catch (error) {
      console.error("Global Stock discontinue failed:",error);
      message(error.message || "Could not discontinue the product.","error");
    }
  }
  async function refresh() {
    message("Loading global stock…");
    $("refreshGlobalStock").disabled = true;
    try { await loadData(); message("Global Stock is up to date.","success"); }
    catch (error) { console.error("Global Stock load failed:",error); message(error.message || "Could not load Global Stock.","error"); }
    finally { $("refreshGlobalStock").disabled = false; }
  }
  function bind() {
    $("refreshGlobalStock").addEventListener("click",refresh);
    $("showAddProduct").addEventListener("click",()=>openEditor(null));
    $("closeProductEditor").addEventListener("click",closeEditor);
    $("cancelProductEdit").addEventListener("click",closeEditor);
    $("globalProductForm").addEventListener("submit",saveProduct);
    ["globalProductSearch","globalCategoryFilter","globalStatusFilter"].forEach(id => {
      $(id).addEventListener(id==="globalProductSearch"?"input":"change",renderTable);
    });
    $("globalStockBody").addEventListener("click",event=>{
      const edit=event.target.closest("[data-edit]");
      const discontinue=event.target.closest("[data-discontinue]");
      if(edit){const product=state.products.find(p=>p.id===edit.dataset.edit);if(product)openEditor(product);}
      if(discontinue)discontinueProduct(discontinue.dataset.discontinue);
    });
  }
  async function start() {
    bind();
    if (window.StockTrackerAuth?.getCurrentUser()) await refresh();
    window.addEventListener("stocktracker:authenticated",refresh);
    window.addEventListener("stocktracker:permissionsloaded",refresh);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();