/* =========================================================
   STOCKTRACKER - SUPABASE CONNECTION
   File: assets/stocktracker/js/supabase.js
   ========================================================= */

(function () {
  "use strict";

  const SUPABASE_URL =
    "https://njledggjcapqctmabras.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_fGASwJVeOUvRgxDSGF9ILg_-LggScKO";

  if (!window.supabase) {
    console.error(
      "StockTracker: Supabase library has not loaded."
    );
    return;
  }

  if (window.stockTrackerDb) {
    return;
  }

  window.StockTrackerConfig = Object.freeze({
    url: SUPABASE_URL,
    key: SUPABASE_KEY
  });

  window.stockTrackerDb = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    }
  );

  console.info(
    "StockTracker: Supabase client initialised."
  );
})();


/* Persistent site-wide theme selector. */
(function(){
 "use strict";
 const key="stocktracker-theme", valid=["system","light","dark"];
 function apply(value){
  const choice=valid.includes(value)?value:"system";
  if(choice==="system")document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme",choice);
  const picker=document.getElementById("stockTrackerTheme");if(picker)picker.value=choice;
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=choice==="light"?"#ffffff":"#111827";
 }
 function init(){
  let saved="system";try{saved=localStorage.getItem(key)||"system"}catch(_){}
  apply(saved);
  const header=document.querySelector("header");if(!header||document.getElementById("stockTrackerTheme"))return;
  const wrap=document.createElement("div");wrap.className="st-theme-control";
  const label=document.createElement("label");label.htmlFor="stockTrackerTheme";label.textContent="Theme";
  const select=document.createElement("select");select.id="stockTrackerTheme";select.setAttribute("aria-label","Choose website theme");
  [["system","System"],["light","Light"],["dark","Dark"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.appendChild(o)});
  select.value=saved;select.addEventListener("change",()=>{try{localStorage.setItem(key,select.value)}catch(_){}apply(select.value)});
  wrap.append(label,select);header.appendChild(wrap);
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
