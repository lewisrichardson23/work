/* =========================================================
   STOCKTRACKER — STOCK CHECK
   Dedicated homepage stock-count workflow.
   ========================================================= */
(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const db = window.stockTrackerDb;
  let lines = [];
  let draftId = null;
  let activeLocationId = null;
  let activeLineId = null;
  let saving = false;
  let initialising = false;
  let suppressLocationEvent = false;
  let loadSequence = 0;

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
  }

  function show(message, type = "") {
    $("message").textContent = message || "";
    $("message").className = type;
  }

  function countableLocations() {
    const permissions = window.StockTrackerPermissions;
    return (window.StockTrackerLocations?.getAll() || []).filter(location =>
      location && location.is_active !== false &&
      permissions?.hasLocationPermission("perform_stock_count", location.id)
    );
  }

  function renderLocationOptions() {
    const selector = $("locationSelector");
    const locations = countableLocations();
    const current = window.StockTrackerLocations?.getCurrent();
    selector.replaceChildren();

    locations.forEach(location => {
      const option = document.createElement("option");
      option.value = location.id;
      option.textContent = location.name;
      selector.appendChild(option);
    });

    selector.disabled = locations.length === 0;
    if (current && locations.some(location => location.id === current.id)) {
      selector.value = current.id;
    } else if (locations[0]) {
      selector.value = locations[0].id;
    }

    return locations;
  }

  function productPackSize(product) {
    const value = Number(product?.pack_size);
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  function linePackState(line) {
    const productSize = productPackSize(line.products);
    const storedSize = Number(line.pack_size_used);
    const savedSize = Number.isSafeInteger(storedSize) && storedSize > 0
      ? storedSize
      : productSize;

    if (line.full_packs_counted !== null && line.full_packs_counted !== undefined) {
      return {
        fullPacks: Number(line.full_packs_counted) || 0,
        loose: line.loose_quantity_counted == null
          ? 0 : Number(line.loose_quantity_counted),
        packSize: savedSize
      };
    }

    return {
      fullPacks: line.counted_quantity == null ? null : 0,
      loose: line.counted_quantity == null
        ? null : Number(line.counted_quantity),
      packSize: productSize
    };
  }

  function lineIsCounted(line) {
    return line.counted_quantity !== null && line.counted_quantity !== undefined;
  }

  function progress() {
    const total = lines.length;
    const counted = lines.filter(lineIsCounted).length;
    const percent = total ? Math.round(counted / total * 100) : 0;
    $("progressText").textContent = total
      ? counted + " of " + total + " counted · " + percent + "%"
      : "No products";
    $("progressBar").style.width = percent + "%";
    $("reviewButton")?.setAttribute("aria-label", "Review stock check");
    return { total, counted, percent };
  }

  function renderProducts() {
    const query = $("searchInput").value.trim().toLocaleLowerCase();
    const filtered = [...lines].sort((a, b) =>
      String(a.products?.name || "").localeCompare(
        String(b.products?.name || ""), "en",
        { sensitivity:"base", numeric:true }
      )
    ).filter(line => {
      const p = line.products || {};
      return (String(p.name || "") + " " + String(p.sku || "") + " " +
        String(p.brand || "")).toLocaleLowerCase().includes(query);
    });

    $("productList").innerHTML = filtered.length ? filtered.map(line => {
      const p = line.products || {};
      const meta = [p.brand, p.sku].filter(Boolean).join(" · ");
      const counted = lineIsCounted(line);
      return '<button type="button" class="stock-check-product-card" data-line-id="' +
        escapeHTML(line.id) + '">' +
        '<span class="stock-check-product-main">' +
          '<span class="stock-check-product-name">' + escapeHTML(p.name || "Unknown product") + '</span>' +
          (meta ? '<span class="stock-check-product-meta">' + escapeHTML(meta) + '</span>' : '') +
        '</span>' +
        '<span class="stock-check-product-status ' + (counted ? "is-counted" : "") + '">' +
          (counted ? "✓ Counted" : "Not counted") +
        '</span></button>';
    }).join("") : '<div class="stock-check-empty">' +
      (lines.length ? "No products match your search." : "No active products are assigned to this location.") +
      '</div>';

    $("productList").querySelectorAll("[data-line-id]").forEach(button => {
      button.addEventListener("click", () => openCount(button.dataset.lineId));
    });

    const state = progress();
    $("reviewButton").disabled = !state.total || state.counted !== state.total;
    $("draftStatus").textContent = draftId
      ? "Your draft is saved to this location. You can leave and return to continue."
      : "";
  }

  function updateModalTotal() {
    const fullRaw = $("fullPacksInput").value.trim();
    const looseRaw = $("looseQuantityInput").value.trim();
    const full = fullRaw === "" ? NaN : Number(fullRaw);
    const loose = looseRaw === "" ? NaN : Number(looseRaw);
    const packSize = $("packSizeSelect").value === ""
      ? null : Number($("packSizeSelect").value);
    const validFull = Number.isSafeInteger(full) && full >= 0;
    const validLoose = Number.isSafeInteger(loose) && loose >= 0;
    const validPack = packSize === null || (Number.isSafeInteger(packSize) && packSize > 0);
    const total = (validFull && validLoose && validPack)
      ? full * (packSize || 0) + loose : null;

    $("calculatedTotal").textContent = total === null
      ? "—" : total.toLocaleString("en-GB");
    $("confirmCountButton").disabled = !validFull || !validLoose ||
      !validPack || !Number.isSafeInteger(total) || total < 0 ||
      total > 2147483647 || saving;
  }

  function openCount(lineId) {
    const line = lines.find(item => item.id === lineId);
    if (!line) return;
    activeLineId = lineId;
    const p = line.products || {};
    const state = linePackState(line);
    const savedPackSize = productPackSize(p);
    const packSelect = $("packSizeSelect");

    $("modalProductName").textContent = p.name || "Product";
    $("modalProductMeta").textContent = [p.brand, p.sku].filter(Boolean).join(" · ");
    packSelect.replaceChildren();

    if (savedPackSize) {
      const option = document.createElement("option");
      option.value = String(savedPackSize);
      const packUnit = p.pack_unit || "bottles";
      option.textContent = savedPackSize + " " + packUnit + " per pack";
      packSelect.appendChild(option);
      packSelect.value = String(state.packSize || savedPackSize);
      packSelect.disabled = false;
      $("packSizeHelp").textContent = "Only the pack size saved against this product is available.";
      $("fullPacksInput").disabled = false;
    } else {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No saved pack size";
      packSelect.appendChild(option);
      packSelect.value = "";
      packSelect.disabled = true;
      $("packSizeHelp").textContent = "No pack size is saved for this product. Enter loose bottles only.";
      $("fullPacksInput").disabled = true;
    }

    $("fullPacksInput").value = savedPackSize
      ? (state.fullPacks === null ? "" : String(state.fullPacks))
      : "0";
    $("looseQuantityInput").value = state.loose === null ? "" : String(state.loose);
    $("countModal").classList.remove("hidden");
    $("countModal").setAttribute("aria-hidden", "false");
    $("stockCheckContent").classList.add("is-modal-open");
    document.body.classList.add("stock-check-modal-open");
    updateModalTotal();
    window.setTimeout(() => $("looseQuantityInput").focus(), 40);
  }

  function closeCount() {
    $("countModal").classList.add("hidden");
    $("countModal").setAttribute("aria-hidden", "true");
    $("stockCheckContent").classList.remove("is-modal-open");
    document.body.classList.remove("stock-check-modal-open");
    activeLineId = null;
  }

  async function saveLine(line, fullPacks, loose, packSize) {
    if (!draftId || !line) throw new Error("The stock-check draft is not ready.");
    const { error } = await db.rpc("save_stock_count_line_breakdown", {
      p_stock_count_id: draftId,
      p_line_id: line.id,
      p_full_packs: fullPacks,
      p_loose_quantity: loose,
      p_pack_size: packSize,
      p_notes: line.notes || null
    });
    if (error) throw error;

    line.full_packs_counted = fullPacks;
    line.loose_quantity_counted = loose;
    line.pack_size_used = packSize;
    line.counted_quantity = fullPacks * (packSize || 0) + loose;
  }

  async function confirmCount() {
    if (saving || !activeLineId) return;
    const line = lines.find(item => item.id === activeLineId);
    const full = Number($("fullPacksInput").value);
    const loose = Number($("looseQuantityInput").value);
    const packRaw = $("packSizeSelect").value;
    const packSize = packRaw === "" ? null : Number(packRaw);

    if (!Number.isSafeInteger(full) || full < 0 ||
        !Number.isSafeInteger(loose) || loose < 0 ||
        (packSize !== null && (!Number.isSafeInteger(packSize) || packSize <= 0))) {
      show("Enter whole numbers of zero or more for both quantities.", "error");
      return;
    }
    if (!productPackSize(line.products) && (packSize !== null || full !== 0)) {
      show("This product has no saved pack size. Enter loose bottles only.", "error");
      return;
    }

    saving = true;
    $("confirmCountButton").disabled = true;
    $("confirmCountButton").textContent = "Saving...";
    try {
      await saveLine(line, full, loose, packSize);
      closeCount();
      renderProducts();
      show("Count saved.", "success");
    } catch (error) {
      console.error("Stock Check save failed:", error);
      show(error.message || "Could not save this count. Your entry remains open; please try again.", "error");
    } finally {
      saving = false;
      $("confirmCountButton").textContent = "Confirm";
      updateModalTotal();
    }
  }

  function reviewCount() {
    const state = progress();
    if (!state.total || state.counted !== state.total) {
      show("Count every product before reviewing the stock check.", "error");
      return;
    }

    const ordered = [...lines].sort((a, b) =>
      String(a.products?.name || "").localeCompare(String(b.products?.name || ""), "en", { sensitivity:"base" })
    );
    $("reviewSummary").innerHTML =
      '<p><strong>Products counted:</strong> ' + ordered.length + '</p>' +
      '<div class="table-wrap"><table class="stock-check-review-table">' +
      '<thead><tr><th>Product</th><th>Counted total</th></tr></thead><tbody>' +
      ordered.map(line => '<tr><td>' + escapeHTML(line.products?.name || "Unknown product") +
        '</td><td>' + Number(line.counted_quantity).toLocaleString("en-GB") +
        '</td></tr>').join("") +
      '</tbody></table></div>';

    const requiresApproval = window.StockTrackerPermissions?.requiresApproval(
      "perform_stock_count", activeLocationId
    );
    $("submitCountButton").textContent = requiresApproval
      ? "Submit for approval" : "Submit stock check";
    $("reviewPanel").classList.remove("hidden");
    $("reviewPanel").scrollIntoView({ behavior:"smooth", block:"start" });
    show("");
  }

  async function submitCount() {
    if (saving || !draftId) return;
    const state = progress();
    if (!state.total || state.counted !== state.total) {
      $("reviewPanel").classList.add("hidden");
      show("Every product must have a confirmed count before submission.", "error");
      return;
    }

    saving = true;
    $("submitCountButton").disabled = true;
    $("submitCountButton").textContent = "Submitting...";
    try {
      const { error } = await db.rpc("submit_stock_count", {
        p_stock_count_id: draftId
      });
      if (error) throw error;

      const { data: count, error: statusError } = await db
        .from("stock_counts")
        .select("status")
        .eq("id", draftId)
        .single();
      if (statusError) throw statusError;

      $("reviewPanel").classList.add("hidden");
      if (count.status === "pending_approval") {
        show("Your stock check has been submitted and is awaiting approval. Stock has not changed yet.", "success");
      } else {
        show("Your stock check has been approved and the stock has been updated.", "success");
        window.dispatchEvent(new CustomEvent("stocktracker:stockchanged", {
          detail:{ locationId:activeLocationId, action:"stock_count" }
        }));
      }

      draftId = null;
      $("productList").innerHTML = '<div class="stock-check-empty">Stock check submitted.</div>';
      $("draftStatus").textContent = "This stock check has been submitted.";
      $("reviewButton").disabled = true;
    } catch (error) {
      console.error("Stock Check submission failed:", error);
      show(error.message || "Could not submit the stock check. Your draft is still available.", "error");
    } finally {
      saving = false;
      $("submitCountButton").disabled = false;
      $("submitCountButton").textContent = "Submit stock check";
    }
  }

  async function loadLocationDraft() {
    if (!db || !window.StockTrackerAuth?.getCurrentUser()) return;
    const sequence = ++loadSequence;
    const location = window.StockTrackerLocations?.getCurrent();
    const user = window.StockTrackerAuth.getCurrentUser();
    if (!location) {
      show("Select a location to start a stock check.", "info");
      return;
    }
    if (!window.StockTrackerPermissions?.hasLocationPermission("perform_stock_count", location.id)) {
      lines = [];
      draftId = null;
      renderProducts();
      show("You do not have permission to count stock at this location.", "error");
      return;
    }

    activeLocationId = location.id;
    lines = [];
    draftId = null;
    $("reviewPanel").classList.add("hidden");
    $("productList").innerHTML = '<div class="stock-check-empty">Loading products...</div>';
    $("draftStatus").textContent = "Loading your saved count...";

    try {
      const { data: existing, error: existingError } = await db
        .from("stock_counts")
        .select("id,created_at")
        .eq("location_id", location.id)
        .eq("created_by", user.id)
        .eq("status", "draft")
        .order("created_at", { ascending:false })
        .limit(1)
        .maybeSingle();
      if (existingError) throw existingError;
      if (sequence !== loadSequence) return;

      if (existing?.id) {
        draftId = existing.id;
      } else {
        const { data: createdId, error: createError } = await db.rpc(
          "create_stock_count", { p_location_id:location.id }
        );
        if (createError) throw createError;
        if (sequence !== loadSequence) return;
        draftId = createdId;
      }

      const { data: savedLines, error: linesError } = await db
        .from("stock_count_lines")
        .select("id,stock_count_id,product_id,counted_quantity,full_packs_counted,loose_quantity_counted,pack_size_used,notes,products(name,sku,unit,brand,pack_size,pack_unit,container_type)")
        .eq("stock_count_id", draftId);
      if (linesError) throw linesError;
      if (sequence !== loadSequence) return;

      lines = (savedLines || []).map(line => ({
        ...line,
        products:line.products || {}
      }));

      renderProducts();
      const created = existing?.created_at ? new Date(existing.created_at) : new Date();
      $("draftStatus").textContent = "Draft saved · Started " +
        created.toLocaleString("en-GB", { dateStyle:"medium", timeStyle:"short" }) +
        ". Your confirmed product counts are saved automatically.";
      if (!lines.length) {
        show("There are no active products assigned to this location.", "info");
      } else {
        show("");
      }
    } catch (error) {
      if (sequence !== loadSequence) return;
      console.error("Stock Check loading failed:", error);
      show(error.message || "Could not load the stock check for this location.", "error");
      $("productList").innerHTML = '<div class="stock-check-empty">Could not load products. Refresh to try again.</div>';
      $("draftStatus").textContent = "Your saved draft has not been changed.";
    }
  }

  async function waitForLocationList(locations) {
    if (locations.getAll().length) return;
    await new Promise(resolve => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.removeEventListener("stocktracker:locationchange", finish);
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(finish, 8000);
      window.addEventListener("stocktracker:locationchange", finish);
    });
  }

  async function initialisePage() {
    if (initialising) return;
    initialising = true;
    try {
      const permissions = window.StockTrackerPermissions;
      const locations = window.StockTrackerLocations;
      if (!db || !permissions || !locations) {
        show("The application is not ready. Refresh this page to try again.", "error");
        return;
      }
      if (!await permissions.load()) throw new Error("Could not load your permissions.");
      suppressLocationEvent = true;
      await locations.load();
      await waitForLocationList(locations);
      suppressLocationEvent = false;

      const allowed = renderLocationOptions();
      const current = locations.getCurrent();

      if (!allowed.length) {
        $("productList").innerHTML = '<div class="stock-check-empty">You do not have access to any locations where you can take a stock count.</div>';
        $("progressText").textContent = "No available locations";
        $("reviewButton").disabled = true;
        $("draftStatus").textContent = "";
        return;
      }

      if (!current || !allowed.some(location => location.id === current.id)) {
        suppressLocationEvent = true;
        locations.setCurrent(allowed[0].id);
        suppressLocationEvent = false;
      }
      await loadLocationDraft();
    } catch (error) {
      suppressLocationEvent = false;
      console.error("Stock Check initialisation failed:", error);
      show(error.message || "Could not initialise the stock check.", "error");
    } finally {
      initialising = false;
    }
  }

  $("searchInput").addEventListener("input", renderProducts);
  $("refreshButton").addEventListener("click", () => loadLocationDraft());
  $("reviewButton").addEventListener("click", reviewCount);
  $("submitCountButton").addEventListener("click", submitCount);
  $("backButton").addEventListener("click", () => $("reviewPanel").classList.add("hidden"));
  $("confirmCountButton").addEventListener("click", confirmCount);
  $("closeModalButton").addEventListener("click", closeCount);
  $("cancelCountButton").addEventListener("click", closeCount);
  $("countModal").querySelector("[data-close-modal]").addEventListener("click", closeCount);
  $("fullPacksInput").addEventListener("input", updateModalTotal);
  $("looseQuantityInput").addEventListener("input", updateModalTotal);
  $("packSizeSelect").addEventListener("change", updateModalTotal);

  window.addEventListener("stocktracker:authenticated", initialisePage);
  window.addEventListener("stocktracker:locationchange", () => {
    if (suppressLocationEvent || !window.StockTrackerAuth?.getCurrentUser()) return;
    closeCount();
    $("searchInput").value = "";
    loadLocationDraft();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("countModal").classList.contains("hidden")) closeCount();
  });
  document.addEventListener("DOMContentLoaded", () => {
    if (window.StockTrackerAuth?.getCurrentUser()) initialisePage();
  });
})();