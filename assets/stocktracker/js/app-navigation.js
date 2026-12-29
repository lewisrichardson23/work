/* STOCKTRACKER - SHARED INNER-PAGE NAVIGATION */
(function () {
  "use strict";
  function buildNavigation() {
    if (document.querySelector(".st-app-nav")) return;
    const oldHeader=document.querySelector("body > header");
    const pageTitle=oldHeader?.querySelector("h1")?.textContent?.trim()||"StockTracker";
    const subtitle=oldHeader?.querySelector("small, p")?.textContent?.trim()||"";
    const header=document.createElement("header");
    header.className="st-app-nav";
    const home=document.createElement("a");
    home.className="st-app-home";home.href="/work/stocktracker/";
    home.setAttribute("aria-label","Home");home.title="Home";home.textContent="⌂";
    const title=document.createElement("div");title.className="st-app-title";
    const heading=document.createElement("h1");heading.textContent=pageTitle;title.appendChild(heading);
    if(subtitle){const p=document.createElement("p");p.textContent=subtitle;title.appendChild(p);}
    const links=document.createElement("nav");links.className="st-app-nav-links";
    links.setAttribute("aria-label","Account navigation");
    const profile=document.createElement("a");profile.href="/work/stocktracker/profile/";profile.textContent="My Profile";
    const management=document.createElement("a");management.href="/work/stocktracker/management/";management.textContent="Management";management.hidden=true;
    const signout=document.createElement("button");signout.type="button";signout.className="st-app-signout";signout.textContent="Sign out";
    signout.addEventListener("click",async()=>{signout.disabled=true;try{await window.StockTrackerAuth?.logout();window.location.href="/work/stocktracker/";}catch(error){console.error(error);signout.disabled=false;signout.textContent="Try sign out again";}});
    links.append(profile,management,signout);header.append(home,title,links);
    if(oldHeader)oldHeader.replaceWith(header);else document.body.insertBefore(header,document.body.firstChild);
    async function refreshAccess(){
      const user=window.StockTrackerAuth?.getCurrentUser?.();
      if(!user){profile.hidden=true;management.hidden=true;signout.hidden=true;return;}
      profile.hidden=false;signout.hidden=false;
      const permissions=window.StockTrackerPermissions;let allowed=["admin","manager"].includes(user.role);
      if(permissions){try{if(!permissions.hasLoaded?.())await permissions.load();allowed=permissions.canViewManagement?.()===true;}catch(error){console.warn("Management access check failed:",error);}}
      management.hidden=!allowed;
    }
    window.addEventListener("stocktracker:authenticated",refreshAccess);
    window.addEventListener("stocktracker:permissionsloaded",refreshAccess);
    refreshAccess();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",buildNavigation,{once:true});else buildNavigation();
})();
