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


/* Persistent theme selector and responsive account navigation. */
(function(){
 "use strict";
 const key="stocktracker-theme",valid=["system","light","dark"];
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
  const header=document.querySelector("header");if(!header)return;
  let account=header.querySelector(".st-nav-account");
  if(!account){
   account=document.createElement("div");account.className="st-nav-account";
   const theme=document.createElement("div");theme.className="st-theme-control";
   const label=document.createElement("label");label.htmlFor="stockTrackerTheme";label.textContent="Theme";
   const select=document.createElement("select");select.id="stockTrackerTheme";select.setAttribute("aria-label","Choose website theme");
   [["system","System"],["light","Light"],["dark","Dark"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.appendChild(o)});
   select.value=saved;select.addEventListener("change",()=>{try{localStorage.setItem(key,select.value)}catch(_){}apply(select.value)});
   theme.append(label,select);
   const links=header.querySelector(".st-app-nav-links")||document.createElement("nav");
   links.classList.add("st-app-nav-links");links.setAttribute("aria-label","Account navigation");
   if(!links.querySelector('a[href*="/profile/"]')){
    const profile=document.createElement("a");profile.href="/work/stocktracker/profile/";profile.textContent="My Profile";links.prepend(profile);
   }
   if(!links.querySelector(".st-app-signout")){
    const out=document.createElement("button");out.type="button";out.className="st-app-signout";out.textContent="Sign out";
    out.addEventListener("click",()=>{if(typeof window.logout==="function")window.logout();else window.StockTrackerAuth?.logout?.()});
    links.append(out);
   }
   account.append(theme,links);header.append(account);
  }
  if(header.classList.contains("home-header")){
   account.classList.add("st-account-auth-hidden");
   const show=()=>account.classList.remove("st-account-auth-hidden");
   window.addEventListener("stocktracker:authenticated",show);
   if(window.StockTrackerAuth?.isAuthenticated?.())show();
  }
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();