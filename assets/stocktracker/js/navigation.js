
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

  function getElement(id) {
    return document.getElementById(id);
  }

  function setActiveTab(tabName) {
    if (!TAB_NAMES.includes(tabName)) {
      console.warn("StockTracker: Unknown tab:", tabName);
      return;
    }

    currentTab = tabName;

    TAB_NAMES.forEach((name) => {
      const button = getElement(`${name}Tab`);
      const content = getElement(`${name}TabContent`);

      if (button) {
        button.classList.toggle("active", name === tabName);
        button.setAttribute(
          "aria-selected",
          name === tabName ? "true" : "false"
        );
      }

      if (content) {
        content.classList.toggle("hidden", name !== tabName);
        content.style.display = name === tabName ? "" : "none";
      }
    });

    // Support the existing Management content ID.
    if (tabName === "admin") {
      const adminContent = getElement("adminTabContent");

      if (adminContent) {
        adminContent.classList.remove("hidden");
        adminContent.style.display = "";
      }
    }

    window.dispatchEvent(
      new CustomEvent("stocktracker:tabchange", {
        detail: { tab: tabName }
      })
    );
  }

  function showTab(tabName) {
    setActiveTab(tabName);
  }

  function getCurrentTab() {
    return currentTab;
  }

  function initialiseNavigation() {
    TAB_NAMES.forEach((name) => {
      const button = getElement(`${name}Tab`);

      if (!button) return;

      button.addEventListener("click", (event) => {
        event.preventDefault();

        if (button.style.display === "none") {
          return;
        }

        setActiveTab(name);
      });
    });

    // Start on the dashboard.
    setActiveTab("dashboard");
  }

  window.showTab = showTab;

  window.StockTrackerNavigation = Object.freeze({
    initialise: initialiseNavigation,
    showTab,
    getCurrentTab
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
