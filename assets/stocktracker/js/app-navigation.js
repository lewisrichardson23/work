/* STOCKTRACKER - SHARED INNER-PAGE NAVIGATION */
(function () {
  "use strict";
  function buildNavigation() {
    if (document.querySelector(".st-app-nav")) return;
    const onProfilePage = window.location.pathname.startsWith("/work/stocktracker/profile");
    const pageTitle = (document.title || "StockTracker").split("|")[0].trim();
    const header = document.createElement("header");
    header.className = "st-app-nav";
    const home = document.createElement("a");
    home.className = "st-app-home";
    home.href = "/work/stocktracker/";
    home.setAttribute("aria-label", "Home");
    home.title = "Home";
    home.textContent = "⌂";
    const title = document.createElement("div");
    title.className = "st-app-title";
    const heading = document.createElement("h1");
    heading.textContent = pageTitle;
    title.appendChild(heading);
    const links = document.createElement("nav");
    links.className = "st-app-nav-links";
    links.setAttribute("aria-label", "Account navigation");
    if (!onProfilePage) {
      const profile = document.createElement("a");
      profile.href = "/work/stocktracker/profile/";
      profile.textContent = "My Profile";
      links.appendChild(profile);
    }
    const signout = document.createElement("button");
    signout.type = "button";
    signout.className = "st-app-signout";
    signout.textContent = "Sign out";
    signout.addEventListener("click", async () => {
      signout.disabled = true;
      try {
        if (typeof window.logout !== "function") throw new Error("The sign-out function is unavailable.");
        await window.logout();
        window.location.href = "/work/stocktracker/";
      } catch (error) {
        console.error("Sign out failed:", error);
        signout.disabled = false;
        signout.textContent = "Try sign out again";
      }
    });
    links.appendChild(signout);
    header.append(home, title, links);
    document.body.insertBefore(header, document.body.firstChild);
    function refreshAccess() {
      const user = window.StockTrackerAuth?.getCurrentUser?.();
      signout.hidden = !user;
    }
    window.addEventListener("stocktracker:authenticated", refreshAccess);
    refreshAccess();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildNavigation, { once: true });
  } else {
    buildNavigation();
  }
})();
