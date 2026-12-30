/* Persistent site-wide Light / Dark / System preference. */
(function(){
 "use strict";
 const KEY="stocktracker-theme";
 const valid=["system","light","dark"];
 function apply(value){
  const choice=valid.includes(value)?value:"system";
  if(choice==="system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme",choice);
  const picker=document.getElementById("stockTrackerTheme");
  if(picker && picker.value!==choice) picker.value=choice;
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content=choice==="light"?"#ffffff":"#111827";
 }
 function init(){
  let saved="system";
  try{saved=localStorage.getItem(KEY)||"system";}catch(_){}
  apply(saved);
  const header=document.querySelector("header");
  if(!header || document.getElementById("stockTrackerTheme")) return;
  const wrap=document.createElement("div");
  wrap.className="st-theme-control";
  const label=document.createElement("label");
  label.htmlFor="stockTrackerTheme"; label.textContent="Theme";
  const select=document.createElement("select");
  select.id="stockTrackerTheme"; select.setAttribute("aria-label","Choose website theme");
  [["system","System"],["light","Light"],["dark","Dark"]].forEach(([v,t])=>{
   const option=document.createElement("option");option.value=v;option.textContent=t;select.appendChild(option);
  });
  select.value=saved;
  select.addEventListener("change",()=>{
   const choice=select.value;
   try{localStorage.setItem(KEY,choice);}catch(_){}
   apply(choice);
  });
  wrap.append(label,select);header.appendChild(wrap);
 }
 if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true});
 else init();
})();
