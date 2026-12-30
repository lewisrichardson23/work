(() => {
  const INITIAL_VERSION = "0.0.1";
  const VERSION_KEY = "stocktracker-installed-version";
  const VERSION_URL = "/work/stocktracker/version.json";
  const SW_URL = "/work/stocktracker/sw.js";
  const CHECK_INTERVAL = 5 * 60 * 1000;
  const currentVersion = () => {
    try { return localStorage.getItem(VERSION_KEY) || INITIAL_VERSION; }
    catch (_) { return INITIAL_VERSION; }
  };

  function addBanner(latest) {
    if (document.getElementById("st-update-banner")) return;
    const banner = document.createElement("button");
    banner.id = "st-update-banner";
    banner.type = "button";
    banner.setAttribute("aria-label", "Update StockTracker to version " + latest);
    banner.innerHTML = '<span class="st-update-banner-copy">Currently on version <strong>V' +
      currentVersion() + '</strong> · <strong>V' + latest +
      ' is available</strong></span><span class="st-update-banner-action">Click to update</span>';
    banner.addEventListener("click", async () => {
      banner.disabled = true;
      banner.querySelector(".st-update-banner-action").textContent = "Updating…";
      try { localStorage.setItem(VERSION_KEY, latest); } catch (_) {}
      try {
        if ("serviceWorker" in navigator) {
          const registration = await navigator.serviceWorker.getRegistration("/work/stocktracker/");
          if (registration) await registration.update();
          const waiting = registration && registration.waiting;
          if (waiting) {
            waiting.postMessage({ type: "SKIP_WAITING" });
            await new Promise(resolve => {
              const timeout = setTimeout(resolve, 5000);
              navigator.serviceWorker.addEventListener("controllerchange", () => {
                clearTimeout(timeout); resolve();
              }, { once: true });
            });
          }
        }
      } catch (error) { console.warn("StockTracker update activation:", error); }
      const url = new URL(window.location.href);
      url.searchParams.set("st_updated", latest);
      window.location.replace(url.toString());
    });
    document.body.insertBefore(banner, document.body.firstChild);
  }

  async function checkVersion() {
    try {
      const response = await fetch(VERSION_URL + "?check=" + Date.now(), {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" }
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data.version) {
        const versionLabel = document.getElementById("homeVersion");
        if (versionLabel) versionLabel.textContent = "V" + data.version;
        if (data.version !== currentVersion()) addBanner(data.version);
      }
    } catch (error) {
      console.warn("StockTracker version check unavailable:", error);
    }
  }

  function start() {
    checkVersion();
    window.setInterval(checkVersion, CHECK_INTERVAL);
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register(SW_URL, { scope: "/work/stocktracker/" })
        .catch(error => console.warn("StockTracker update worker unavailable:", error));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();