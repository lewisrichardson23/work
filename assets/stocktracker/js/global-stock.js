/* StockTracker — Global Stock catalogue and product details. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const state={products:[],categories:[],brands:[],containerTypes:[],tags:[],productTags:[],packSizes:[],locations:[],stock:[],current:null,editing:false,busy:false,selectedTags:new Set(),draftPacks:[],pendingTagId:null};
const db=()=>window.stockTrackerDb;
const perms=()=>window.StockTrackerPermissions;
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const normal=v=>String(v??"").trim().toLocaleLowerCase();
function can(k){return Boolean(perms()?.hasGlobalPermission(k));}
function say(t,kind){const e=$("globalStockMessage");e.textContent=t||"";e.className="global-stock-message "+(kind||"");e.hidden=!t;}
function detailSay(t,kind){const e=$("globalProductMessage");e.textContent=t||"";e.className="global-product-inline-message "+(kind||"");e.hidden=!t;}
function locationsFor(p){return state.locations.map(l=>({id:l.id,name:l.name,quantity:stockFor(p.id,l.id)}));}
function stockFor(pid,lid){const r=state.stock.find(x=>x.product_id===pid&&x.location_id===lid);return r?Number(r.quantity||0):0;}
function totalFor(p){return state.stock.filter(x=>x.product_id===p.id).reduce((n,x)=>n+Number(x.quantity||0),0);}
function productTags(p){return state.productTags.filter(x=>x.product_id===p.id&&x.active).map(x=>state.tags.find(t=>t.id===x.tag_id)).filter(Boolean);}
function packsFor(p){return state.packSizes.filter(x=>x.product_id===p.id).sort((a,b)=>Number(a.pack_size)-Number(b.pack_size));}
function pluralFor(p){const c=state.containerTypes.find(x=>normal(x.singular_name)===normal(p.container_type));return c?.plural_name||(p.container_type?String(p.container_type)+"s":"units");}
function visibleProducts(){
 const q=normal($("globalProductSearch").value),cat=$("globalCategoryFilter").value,status=$("globalStatusFilter").value;
 return state.products.filter(p=>{
  const text=[p.name,p.display_name,p.brand,p.sku,p.description].some(v=>normal(v).includes(q));
  return (!q||text)&&(!cat||p.category_id===cat)&&(status==="all"||(status==="discontinued"?!p.active:p.active));
 }).sort((a,b)=>String(a.display_name||a.name).localeCompare(String(b.display_name||b.name),"en",{sensitivity:"base",numeric:true}));
}
function renderList(){
 const list=$("globalStockList"),products=visibleProducts();
 $("globalTableCount").textContent=products.length+(products.length===1?" product":" products");
 if(!products.length){list.innerHTML='<div class="global-stock-empty">No matching products found.</div>';return;}
 list.innerHTML=products.map(p=>{
  const total=totalFor(p);
  return '<button type="button" class="global-stock-product" data-product="'+esc(p.id)+'"><span class="global-stock-product-info"><strong>'+esc(p.display_name||p.name)+'</strong><small aria-hidden="true">&nbsp;</small></span><span class="global-stock-product-quantity">'+total.toLocaleString("en-GB")+'</span></button>';
 }).join("");
 list.querySelectorAll("[data-product]").forEach(b=>b.addEventListener("click",()=>openProduct(b.dataset.product,false)));
}
function fillFilters(){
 $("globalCategoryFilter").innerHTML='<option value="">All categories</option>'+state.categories.filter(c=>c.active!==false).sort((a,b)=>a.name.localeCompare(b.name)).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("");
}
async function loadData(){
 if(!db()||!perms())throw new Error("The database connection is not ready.");
 if(!perms().hasLoaded()){const ok=await perms().load();if(!ok)throw new Error("Your permissions could not be loaded.");}
 const all=await window.StockTrackerLocations.load();
 state.locations=(all||[]).filter(l=>perms().canAccessLocation(l.id));
 if(!state.locations.length)throw new Error("You do not currently have permission to view stock at any active location.");
 const ids=state.locations.map(l=>l.id);
 const results=await Promise.all([
  db().from("products").select("id,name,display_name,sku,category_id,minimum_stock,active,created_at,updated_at,group_type,group_value,brand,description,container_type,unit_size,unit_size_unit,created_by,updated_by").order("name"),
  db().from("categories").select("id,name,description,active").order("name"),
  db().from("brands").select("id,name,active").order("name"),
  db().from("container_types").select("id,singular_name,plural_name,active").order("singular_name"),
  db().from("stock_tags").select("id,name,active,description").order("name"),
  db().from("product_tags").select("id,product_id,tag_id,active,created_at,removed_at"),
  db().from("product_pack_sizes").select("id,product_id,pack_size,label,active,created_at,deactivated_at"),
  db().from("stock_levels").select("id,product_id,location_id,quantity,updated_at").in("location_id",ids)
 ]);
 const names=["products","categories","brands","container types","global tags","product tags","pack configurations","stock levels"];
 results.forEach((r,i)=>{if(r.error)throw new Error("Could not load "+names[i]+": "+r.error.message);});
 [state.products,state.categories,state.brands,state.containerTypes,state.tags,state.productTags,state.packSizes,state.stock]=results.map(r=>r.data||[]);
 fillFilters();renderList();
 $("showAddProduct").hidden=!can("create_products");
}
function field(id){return $(id).value.trim();}
function setDisabled(disabled){
 $("globalProductForm").querySelectorAll("input,textarea,select").forEach(el=>{if(el.id!=="detailId")el.disabled=disabled;});
 ["containerTypeSearch","brandSearch","categorySearch","tagSearch"].forEach(id=>$(id).disabled=disabled);
 $("addPackConfiguration").hidden=disabled;
 $("globalProductEditActions").hidden=disabled;
}
function pickerData(kind){
 if(kind==="brand")return state.brands.map(x=>({id:x.id,name:x.name,active:x.active}));
 if(kind==="category")return state.categories.map(x=>({id:x.id,name:x.name,active:x.active}));
 return state.containerTypes.map(x=>({id:x.id,name:x.singular_name,plural_name:x.plural_name,active:x.active}));
}
function setPicker(kind,item){
 const map={brand:["brandSearch","detailBrand","brandResults"],category:["categorySearch","detailCategory","categoryResults"],container_type:["containerTypeSearch","detailContainerType","containerTypeResults"]};
 const [search,hidden,results]=map[kind];$(hidden).value=kind==="category"?(item?.id||""):(item?.name||"");$(search).value=item?.name||"";$(results).innerHTML="";
}
function onPickerInput(kind){
 const map={brand:["brandSearch","detailBrand"],category:["categorySearch","detailCategory"],container_type:["containerTypeSearch","detailContainerType"]};
 const [search,hidden]=map[kind],all=pickerData(kind);
 const current=kind==="category"?all.find(x=>x.id===$(hidden).value):all.find(x=>normal(x.name)===normal($(hidden).value));
 if(normal($(search).value)!==normal(current?.name))$(hidden).value="";
 renderPicker(kind);
}
function renderPicker(kind){
 const map={brand:["brandSearch","brandResults","detailBrand"],category:["categorySearch","categoryResults","detailCategory"],container_type:["containerTypeSearch","containerTypeResults","detailContainerType"]};
 const [inputId,resultId,hiddenId]=map[kind],input=$(inputId),box=$(resultId),q=normal(input.value),all=pickerData(kind),matches=all.filter(x=>normal(x.name).includes(q));
 const selected=kind==="category"?all.find(x=>x.id===$(hiddenId).value):all.find(x=>normal(x.name)===normal($(hiddenId).value));
 box.innerHTML="";
 if(!q&&selected){box.innerHTML='<div class="global-picker-current">Selected: '+esc(selected.name)+'</div>';return;}
 if(matches.length){
  box.innerHTML=matches.map(x=>x.active===false?'<div class="global-picker-option is-inactive">'+esc(x.name)+' <small>Inactive</small></div>':'<button type="button" class="global-picker-option" data-option="'+esc(x.id)+'">'+esc(x.name)+'</button>').join("");
  box.querySelectorAll("[data-option]").forEach(b=>b.addEventListener("click",()=>setPicker(kind,all.find(x=>x.id===b.dataset.option))));
 }else if(q){
  box.innerHTML='<div class="global-picker-no-results">No matching '+(kind==="container_type"?"container types":kind==="brand"?"brands":"categories")+'.</div><button type="button" class="global-picker-create" data-create-option>Create “'+esc(input.value.trim())+'”</button>';
  box.querySelector("[data-create-option]").addEventListener("click",()=>createOption(kind,input.value.trim()));
 }else box.innerHTML='<div class="global-picker-no-results">Search to find an existing option.</div>';
}
async function createOption(kind,name){
 let plural=null;if(kind==="container_type"){plural=window.prompt("Enter the plural form for "+name+". For example, Bottle → Bottles or Glass → Glasses.");if(!plural||!plural.trim())return;}
 try{
  const {data,error}=await db().rpc("create_global_catalogue_option",{p_kind:kind,p_name:name,p_plural_name:plural});
  if(error)throw error;
  await loadData();const all=pickerData(kind),item=all.find(x=>x.id===data.id);if(item)setPicker(kind,item);
  detailSay("New "+(kind==="container_type"?"container type":kind)+" added to the global catalogue.","success");
 }catch(e){detailSay(e.message||"Could not add this option.","error");}
}
function renderTagPicker(){
 const q=normal($("tagSearch").value),box=$("tagResults"),matches=q?state.tags.filter(t=>normal(t.name).includes(q)):[];
 box.innerHTML="";
 if(q&&matches.length){
  box.innerHTML=matches.map(t=>t.active===false?'<div class="global-tag-result is-inactive"><span>'+esc(t.name)+'</span><small>Inactive</small></div>':'<label class="global-tag-result"><input type="checkbox" value="'+esc(t.id)+'" '+(state.selectedTags.has(t.id)?"checked":"")+'><span>'+esc(t.name)+'</span></label>').join("");
  box.querySelectorAll("input").forEach(i=>i.addEventListener("change",()=>{if(i.checked)state.selectedTags.add(i.value);else state.selectedTags.delete(i.value);renderSelectedTags();}));
 }else if(q){
  box.innerHTML='<div class="global-picker-no-results">No matching global tags.</div><button type="button" class="global-picker-create" data-create-tag>Create “'+esc($("tagSearch").value.trim())+'”</button>';
  box.querySelector("[data-create-tag]").addEventListener("click",createTag);
 }else box.innerHTML='<div class="global-picker-no-results">Search for an existing global tag.</div>';
 renderSelectedTags();
}
function renderSelectedTags(){
 const selected=[...state.selectedTags].map(id=>state.tags.find(t=>t.id===id)).filter(Boolean);
 $("selectedTags").innerHTML=selected.length?selected.map(t=>'<span class="global-selected-tag '+(t.active===false?"inactive":"")+'">'+esc(t.name)+(t.active===false?" (inactive)":"")+'</span>').join(""):'<span class="global-picker-no-results">No tags assigned.</span>';
}
async function createTag(){
 const name=$("tagSearch").value.trim();if(!name)return;
 try{
  const {data,error}=await db().rpc("create_global_catalogue_option",{p_kind:"tag",p_name:name,p_plural_name:null});if(error)throw error;
  await loadData();state.selectedTags.add(data.id);$("tagSearch").value="";renderTagPicker();detailSay("Global tag created and selected.","success");
 }catch(e){detailSay(e.message||"Could not create tag.","error");}
}
function renderPacks(){
 const list=$("packConfigurationList"),active=state.draftPacks.filter(p=>p.active);
 if(!state.draftPacks.length)list.innerHTML='<div class="global-picker-no-results">No pack configurations have been added.</div>';
 else list.innerHTML=state.draftPacks.map((p,i)=>{
  return '<div class="global-pack-row '+(p.active?"":"is-inactive")+'"><label class="global-pack-active"><input type="checkbox" data-pack-active="'+i+'" '+(p.active?"checked":"")+'><span>Pack of <strong>'+esc(p.pack_size)+'</strong></span></label><span class="global-pack-status">'+(p.active?"Active":"Inactive")+'</span></div>';
 }).join("");
 list.querySelectorAll("[data-pack-active]").forEach(c=>c.addEventListener("change",()=>{state.draftPacks[Number(c.dataset.packActive)].active=c.checked;renderPacks();}));
 $("packEditHint").textContent=active.length?active.length+" active configuration"+(active.length===1?"":"s"):"No active pack sizes";
}
function addPackSize(){
 const n=Number($("newPackSize").value);if(!Number.isSafeInteger(n)||n<=0){detailSay("Enter a positive whole-number pack size.","error");return;}
 if(state.draftPacks.some(p=>Number(p.pack_size)===n)){detailSay("That pack size already exists for this product. Select its existing configuration instead.","error");return;}
 state.draftPacks.push({id:null,pack_size:n,label:"Pack of "+n,active:true});$("newPackSize").value="";renderPacks();detailSay("Pack of "+n+" added. Save the product to keep it.","success");
}
function setForm(product,isNew){
 state.current=product||null;state.editing=Boolean(isNew);
 const p=product||{},packs=product?packsFor(product):[];
 state.draftPacks=packs.map(x=>({...x}));
 state.selectedTags=new Set(product?state.productTags.filter(x=>x.product_id===product.id&&x.active).map(x=>x.tag_id):[]);
 $("detailId").value=p.id||"Created when saved";
 $("detailSku").value=p.sku||"";
 $("detailDisplayName").value=p.display_name||p.name||"";
 $("detailName").value=p.name||"";
 $("detailDescription").value=p.description||"";
 $("detailMinimumStock").value=p.minimum_stock??0;
 $("detailUnitSize").value=p.unit_size??"";
 $("detailUnitSizeUnit").value=p.unit_size_unit||"";
 setPicker("container_type",p.container_type?{name:p.container_type}:null);
 setPicker("brand",p.brand?{name:p.brand}:null);
 const cat=state.categories.find(x=>x.id===p.category_id);setPicker("category",cat?{id:cat.id,name:cat.name}:null);
 $("tagSearch").value="";
 renderTagPicker();renderPacks();
 $("detailTitle").textContent=isNew?"Add product":(p.display_name||p.name||"Product details");
 $("detailSubtitle").textContent=isNew?"Create a new product in the global catalogue.":(p.active?"Active product":"Discontinued product");
 const updateTimes=[p.updated_at,...state.stock.filter(x=>x.product_id===p.id).map(x=>x.updated_at)].filter(Boolean).sort();
 $("detailLastUpdated").textContent=updateTimes.length?new Date(updateTimes[updateTimes.length-1]).toLocaleString("en-GB",{dateStyle:"short",timeStyle:"short"}):"Not yet saved";
 const total=product?totalFor(product):0,pl=product?pluralFor(product):"units",active=packs.filter(x=>x.active).sort((a,b)=>a.pack_size-b.pack_size),base=active[0]?.pack_size||0;
 $("detailGlobalTotal").textContent=isNew?"—":total.toLocaleString("en-GB");
 $("detailGlobalUnit").textContent=isNew?"":pl;
 $("detailGlobalPacks").textContent=base?(isNew?"—":Math.floor(total/base).toLocaleString("en-GB")):"—";
 $("detailGlobalLoose").textContent=base?(isNew?"—":(total%base).toLocaleString("en-GB")):(isNew?"—":total.toLocaleString("en-GB"));
 $("detailFullPackLabel").textContent=base?"Equivalent full packs of "+base:"Equivalent full packs";
 $("detailLooseLabel").textContent=base?"Remaining loose "+pl:"Loose "+pl;
 $("globalLocationBreakdown").innerHTML=product?locationsFor(product).map(l=>'<div class="global-location-row"><span>'+esc(l.name)+'</span><strong>'+l.quantity.toLocaleString("en-GB")+' '+esc(pl)+'</strong></div>').join(""):'<div class="global-picker-no-results">Save the product to see its stock by location.</div>';
 $("saveGlobalProduct").textContent=isNew?"Add product":"Save changes";
 $("globalProductEditActions").hidden=!isNew;
 $("globalProductViewActions").hidden=isNew||!p.active||!can("deactivate_products");
 $("discontinueProductButton").hidden=isNew||!p.active||!can("deactivate_products");
 $("manageGlobalTagsButton").hidden=isNew||!(can("edit_products")||can("deactivate_products"));
 $("editProductButton").hidden=isNew||!p.active||!can("edit_products");
 $("closeProductModal").hidden=false;
 $("cancelProductEdit").textContent=isNew?"Cancel":"Cancel editing";
 setDisabled(!isNew);
 $("globalProductModal").classList.add("is-open");$("globalProductModal").setAttribute("aria-hidden","false");document.body.classList.add("global-product-modal-open");
}
function openProduct(id,isNew){const p=state.products.find(x=>x.id===id);if(!p&&!isNew)return;setForm(p,isNew);}
function enterEdit(){if(!state.current||!can("edit_products"))return;state.editing=true;setDisabled(false);$("globalProductViewActions").hidden=true;$("globalProductEditActions").hidden=false;$("editProductButton").hidden=true;$("detailSubtitle").textContent="Editing product details";detailSay("");}
function closeModal(){if(state.busy)return;$("globalProductModal").classList.remove("is-open");$("globalProductModal").setAttribute("aria-hidden","true");document.body.classList.remove("global-product-modal-open");state.current=null;state.editing=false;}
function cancelEdit(){if(!state.current){closeModal();return;}setForm(state.current,false);}
async function saveProduct(e){
 e.preventDefault();if(state.busy)return;
 const isNew=!state.current,permission=isNew?"create_products":"edit_products";
 if(!can(permission)){detailSay("You do not have permission to "+(isNew?"create":"edit")+" products.","error");return;}
 const name=field("detailName"),displayName=field("detailDisplayName")||name,container=field("detailContainerType"),brand=field("detailBrand"),category=field("detailCategory"),size=field("detailUnitSize"),sizeUnit=field("detailUnitSizeUnit");
 if(!name){detailSay("Enter a product name.","error");return;}
 if(field("brandSearch")&&!brand){detailSay("Select the existing brand or create it after checking the search results.","error");return;}
 if(field("categorySearch")&&!category){detailSay("Select the existing category or create it after checking the search results.","error");return;}
 if(field("containerTypeSearch")&&!container){detailSay("Select the existing container type or create it after checking the search results.","error");return;}
 if((size&&!sizeUnit)||(!size&&sizeUnit)){detailSay("Enter both the unit size and its measurement, or leave both blank.","error");return;}
 if(size&&(!Number.isFinite(Number(size))||Number(size)<=0)){detailSay("Unit size must be greater than zero.","error");return;}
 const payload={name,display_name:displayName,sku:field("detailSku"),brand,category_id:category||null,description:field("detailDescription"),container_type:container,unit_size:size||null,unit_size_unit:sizeUnit||null,minimum_stock:Number(field("detailMinimumStock")||0),tag_ids:[...state.selectedTags],pack_sizes:state.draftPacks.map(p=>p.id?{id:p.id,active:Boolean(p.active)}:{pack_size:Number(p.pack_size),label:p.label,active:Boolean(p.active)})};
 state.busy=true;$("saveGlobalProduct").disabled=true;$("saveGlobalProduct").textContent="Saving…";
 try{
  const {data,error}=await db().rpc("submit_product_change",{p_action:isNew?"create":"update",p_product_id:state.current?.id||null,p_payload:payload});if(error)throw error;
  await loadData();
  if(data?.status==="pending_approval"){closeModal();say("Product change submitted for approval.","success");return;}
  const id=data?.product_id||state.current?.id;const p=state.products.find(x=>x.id===id);
  if(p){setForm(p,false);detailSay(isNew?"Product added successfully.":"Product updated successfully.","success");}
  say(isNew?"Product added successfully.":"Product updated successfully.","success");
 }catch(err){console.error("Global Stock save failed",err);detailSay(err.message||"Could not save the product.","error");}
 finally{state.busy=false;$("saveGlobalProduct").disabled=false;$("saveGlobalProduct").textContent=isNew?"Add product":"Save changes";}
}

function renderTagManager(){
 const rows=state.tags.slice().sort((a,b)=>a.name.localeCompare(b.name));
 $("tagManagerList").innerHTML=rows.length?rows.map(t=>{
  const used=state.productTags.filter(x=>x.tag_id===t.id&&x.active).length;
  return '<div class="global-tag-manager-row"><div><strong>'+esc(t.name)+'</strong><small>'+used+' product'+(used===1?"":"s")+' using this tag'+(t.active===false?" · Inactive":"")+'</small></div>'+(t.active===false?'<span class="global-tag-inactive-label">Inactive</span>':'<button type="button" class="btn btn-secondary btn-small" data-deactivate-tag="'+esc(t.id)+'">Deactivate</button>')+'</div>';
 }).join(""):'<div class="global-picker-no-results">No global tags have been created.</div>';
 $("tagManagerList").querySelectorAll("[data-deactivate-tag]").forEach(b=>b.addEventListener("click",()=>beginTagDeactivation(b.dataset.deactivateTag)));
}
function openTagManager(){
 if(!(can("edit_products")||can("deactivate_products")))return;
 renderTagManager();$("tagDeactivationPanel").hidden=true;$("tagManagementModal").classList.add("is-open");$("tagManagementModal").setAttribute("aria-hidden","false");
}
function closeTagManager(){$("tagManagementModal").classList.remove("is-open");$("tagManagementModal").setAttribute("aria-hidden","true");state.pendingTagId=null;}
function beginTagDeactivation(id){
 const tag=state.tags.find(t=>t.id===id);if(!tag||tag.active===false)return;state.pendingTagId=id;
 const products=state.productTags.filter(x=>x.tag_id===id&&x.active).map(x=>state.products.find(p=>p.id===x.product_id)).filter(Boolean);
 $("tagDeactivationTitle").textContent='Deactivate "'+tag.name+'"';
 $("tagDeactivationIntro").textContent=products.length?"The following products currently use this tag. Would you like to replace it with another global tag?":"No products currently use this tag. You can safely deactivate it.";
 $("tagProductsUsing").innerHTML=products.length?products.map(p=>'<div>'+esc(p.display_name||p.name)+'</div>').join(""):'<div class="global-picker-no-results">No products are using this tag.</div>';
 $("tagReplacementSelect").innerHTML='<option value="">Do not replace</option>'+state.tags.filter(t=>t.active!==false&&t.id!==id).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join("");
 $("confirmTagDeactivation").textContent=products.length?"Deactivate tag":"Deactivate tag";
 $("tagDeactivationPanel").hidden=false;
}
async function confirmTagDeactivation(){
 const id=state.pendingTagId;if(!id)return;const replacement=$("tagReplacementSelect").value||null;
 const tag=state.tags.find(t=>t.id===id);const count=state.productTags.filter(x=>x.tag_id===id&&x.active).length;
 const promptText=replacement?"Replace "+tag.name+" with "+state.tags.find(t=>t.id===replacement)?.name+" on "+count+" products, then deactivate the old tag?":"Deactivate "+tag.name+" without replacing it? Existing product assignments will remain attached to the inactive tag.";
 if(!window.confirm(promptText))return;
 $("confirmTagDeactivation").disabled=true;
 try{
  const {error}=await db().rpc("deactivate_global_tag",{p_tag_id:id,p_replacement_tag_id:replacement});if(error)throw error;
  await loadData();closeTagManager();if(state.current){const fresh=state.products.find(p=>p.id===state.current.id);if(fresh)setForm(fresh,false);}
  say("Global tag deactivated. "+(replacement?"Current product assignments were replaced.":"Existing assignments were retained for historical consistency."),"success");
 }catch(e){detailSay(e.message||"Could not deactivate the tag.","error");}
 finally{$("confirmTagDeactivation").disabled=false;}
}
async function discontinueCurrentProduct(){
 const p=state.current;if(!p||!p.active||!can("deactivate_products"))return;
 if(!window.confirm('Discontinue "'+(p.display_name||p.name)+'"? The product record, stock and history will be retained.'))return;
 try{
  const {data,error}=await db().rpc("submit_product_change",{p_action:"deactivate",p_product_id:p.id,p_payload:{}});if(error)throw error;
  closeModal();await loadData();say(data?.status==="pending_approval"?"Product discontinuation submitted for approval.":"Product discontinued. Its record and history have been retained.","success");
 }catch(e){detailSay(e.message||"Could not discontinue the product.","error");}
}

async function refresh(){say("Loading Global Stock…","info");$("refreshGlobalStock").disabled=true;try{await loadData();say("Global Stock is up to date.","success");}catch(e){console.error(e);say(e.message||"Could not load Global Stock.","error");}finally{$("refreshGlobalStock").disabled=false;}}
function bind(){
 $("refreshGlobalStock").addEventListener("click",refresh);$("showAddProduct").addEventListener("click",()=>{if(can("create_products"))openProduct(null,true);});
 $("globalProductSearch").addEventListener("input",renderList);$("globalCategoryFilter").addEventListener("change",renderList);$("globalStatusFilter").addEventListener("change",renderList);
 $("globalStockList").addEventListener("click",e=>{const b=e.target.closest("[data-product]");if(b)openProduct(b.dataset.product,false);});
 $("closeProductModal").addEventListener("click",closeModal);$("globalProductModal").querySelector("[data-close-product]").addEventListener("click",closeModal);
 $("editProductButton").addEventListener("click",enterEdit);$("cancelProductEdit").addEventListener("click",cancelEdit);$("globalProductForm").addEventListener("submit",saveProduct);
 $("addPackSizeButton").addEventListener("click",addPackSize);
 $("manageGlobalTagsButton").addEventListener("click",openTagManager);
 $("closeTagManager").addEventListener("click",closeTagManager);
 $("tagManagementModal").querySelector("[data-close-tags]").addEventListener("click",closeTagManager);
 $("cancelTagDeactivation").addEventListener("click",()=>$("tagDeactivationPanel").hidden=true);
 $("confirmTagDeactivation").addEventListener("click",confirmTagDeactivation);
 $("discontinueProductButton").addEventListener("click",discontinueCurrentProduct);
 $("containerTypeSearch").addEventListener("input",()=>onPickerInput("container_type"));$("brandSearch").addEventListener("input",()=>onPickerInput("brand"));$("categorySearch").addEventListener("input",()=>onPickerInput("category"));$("tagSearch").addEventListener("input",renderTagPicker);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("tagManagementModal").classList.contains("is-open"))closeTagManager();else if(e.key==="Escape"&&$("globalProductModal").classList.contains("is-open"))closeModal();});
}
async function start(){bind();if(window.StockTrackerAuth?.getCurrentUser())await refresh();window.addEventListener("stocktracker:authenticated",refresh);window.addEventListener("stocktracker:permissionsloaded",refresh);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();