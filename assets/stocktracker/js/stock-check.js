/* StockTracker multi-location stock-check workflow. */
(function(){
"use strict";
const $=id=>document.getElementById(id),db=window.stockTrackerDb;
let initialising=false,locations=[],sessionId=null,productIds=[],locationQueue=[],currentLocationId=null,currentCountId=null,lines=[],activeLine=null,saving=false,setupTags=[],countTags=[],setupSelected=new Set(),countSelected=new Set();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function message(s,type=""){ $("message").textContent=s||"";$("message").className=type;}
function permitted(){return locations.filter(l=>l&&l.is_active!==false&&window.StockTrackerPermissions?.hasLocationPermission("perform_stock_count",l.id));}
function renderSelect(el,items,selected){el.replaceChildren();items.forEach(x=>{const o=document.createElement("option");o.value=x.id;o.textContent=x.name;el.append(o)});if(selected&&items.some(x=>x.id===selected))el.value=selected;}
async function tagsAt(locationId,ids){
 let q=db.from("product_location_tags").select("tag_id,product_id,stock_tags(id,name)").eq("location_id",locationId);
 if(ids?.length)q=q.in("product_id",ids);
 const {data,error}=await q;if(error)throw error;
 const map=new Map();
 (data||[]).forEach(r=>{const t=r.stock_tags;if(t?.id)map.set(t.id,{id:t.id,name:t.name});});
 return {tags:[...map.values()].sort((a,b)=>a.name.localeCompare(b.name)),rows:data||[]};
}
function renderTagChecks(container,tags,selected,onChange){
 container.innerHTML=tags.length?tags.map(t=>'<label class="stock-check-tag-option"><input type="checkbox" value="'+esc(t.id)+'" '+(selected.has(t.id)?"checked":"")+'><span>'+esc(t.name)+'</span></label>').join(""):'<p class="stock-check-help">No tags have been assigned to products at this location yet.</p>';
 container.querySelectorAll('input[type="checkbox"]').forEach(i=>i.addEventListener("change",()=>{if(i.checked)selected.add(i.value);else selected.delete(i.value);onChange();}));
}
async function updateSetupSelection(){
 const loc=$("setupLocation").value,selected=[...setupSelected];
 $("startSessionButton").disabled=true;$("setupProductCount").textContent="Finding products...";
 if(!loc||!selected.length){$("setupProductCount").textContent="Select one or more tags";return;}
 const {data,error}=await db.from("product_location_tags").select("product_id").eq("location_id",loc).in("tag_id",selected);
 if(error){message(error.message,"error");$("setupProductCount").textContent="Could not load products";return;}
 productIds=[...new Set((data||[]).map(x=>x.product_id))];
 $("setupProductCount").textContent=productIds.length+" products selected";
 $("setupLocationSummary").textContent=locations.find(l=>l.id===loc)?.name||"";
 $("startSessionButton").disabled=!productIds.length;
 $("setupTagSummary").textContent=selected.length+" tag"+(selected.length===1?"":"s")+" selected";
}
async function loadSetupTags(){
 setupSelected.clear();productIds=[];
 const loc=$("setupLocation").value;
 $("setupTagOptions").innerHTML='<p class="stock-check-help">Loading tags...</p>';
 if(!loc)return;
 try{
  const result=await tagsAt(loc);
  setupTags=result.tags;
  renderTagChecks($("setupTagOptions"),setupTags,setupSelected,updateSetupSelection);
  $("setupTagSummary").textContent="Select tags to include";
  $("setupProductCount").textContent="Select one or more tags";
  $("setupLocationSummary").textContent=locations.find(l=>l.id===loc)?.name||"";
  $("startSessionButton").disabled=true;
 }catch(e){message(e.message||"Could not load tags.","error")}
}
function packSize(p){const n=Number(p?.pack_size);return Number.isSafeInteger(n)&&n>0?n:null;}
function counted(line){return line.counted_quantity!==null&&line.counted_quantity!==undefined;}
function renderProgress(){
 const total=lines.length,done=lines.filter(counted).length,pct=total?Math.round(done/total*100):0;
 $("progressText").textContent=done+" of "+total+" counted · "+pct+"%";
 $("progressBar").style.width=pct+"%";
 $("completeLocationButton").disabled=!total||done!==total||saving;
}
function renderProducts(){
 const q=$("searchInput").value.trim().toLocaleLowerCase(),tagRows=window._stockCheckTagRows||[];
 const filtered=[...lines].sort((a,b)=>(a.products?.name||"").localeCompare(b.products?.name||"","en",{sensitivity:"base",numeric:true})).filter(line=>{
  const p=line.products||{},txt=(String(p.name||"")+" "+String(p.sku||"")+" "+String(p.brand||"")).toLocaleLowerCase();
  if(q&&!txt.includes(q))return false;
  if(countSelected.size){const ids=tagRows.filter(r=>r.product_id===line.product_id).map(r=>r.tag_id);if(!ids.some(id=>countSelected.has(id)))return false;}
  return true;
 });
 $("productList").innerHTML=filtered.length?filtered.map(l=>'<button type="button" class="stock-check-product-card" data-line="'+esc(l.id)+'"><span class="stock-check-product-main"><span class="stock-check-product-name">'+esc(l.products?.name||"Unknown product")+'</span><span class="stock-check-product-meta">'+esc([l.products?.brand,l.products?.sku].filter(Boolean).join(" · "))+'</span></span><span class="stock-check-product-status '+(counted(l)?"is-counted":"")+'">'+(counted(l)?"✓ Counted":"Not counted")+'</span></button>').join(""):'<div class="stock-check-empty">No products match these filters.</div>';
 $("productList").querySelectorAll("[data-line]").forEach(b=>b.addEventListener("click",()=>openModal(b.dataset.line)));
 renderProgress();
}
async function loadCountLocation(locationId){
 const row=locationQueue.find(x=>x.id===locationId);if(!row)throw new Error("This location is not part of the selected stock check.");
 currentLocationId=locationId;
 currentCountId=await createLocationCount(locationId);
 const {data,error}=await db.from("stock_count_lines").select("id,stock_count_id,product_id,counted_quantity,full_packs_counted,loose_quantity_counted,pack_size_used,notes,products(name,sku,brand,pack_size,pack_unit,container_type)").eq("stock_count_id",currentCountId);
 if(error)throw error;
 lines=(data||[]).map(x=>({...x,products:x.products||{}}));
 const {data:tagData,error:tagError}=await db.from("product_location_tags").select("tag_id,product_id,stock_tags(id,name)").eq("location_id",locationId).in("product_id",productIds);
 if(tagError)throw tagError;
 window._stockCheckTagRows=tagData||[];
 const tagMap=new Map();window._stockCheckTagRows.forEach(r=>{if(r.stock_tags?.id)tagMap.set(r.stock_tags.id,r.stock_tags)});
 countTags=[...tagMap.values()].sort((a,b)=>a.name.localeCompare(b.name));countSelected.clear();
 renderTagChecks($("countTagOptions"),countTags,countSelected,()=>{$("countTagSummary").textContent=countSelected.size?countSelected.size+" tags selected":"All selected products";renderProducts()});
 $("countTagSummary").textContent="All selected products";
 $("currentLocationName").textContent=row.name;
 $("currentLocationMeta").textContent=lines.length+" selected products at this location";
 $("draftStatus").textContent="Counts save as you confirm each product.";
 $("searchInput").value="";
 $("setupPanel").classList.add("hidden");$("nextLocationPanel").classList.add("hidden");$("finishedPanel").classList.add("hidden");$("countPanel").classList.remove("hidden");
 renderProducts();message("");
}
async function createLocationCount(locationId){
 const existing=locationQueue.find(x=>x.id===locationId&&x.countId);if(existing)return existing.countId;
 const {data,error}=await db.rpc("create_stock_check_session_location",{p_session_id:sessionId,p_location_id:locationId});
 if(error)throw error;
 const item=locationQueue.find(x=>x.id===locationId);if(item)item.countId=data;
 return data;
}
function openModal(id){
 activeLine=lines.find(x=>x.id===id);if(!activeLine)return;
 const p=activeLine.products||{},size=packSize(p),oldSize=Number(activeLine.pack_size_used)||size;
 $("modalProductName").textContent=p.name||"Product";$("modalProductMeta").textContent=[p.brand,p.sku].filter(Boolean).join(" · ");
 const select=$("packSizeSelect");select.replaceChildren();
 const option=document.createElement("option");option.value=size?String(size):"";option.textContent=size?size+" "+(p.pack_unit||"bottles")+" per pack":"No saved pack size";select.append(option);select.disabled=!size;
 $("packSizeHelp").textContent=size?"Uses the pack size saved against this product.":"No saved pack size. Enter loose bottles only.";
 $("fullPacksInput").disabled=!size;
 $("fullPacksInput").value=size?(activeLine.full_packs_counted??""):"0";
 $("looseQuantityInput").value=activeLine.loose_quantity_counted??(activeLine.counted_quantity??"");
 $("countModal").classList.remove("hidden");$("countModal").setAttribute("aria-hidden","false");$("stockCheckContent").classList.add("is-modal-open");document.body.classList.add("stock-check-modal-open");
 total();setTimeout(()=>$("looseQuantityInput").focus(),40);
}
function closeModal(){$("countModal").classList.add("hidden");$("countModal").setAttribute("aria-hidden","true");$("stockCheckContent").classList.remove("is-modal-open");document.body.classList.remove("stock-check-modal-open");activeLine=null;}
function total(){
 const f=$("fullPacksInput").value.trim(),l=$("looseQuantityInput").value.trim(),size=$("packSizeSelect").value?Number($("packSizeSelect").value):0;
 const full=f===""?NaN:Number(f),loose=l===""?NaN:Number(l),ok=Number.isSafeInteger(full)&&full>=0&&Number.isSafeInteger(loose)&&loose>=0;
 const n=ok?full*size+loose:null;$("calculatedTotal").textContent=n===null?"—":n.toLocaleString("en-GB");
 $("confirmCountButton").disabled=!ok||!Number.isSafeInteger(n)||n>2147483647||saving;
}
async function saveCount(){
 if(saving||!activeLine)return;
 const full=Number($("fullPacksInput").value),loose=Number($("looseQuantityInput").value),size=$("packSizeSelect").value?Number($("packSizeSelect").value):null;
 if(!Number.isSafeInteger(full)||full<0||!Number.isSafeInteger(loose)||loose<0||(!size&&full!==0)){message("Enter whole numbers of zero or more.","error");return;}
 saving=true;$("confirmCountButton").disabled=true;$("confirmCountButton").textContent="Saving...";
 try{
  const {error}=await db.rpc("save_stock_count_line_breakdown",{p_stock_count_id:currentCountId,p_line_id:activeLine.id,p_full_packs:full,p_loose_quantity:loose,p_pack_size:size,p_notes:activeLine.notes||null});
  if(error)throw error;
  activeLine.full_packs_counted=full;activeLine.loose_quantity_counted=loose;activeLine.pack_size_used=size;activeLine.counted_quantity=full*(size||0)+loose;
  closeModal();renderProducts();message("Count saved.","success");
 }catch(e){message(e.message||"Could not save this count.","error");}
 finally{
  saving=false;
  $("confirmCountButton").textContent="Confirm";
  total();
  // Re-evaluate location completion after the save lock is released.
  renderProgress();
 }
}
async function completeLocation(){
 if(saving)return;saving=true;$("completeLocationButton").disabled=true;
 try{
  const {error}=await db.rpc("complete_stock_check_session_location",{p_session_id:sessionId,p_location_id:currentLocationId});if(error)throw error;
  const item=locationQueue.find(x=>x.id===currentLocationId);if(item)item.completed=true;
  $("countPanel").classList.add("hidden");await showNextLocation();
 }catch(e){message(e.message||"Could not complete this location.","error");}
 finally{saving=false;}
}
async function showNextLocation(){
 const remaining=locationQueue.filter(x=>!x.completed);
 $("nextLocationPanel").classList.remove("hidden");
 if(remaining.length){
  $("nextLocationChooser").classList.remove("hidden");$("finalSubmitButton").classList.add("hidden");
  renderSelect($("nextLocationSelect"),remaining);
  $("nextLocationText").textContent="This location is complete. Select the next location containing one or more of your selected products.";
 }else{
  $("nextLocationChooser").classList.add("hidden");$("finalSubmitButton").classList.remove("hidden");
  $("nextLocationText").textContent="All selected products have been counted at every accessible location where they are assigned. You can now submit the complete stock check.";
 }
}
async function startNextLocation(){
 const id=$("nextLocationSelect").value;if(!id)return;
 try{await loadCountLocation(id)}catch(e){message(e.message||"Could not open this location.","error")}
}
async function finalSubmit(){
 if(saving)return;saving=true;$("finalSubmitButton").disabled=true;$("finalSubmitButton").textContent="Submitting...";
 try{
  const {data,error}=await db.rpc("submit_stock_check_session",{p_session_id:sessionId});if(error)throw error;
  $("nextLocationPanel").classList.add("hidden");$("finishedPanel").classList.remove("hidden");
  $("finishedMessage").textContent=data==="pending_approval"?"Your complete stock check has been submitted for approval. Stock will not change until the counts are approved.":"Your complete stock check has been approved and stock has been updated.";
  window.dispatchEvent(new CustomEvent("stocktracker:stockchanged",{detail:{action:"stock_check_session"}}));
 }catch(e){message(e.message||"Could not submit the stock check. Your saved counts remain available.","error");}
 finally{saving=false;$("finalSubmitButton").disabled=false;$("finalSubmitButton").textContent="Submit stock check for approval";}
}
async function buildQueue(){
 const {data,error}=await db.from("product_locations").select("location_id,product_id").eq("is_active",true).in("product_id",productIds);
 if(error)throw error;
 const counts=new Map();(data||[]).forEach(r=>counts.set(r.location_id,(counts.get(r.location_id)||0)+1));
 const allowed=permitted();
 locationQueue=[...counts.entries()].filter(([id])=>allowed.some(l=>l.id===id)).map(([id,n])=>({id,name:allowed.find(l=>l.id===id).name,productCount:n,completed:false,countId:null}));
}
async function startSession(){
 if(!productIds.length)return;
 $("startSessionButton").disabled=true;message("Preparing your stock check...");
 try{
  const {data,error}=await db.rpc("create_stock_check_session",{p_product_ids:productIds});if(error)throw error;sessionId=data;
  await buildQueue();
  if(!locationQueue.some(x=>x.id===$("setupLocation").value))throw new Error("No selected products are available at a location you can count.");
  const first=$("setupLocation").value;locationQueue.sort((a,b)=>a.id===first?-1:b.id===first?1:a.name.localeCompare(b.name));
  await loadCountLocation(first);
 }catch(e){message(e.message||"Could not start this stock check.","error");$("startSessionButton").disabled=false;}
}
async function resumeSession(){
 const user=window.StockTrackerAuth?.getCurrentUser();if(!user)return false;
 const {data:s,error}=await db.from("stock_check_sessions").select("id").eq("created_by",user.id).eq("status","draft").order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(error)throw error;if(!s)return false;sessionId=s.id;
 const {data:p,error:pe}=await db.from("stock_check_session_products").select("product_id").eq("session_id",sessionId);if(pe)throw pe;productIds=(p||[]).map(x=>x.product_id);
 await buildQueue();
 const {data:sl,error:se}=await db.from("stock_check_session_locations").select("location_id,stock_count_id,status,created_at").eq("session_id",sessionId).order("created_at");if(se)throw se;
 sl.forEach(x=>{const item=locationQueue.find(l=>l.id===x.location_id);if(item){item.countId=x.stock_count_id;item.completed=x.status==="completed";}});
 const active=sl.find(x=>x.status==="counting");
 if(active){await loadCountLocation(active.location_id);return true;}
 if(sl.length){$("setupPanel").classList.add("hidden");await showNextLocation();return true;}
 return false;
}
async function init(){
 if(!db||!window.StockTrackerAuth?.getCurrentUser())return;
 await window.StockTrackerPermissions?.load();
 await window.StockTrackerLocations?.load();
 locations=window.StockTrackerLocations?.getAll()||[];
 const list=permitted();renderSelect($("setupLocation"),list,window.StockTrackerLocations?.getCurrent()?.id);
 if(!list.length){message("You do not have permission to count stock at any location.","error");return;}
 $("setupLocation").addEventListener("change",loadSetupTags);
 $("startSessionButton").addEventListener("click",startSession);
 $("searchInput").addEventListener("input",renderProducts);
 $("completeLocationButton").addEventListener("click",completeLocation);
 $("nextLocationButton").addEventListener("click",startNextLocation);
 $("finalSubmitButton").addEventListener("click",finalSubmit);
 ["fullPacksInput","looseQuantityInput","packSizeSelect"].forEach(id=>$(id).addEventListener("input",total));
 $("confirmCountButton").addEventListener("click",saveCount);
 ["closeModalButton","cancelCountButton"].forEach(id=>$(id).addEventListener("click",closeModal));
 $("countModal").querySelector("[data-close-modal]").addEventListener("click",closeModal);
 $("countModal").addEventListener("click",e=>{if(e.target===$("countModal"))closeModal()});
 const resumed=await resumeSession();if(!resumed){await loadSetupTags();}
}
function begin(){if(initialising)return;initialising=true;init().catch(e=>{console.error("Stock Check initialisation failed",e);message(e.message||"Could not initialise stock check.","error")})}
window.addEventListener("stocktracker:authenticated",begin,{once:true});
if(window.StockTrackerAuth?.getCurrentUser())begin();
})();
