/* =========================================================
   STOCKTRACKER - NAVIGATION
   File: assets/stocktracker/js/navigation.js
   ========================================================= */

(function () {
  "use strict";

  const TAB_NAMES = [
    "dashboard",
    "stock",
    "basket",
    "history",
    "admin"
  ];

  let currentTab = "dashboard";
  let initialised = false;

  function getElement(id) {
    return document.getElementById(id);
  }

  function setActiveTab(tabName) {
    if (!TAB_NAMES.includes(tabName)) {
      console.warn(
        "StockTracker: Unknown tab:",
        tabName
      );

      return false;
    }

    currentTab = tabName;

    TAB_NAMES.forEach(name => {
      const button = getElement(`${name}Tab`);
      const content = getElement(`${name}TabContent`);

      if (button) {
        button.classList.toggle(
          "active",
          name === tabName
        );

        button.setAttribute(
          "aria-selected",
          name === tabName ? "true" : "false"
        );
      }

      if (content) {
        content.classList.toggle(
          "hidden",
          name !== tabName
        );

        content.style.display =
          name === tabName ? "" : "none";
      }
    });

    window.dispatchEvent(
      new CustomEvent("stocktracker:tabchange", {
        detail: { tab: tabName }
      })
    );

    return true;
  }

  function showTab(tabName) {
    return setActiveTab(tabName);
  }

  function getCurrentTab() {
    return currentTab;
  }

  function initialiseNavigation() {
    if (initialised) return;

    initialised = true;

    TAB_NAMES.forEach(name => {
      const button = getElement(`${name}Tab`);

      if (!button) return;

      button.addEventListener("click", event => {
        event.preventDefault();

        if (
          button.disabled ||
          button.style.display === "none"
        ) {
          return;
        }

        setActiveTab(name);
      });
    });

    const requestedTab =
      document.body.dataset.startTab || "dashboard";

    setActiveTab(
      TAB_NAMES.includes(requestedTab)
        ? requestedTab
        : "dashboard"
    );
  }

  function goTo(url) {
    if (!url || typeof url !== "string") {
      return false;
    }

    window.location.href = url;

    return true;
  }

  function goHome() {
    return goTo("/work/stocktracker/");
  }

  function goToWarehouse() {
    return goTo("/work/stocktracker/locations/warehouse/");
  }

  function goToManagement() {
    return goTo("/work/stocktracker/management/");
  }

  function goToProfile() {
    return goTo("/work/stocktracker/profile/");
  }

  window.showTab = showTab;

  window.StockTrackerNavigation = Object.freeze({
    initialise: initialiseNavigation,
    showTab,
    getCurrentTab,
    goTo,
    goHome,
    goToWarehouse,
    goToManagement,
    goToProfile
  });

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialiseNavigation,
      { once: true }
    );
  } else {
    initialiseNavigation();
  }
})();
