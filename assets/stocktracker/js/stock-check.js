/* StockTracker multi-location Stock Check with multiple pack configurations. */
(function(){
"use strict";
const $=id=>document.getElementById(id),db=window.stockTrackerDb;
let initialising=false,locations=[],containerTypes=[],sessionId=null,productIds=[],locationQueue=[],currentLocationId=null,currentCountId=null,lines=[],activeLine=null,saving=false,setupTags=[],countTags=[],setupSelected=new Set(),countSelected=new Set();
const esc=s=>String(s??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function message(s,type=""){ $("message").textContent=s||"";$("message").className=type;}
function permitted(){return locations.filter(l=>l&&l.is_active!==false&&window.StockTrackerPermissions?.hasLocationPermission("perform_stock_count",l.id));}
function renderSelect(el,items,selected){el.replaceChildren();items.forEach(x=>{const o=document.createElement("option");o.value=x.id;o.textContent=x.name;el.append(o)});if(selected&&items.some(x=>x.id===selected))el.value=selected;}
function pluralFor(product){const c=containerTypes.find(x=>String(x.singular_name).toLowerCase()===String(product?.container_type||"").toLowerCase());return c?.plural_name||(product?.container_type?product.container_type+"s":"units");}
async function tagsAt(locationId){
 const {data:assigned,error:ae}=await db.from("product_locations").select("product_id").eq("location_id",locationId).eq("is_active",true);
 if(ae)throw ae;const ids=[...new Set((assigned||[]).map(x=>x.product_id))];if(!ids.length)return {tags:[],rows:[]};
 const {data,error}=await db.from("product_tags").select("tag_id,product_id,stock_tags(id,name,active)").eq("active",true).in("product_id",ids);
 if(error)throw error;const map=new Map();(data||[]).forEach(r=>{const t=r.stock_tags;if(t?.id&&t.active!==false)map.set(t.id,{id:t.id,name:t.name});});
 return {tags:[...map.values()].sort((a,b)=>a.name.localeCompare(b.name)),rows:data||[]};
}
function renderTagChecks(container,tags,selected,onChange){
 container.innerHTML=tags.length?tags.map(t=>'<label class="stock-check-tag-option"><input type="checkbox" value="'+esc(t.id)+'" '+(selected.has(t.id)?"checked":"")+'><span>'+esc(t.name)+'</span></label>').join(""):'<p class="stock-check-help">No global tags are assigned to products at this location yet.</p>';
 container.querySelectorAll('input[type="checkbox"]').forEach(i=>i.addEventListener("change",()=>{if(i.checked)selected.add(i.value);else selected.delete(i.value);onChange();}));
}
async function updateSetupSelection(){
 const loc=$("setupLocation").value,selected=[...setupSelected];$("startSessionButton").disabled=true;$("setupProductCount").textContent="Finding products...";
 if(!loc||!selected.length){$("setupProductCount").textContent="Select one or more tags";return;}
 const {data:assigned,error:ae}=await db.from("product_locations").select("product_id").eq("location_id",loc).eq("is_active",true);
 if(ae){message(ae.message,"error");return;}
 const locationProductIds=[...new Set((assigned||[]).map(x=>x.product_id))];
 const {data,error}=await db.from("product_tags").select("product_id,tag_id").eq("active",true).in("tag_id",selected).in("product_id",locationProductIds);
 if(error){message(error.message,"error");$("setupProductCount").textContent="Could not load products";return;}
 productIds=[...new Set((data||[]).map(x=>x.product_id))];
 $("setupProductCount").textContent=productIds.length+" products selected";
 $("setupLocationSummary").textContent=locations.find(l=>l.id===loc)?.name||"";
 $("startSessionButton").disabled=!productIds.length;
 $("setupTagSummary").textContent=selected.length+" tag"+(selected.length===1?"":"s")+" selected";
}
async function loadSetupTags(){
 setupSelected.clear();productIds=[];const loc=$("setupLocation").value;
 $("setupTagOptions").innerHTML='<p class="stock-check-help">Loading tags...</p>';if(!loc)return;
 try{const result=await tagsAt(loc);setupTags=result.tags;renderTagChecks($("setupTagOptions"),setupTags,setupSelected,updateSetupSelection);$("setupTagSummary").textContent="Select tags to include";$("setupProductCount").textContent="Select one or more tags";$("setupLocationSummary").textContent=locations.find(l=>l.id===loc)?.name||"";$("startSessionButton").disabled=true;}
 catch(e){message(e.message||"Could not load tags.","error");}
}
function counted(line){return line.counted_quantity!==null&&line.counted_quantity!==undefined;}
function renderProgress(){
 const total=lines.length,done=lines.filter(counted).length,pct=total?Math.round(done/total*100):0;
 $("progressText").textContent=done+" of "+total+" counted · "+pct+"%";$("progressBar").style.width=pct+"%";$("completeLocationButton").disabled=!total||done!==total||saving;
}
function renderProducts(){
 const q=$("searchInput").value.trim().toLocaleLowerCase(),tagRows=window._stockCheckTagRows||[];
 const filtered=[...lines].sort((a,b)=>(a.products?.name||"").localeCompare(b.products?.name||"","en",{sensitivity:"base",numeric:true})).filter(line=>{
  const p=line.products||{},txt=(String(p.name||"")+" "+String(p.sku||"")+" "+String(p.brand||"")).toLocaleLowerCase();if(q&&!txt.includes(q))return false;
  if(countSelected.size){const ids=tagRows.filter(r=>r.product_id===line.product_id).map(r=>r.tag_id);if(!ids.some(id=>countSelected.has(id)))return false;}return true;
 });
 $("productList").innerHTML=filtered.length?filtered.map(l=>'<button type="button" class="stock-check-product-card" data-line="'+esc(l.id)+'"><span class="stock-check-product-main"><span class="stock-check-product-name">'+esc(l.products?.name||"Unknown product")+'</span><span class="stock-check-product-meta">'+esc([l.products?.brand,l.products?.sku].filter(Boolean).join(" · "))+'</span></span><span class="stock-check-product-status '+(counted(l)?"is-counted":"")+'">'+(counted(l)?"✓ Counted":"Not counted")+'</span></button>').join(""):'<div class="stock-check-empty">No products match these filters.</div>';
 $("productList").querySelectorAll("[data-line]").forEach(b=>b.addEventListener("click",()=>openModal(b.dataset.line)));renderProgress();
}
async function loadCountLocation(locationId){
 const row=locationQueue.find(x=>x.id===locationId);if(!row)throw new Error("This location is not part of the selected stock check.");
 currentLocationId=locationId;currentCountId=await createLocationCount(locationId);
 const {data,error}=await db.from("stock_count_lines").select("id,stock_count_id,product_id,counted_quantity,full_packs_counted,loose_quantity_counted,pack_size_used,notes,products(name,sku,brand,container_type,unit_size,unit_size_unit)").eq("stock_count_id",currentCountId);
 if(error)throw error;lines=(data||[]).map(x=>({...x,products:x.products||{},packSizes:[],packCounts:[]}));
 const ids=lines.map(x=>x.product_id);
 if(ids.length){
  const [packs,counts,tags]=await Promise.all([
   db.from("product_pack_sizes").select("id,product_id,pack_size,label,active").in("product_id",ids),
   db.from("stock_count_line_pack_counts").select("stock_count_line_id,product_pack_size_id,pack_size_snapshot,full_packs_counted").in("stock_count_line_id",lines.map(x=>x.id)),
   db.from("product_tags").select("tag_id,product_id,stock_tags(id,name,active)").eq("active",true).in("product_id",ids)
  ]);
  if(packs.error)throw packs.error;if(counts.error)throw counts.error;if(tags.error)throw tags.error;
  lines.forEach(l=>{l.packCounts=(counts.data||[]).filter(c=>c.stock_count_line_id===l.id);l.packSizes=(packs.data||[]).filter(p=>p.product_id===l.product_id&&(p.active!==false||l.packCounts.some(c=>c.product_pack_size_id===p.id)));});
  window._stockCheckTagRows=tags.data||[];
  const tagMap=new Map();window._stockCheckTagRows.forEach(r=>{if(r.stock_tags?.id&&r.stock_tags.active!==false)tagMap.set(r.stock_tags.id,r.stock_tags);});
  countTags=[...tagMap.values()].sort((a,b)=>a.name.localeCompare(b.name));
 }else{window._stockCheckTagRows=[];countTags=[];}
 countSelected.clear();renderTagChecks($("countTagOptions"),countTags,countSelected,()=>{$("countTagSummary").textContent=countSelected.size?countSelected.size+" tags selected":"All selected products";renderProducts();});
 $("countTagSummary").textContent="All selected products";$("currentLocationName").textContent=row.name;$("currentLocationMeta").textContent=lines.length+" selected products at this location";$("draftStatus").textContent="Counts save as you confirm each product.";$("searchInput").value="";
 $("setupPanel").classList.add("hidden");$("nextLocationPanel").classList.add("hidden");$("finishedPanel").classList.add("hidden");$("countPanel").classList.remove("hidden");renderProducts();message("");
}
async function createLocationCount(locationId){
 const existing=locationQueue.find(x=>x.id===locationId&&x.countId);if(existing)return existing.countId;
 const {data,error}=await db.rpc("create_stock_check_session_location",{p_session_id:sessionId,p_location_id:locationId});if(error)throw error;
 const item=locationQueue.find(x=>x.id===locationId);if(item)item.countId=data;return data;
}
function openModal(id){
 activeLine=lines.find(x=>x.id===id);if(!activeLine)return;const p=activeLine.products||{},plural=pluralFor(p);
 $("modalProductName").textContent=p.name||"Product";$("modalProductMeta").textContent=[p.brand,p.sku].filter(Boolean).join(" · ");
 const saved=new Map(activeLine.packCounts.map(x=>[x.product_pack_size_id,x.full_packs_counted]));
 $("packCountsContainer").innerHTML=activeLine.packSizes.length?activeLine.packSizes.map((pack,i)=>{
  const count=saved.has(pack.id)?saved.get(pack.id):"";
  return '<div class="form-group stock-check-pack-count-row"><label for="packCount'+i+'">Full packs of '+esc(pack.pack_size)+'</label><div class="stock-check-pack-input-wrap"><input id="packCount'+i+'" class="stock-check-pack-input" data-pack-id="'+esc(pack.id)+'" data-pack-size="'+esc(pack.pack_size)+'" type="number" min="0" step="1" inputmode="numeric" value="'+esc(count)+'" placeholder="0"><span>× '+esc(pack.pack_size)+'</span></div></div>';
 }).join(""):'<p class="stock-check-help">No pack configurations are set up for this product. Enter the loose quantity below.</p>';
 $("looseQuantityLabel").textContent="Loose "+plural;$("calculatedTotalLabel").textContent="Total "+plural;
 $("looseQuantityInput").value=activeLine.loose_quantity_counted??(activeLine.counted_quantity??"");
 $("countModal").classList.remove("hidden");$("countModal").setAttribute("aria-hidden","false");$("stockCheckContent").classList.add("is-modal-open");document.body.classList.add("stock-check-modal-open");
 $("countModal").querySelectorAll(".stock-check-pack-input").forEach(i=>i.addEventListener("input",total));$("looseQuantityInput").addEventListener("input",total);
 total();setTimeout(()=>$("looseQuantityInput").focus(),40);
}
function closeModal(){$("countModal").classList.add("hidden");$("countModal").setAttribute("aria-hidden","true");$("stockCheckContent").classList.remove("is-modal-open");document.body.classList.remove("stock-check-modal-open");activeLine=null;}
function calculate(){
 let total=0,valid=true;const inputs=[...$("packCountsContainer").querySelectorAll(".stock-check-pack-input")];
 for(const input of inputs){const raw=input.value.trim(),n=Number(raw),size=Number(input.dataset.packSize);if(raw===""||!Number.isSafeInteger(n)||n<0){valid=false;continue;}total+=n*size;}
 const looseRaw=$("looseQuantityInput").value.trim(),loose=Number(looseRaw);if(looseRaw===""||!Number.isSafeInteger(loose)||loose<0)valid=false;else total+=loose;
 return {total,valid:valid&&Number.isSafeInteger(total)&&total<=2147483647,inputs,loose};
}
function total(){const r=calculate();$("calculatedTotal").textContent=r.valid?r.total.toLocaleString("en-GB"):"—";$("confirmCountButton").disabled=!r.valid||saving;}
async function saveCount(){
 if(saving||!activeLine)return;const r=calculate();if(!r.valid){message("Enter whole numbers of zero or more for every pack size and loose "+pluralFor(activeLine.products)+".","error");return;}
 const packCounts=r.inputs.map(input=>({pack_size_id:input.dataset.packId,full_packs:Number(input.value)}));
 saving=true;$("confirmCountButton").disabled=true;$("confirmCountButton").textContent="Saving...";
 try{
  const {error}=await db.rpc("save_stock_count_line_pack_breakdown",{p_stock_count_id:currentCountId,p_line_id:activeLine.id,p_pack_counts:packCounts,p_loose_quantity:r.loose,p_notes:activeLine.notes||null});if(error)throw error;
  activeLine.packCounts=packCounts.map(x=>({stock_count_line_id:activeLine.id,product_pack_size_id:x.pack_size_id,full_packs_counted:x.full_packs}));
  activeLine.loose_quantity_counted=r.loose;activeLine.counted_quantity=r.total;activeLine.full_packs_counted=packCounts.length===1?packCounts[0].full_packs:null;activeLine.pack_size_used=packCounts.length===1?Number(r.inputs[0].dataset.packSize):null;
  closeModal();renderProducts();message("Count saved.","success");
 }catch(e){message(e.message||"Could not save this count.","error");}
 finally{saving=false;$("confirmCountButton").textContent="Confirm";total();renderProgress();}
}
async function completeLocation(){
 if(saving)return;saving=true;$("completeLocationButton").disabled=true;
 try{const {error}=await db.rpc("complete_stock_check_session_location",{p_session_id:sessionId,p_location_id:currentLocationId});if(error)throw error;const item=locationQueue.find(x=>x.id===currentLocationId);if(item)item.completed=true;$("countPanel").classList.add("hidden");await showNextLocation();}
 catch(e){message(e.message||"Could not complete this location.","error");}finally{saving=false;}
}
async function showNextLocation(){
 const remaining=locationQueue.filter(x=>!x.completed);$("nextLocationPanel").classList.remove("hidden");
 if(remaining.length){$("nextLocationChooser").classList.remove("hidden");$("finalSubmitButton").classList.add("hidden");renderSelect($("nextLocationSelect"),remaining);$("nextLocationText").textContent="This location is complete. Select the next location containing one or more of your selected products.";}
 else{$("nextLocationChooser").classList.add("hidden");$("finalSubmitButton").classList.remove("hidden");$("nextLocationText").textContent="All selected products have been counted at every accessible location where they are assigned. You can now submit the complete stock check.";}
}
async function startNextLocation(){const id=$("nextLocationSelect").value;if(!id)return;try{await loadCountLocation(id)}catch(e){message(e.message||"Could not open this location.","error");}}
async function finalSubmit(){
 if(saving)return;saving=true;$("finalSubmitButton").disabled=true;$("finalSubmitButton").textContent="Submitting...";
 try{const {data,error}=await db.rpc("submit_stock_check_session",{p_session_id:sessionId});if(error)throw error;$("nextLocationPanel").classList.add("hidden");$("finishedPanel").classList.remove("hidden");$("finishedMessage").textContent=data==="pending_approval"?"Your complete stock check has been submitted for approval. Stock will not change until the counts are approved.":"Your complete stock check has been approved and stock has been updated.";window.dispatchEvent(new CustomEvent("stocktracker:stockchanged",{detail:{action:"stock_check_session"}}));}
 catch(e){message(e.message||"Could not submit the stock check. Your saved counts remain available.","error");}
 finally{saving=false;$("finalSubmitButton").disabled=false;$("finalSubmitButton").textContent="Submit stock check for approval";}
}
async function buildQueue(){
 const {data,error}=await db.from("product_locations").select("location_id,product_id").eq("is_active",true).in("product_id",productIds);if(error)throw error;
 const counts=new Map();(data||[]).forEach(r=>counts.set(r.location_id,(counts.get(r.location_id)||0)+1));const allowed=permitted();
 locationQueue=[...counts.entries()].filter(([id])=>allowed.some(l=>l.id===id)).map(([id,n])=>({id,name:allowed.find(l=>l.id===id).name,productCount:n,completed:false,countId:null}));
}
async function startSession(){
 if(!productIds.length)return;$("startSessionButton").disabled=true;message("Preparing your stock check...");
 try{const {data,error}=await db.rpc("create_stock_check_session",{p_product_ids:productIds});if(error)throw error;sessionId=data;await buildQueue();if(!locationQueue.some(x=>x.id===$("setupLocation").value))throw new Error("No selected products are available at a location you can count.");const first=$("setupLocation").value;locationQueue.sort((a,b)=>a.id===first?-1:b.id===first?1:a.name.localeCompare(b.name));await loadCountLocation(first);}
 catch(e){message(e.message||"Could not start this stock check.","error");$("startSessionButton").disabled=false;}
}
async function resumeSession(){
 const user=window.StockTrackerAuth?.getCurrentUser();if(!user)return false;
 const {data:s,error}=await db.from("stock_check_sessions").select("id").eq("created_by",user.id).eq("status","draft").order("created_at",{ascending:false}).limit(1).maybeSingle();if(error)throw error;if(!s)return false;sessionId=s.id;
 const {data:p,error:pe}=await db.from("stock_check_session_products").select("product_id").eq("session_id",sessionId);if(pe)throw pe;productIds=(p||[]).map(x=>x.product_id);await buildQueue();
 const {data:sl,error:se}=await db.from("stock_check_session_locations").select("location_id,stock_count_id,status,created_at").eq("session_id",sessionId).order("created_at");if(se)throw se;
 sl.forEach(x=>{const item=locationQueue.find(l=>l.id===x.location_id);if(item){item.countId=x.stock_count_id;item.completed=x.status==="completed";}});
 const active=sl.find(x=>x.status==="counting");if(active){await loadCountLocation(active.location_id);return true;}if(sl.length){$("setupPanel").classList.add("hidden");await showNextLocation();return true;}return false;
}
async function init(){
 if(!db||!window.StockTrackerAuth?.getCurrentUser())return;await window.StockTrackerPermissions?.load();await window.StockTrackerLocations?.load();
 locations=window.StockTrackerLocations?.getAll()||[];
 const {data:ct,error}=await db.from("container_types").select("singular_name,plural_name,active").eq("active",true);if(error)throw error;containerTypes=ct||[];
 const list=permitted();renderSelect($("setupLocation"),list,window.StockTrackerLocations?.getCurrent()?.id);if(!list.length){message("You do not have permission to count stock at any location.","error");return;}
 $("setupLocation").addEventListener("change",loadSetupTags);$("startSessionButton").addEventListener("click",startSession);$("searchInput").addEventListener("input",renderProducts);
 $("completeLocationButton").addEventListener("click",completeLocation);$("nextLocationButton").addEventListener("click",startNextLocation);$("finalSubmitButton").addEventListener("click",finalSubmit);
 $("looseQuantityInput").addEventListener("input",total);$("confirmCountButton").addEventListener("click",saveCount);
 ["closeModalButton","cancelCountButton"].forEach(id=>$(id).addEventListener("click",closeModal));$("countModal").querySelector("[data-close-modal]").addEventListener("click",closeModal);
 const resumed=await resumeSession();if(!resumed)await loadSetupTags();
}
function begin(){if(initialising)return;initialising=true;init().catch(e=>{console.error("Stock Check initialisation failed",e);message(e.message||"Could not initialise stock check.","error")});}
window.addEventListener("stocktracker:authenticated",begin,{once:true});if(window.StockTrackerAuth?.getCurrentUser())begin();
})();