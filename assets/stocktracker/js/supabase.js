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
