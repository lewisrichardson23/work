
/* =========================================================
   STOCKTRACKER - AUTHENTICATION
   File: assets/stocktracker/js/auth.js
   ========================================================= */

(function () {
  "use strict";

  const SUPABASE_URL =
    "https://njledggjcapqctmabras.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_fGASwJVeOUvRgxDSGF9ILg_-LggScKO";

  let isRegistering = false;
  let currentUser = null;
  let checkingUser = false;
  let initialised = false;

  function getDb() {
    return window.stockTrackerDb || null;
  }

  function element(id) {
    return document.getElementById(id);
  }

  function setVisible(id, visible) {
    const el = element(id);

    if (el) {
      el.hidden = !visible;
      el.style.display = visible ? "" : "none";
      el.classList.toggle("hidden", !visible);
      el.setAttribute("aria-hidden", visible ? "false" : "true");
    }
  }

  function setMessage(message, type = "") {
    const el = element("message");

    if (!el) return;

    el.textContent = message || "";
    el.className = type;
  }

  function setButtonLoading(loading) {
    const button = element("authButton");

    if (!button) return;

    button.disabled = loading;

    if (loading) {
      if (!button.dataset.originalText) {
        button.dataset.originalText =
          button.textContent;
      }

      button.textContent = isRegistering
        ? "Creating account..."
        : "Signing in...";
    } else {
      button.textContent =
        button.dataset.originalText ||
        (isRegistering
          ? "Create account"
          : "Sign in");

      delete button.dataset.originalText;
    }
  }

  function normaliseUsername(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, "")
      .toLowerCase();
  }

  /*
   * Registration usernames use two capitalised name parts.
   *
   * LewisRichardson -> Lewis Richardson
   *
   * Spaces are also accepted:
   * Lewis Richardson -> Lewis Richardson
   */
  function parseRegistrationUsername(value) {
    const input = String(value || "").trim();

    if (!input) {
      throw new Error("Enter your first name and surname.");
    }

    if (!/^[A-Za-z\s'-]+$/.test(input)) {
      throw new Error(
        "Use letters only for your username."
      );
    }

    let parts;

    if (/\s/.test(input)) {
      parts = input
        .split(/\s+/)
        .filter(Boolean);
    } else {
      const match = input.match(
        /^([A-Z][a-z]+)([A-Z][a-z]+)$/
      );

      if (!match) {
        throw new Error(
          "Enter your first name followed by your surname, with a capital letter starting each name. Example: LewisRichardson."
        );
      }

      parts = [match[1], match[2]];
    }

    if (parts.length !== 2) {
      throw new Error(
        "Enter one first name and one surname only."
      );
    }

    const normalisedParts = parts.map(part => {
      const cleaned = part.toLowerCase();

      return cleaned.charAt(0).toUpperCase() +
        cleaned.slice(1);
    });

    const fullName = normalisedParts.join(" ");
    const username = normalisedParts.join("");

    if (
      normalisedParts.some(
        part => !/^[A-Z][a-z]+$/.test(part)
      )
    ) {
      throw new Error(
        "Each name must contain at least two letters and start with a capital."
      );
    }

    return {
      username,
      fullName
    };
  }

  async function callEdgeFunction(
    functionName,
    payload
  ) {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/${functionName}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${SUPABASE_KEY}`
        },
        body: JSON.stringify(payload)
      }
    );

    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error(
        "The server returned an invalid response."
      );
    }

    if (
      !response.ok ||
      !result ||
      result.success !== true
    ) {
      throw new Error(
        result?.error ||
        result?.message ||
        "The request could not be completed."
      );
    }

    return result;
  }

  function toggleAuth() {
    isRegistering = !isRegistering;

    setMessage("");

    setVisible("registerFields", isRegistering);
    setVisible("loginFields", !isRegistering);

    const title = element("authTitle");
    const description = element("authDescription");
    const button = element("authButton");
    const switchButton = element("switchAuth");

    if (title) {
      title.textContent = isRegistering
        ? "Create your account"
        : "Welcome back";
    }

    if (description) {
      description.textContent = isRegistering
        ? "Enter your details to request access."
        : "Sign in to access StockTracker.";
    }

    if (button) {
      button.textContent = isRegistering
        ? "Create account"
        : "Sign in";
    }

    if (switchButton) {
      switchButton.textContent = isRegistering
        ? "Already registered? Sign in"
        : "Need an account? Register";
    }
  }

  async function authenticate() {
    if (isRegistering) {
      return registerUser();
    }

    return loginUser();
  }

  async function loginUser() {
    const db = getDb();

    if (!db) {
      setMessage(
        "The application has not finished loading. Please refresh.",
        "error"
      );
      return;
    }

    const username = normaliseUsername(
      element("authUsername")?.value
    );

    const pin = String(
      element("authPin")?.value || ""
    ).trim();

    if (!username || !pin) {
      setMessage(
        "Enter your username and PIN.",
        "error"
      );
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      setMessage(
        "Your PIN must contain exactly 6 digits.",
        "error"
      );
      return;
    }

    setMessage("");
    setButtonLoading(true);

    try {
      const result = await callEdgeFunction(
        "login-user",
        {
          username,
          pin
        }
      );

      if (
        !result.session?.access_token ||
        !result.session?.refresh_token
      ) {
        throw new Error(
          "The server did not return a valid login session."
        );
      }

      const { error } = await db.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token
      });

      if (error) throw error;

      await checkUser();

    } catch (error) {
      console.error(
        "StockTracker login error:",
        error
      );

      setMessage(
        error.message ||
        "Could not sign in. Please try again.",
        "error"
      );
    } finally {
      setButtonLoading(false);
    }
  }

  async function registerUser() {
    let nameDetails;

    try {
      nameDetails = parseRegistrationUsername(
        element("registerUsername")?.value
      );
    } catch (error) {
      setMessage(error.message, "error");
      return;
    }

    const department = element("registerDepartment")
      ?.value;

    const pin = String(
      element("registerPin")?.value || ""
    ).trim();

    const confirmPin = String(
      element("registerConfirmPin")?.value || ""
    ).trim();

    if (
      !department ||
      !pin ||
      !confirmPin
    ) {
      setMessage(
        "Complete all registration fields.",
        "error"
      );
      return;
    }

    if (!["foh", "boh"].includes(department)) {
      setMessage(
        "Select a valid department.",
        "error"
      );
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      setMessage(
        "Your PIN must contain exactly 6 digits.",
        "error"
      );
      return;
    }

    if (pin !== confirmPin) {
      setMessage(
        "Your PIN entries do not match.",
        "error"
      );
      return;
    }

    setButtonLoading(true);
    setMessage("");

    try {
      const result = await callEdgeFunction(
        "register-user",
        {
          username: nameDetails.username,
          fullName: nameDetails.fullName,
          department,
          pin,
          confirmPin
        }
      );

      if (element("registerPin")) {
        element("registerPin").value = "";
      }

      if (element("registerConfirmPin")) {
        element("registerConfirmPin").value = "";
      }

      if (element("authUsername")) {
        element("authUsername").value =
          result.username || nameDetails.username;
      }

      isRegistering = false;

      setVisible("registerFields", false);
      setVisible("loginFields", true);

      const title = element("authTitle");
      const description = element("authDescription");
      const button = element("authButton");
      const switchButton = element("switchAuth");

      if (title) {
        title.textContent = "Welcome back";
      }

      if (description) {
        description.textContent =
          "Sign in to access StockTracker.";
      }

      if (button) {
        button.textContent = "Sign in";
      }

      if (switchButton) {
        switchButton.textContent =
          "Need an account? Register";
      }

      setMessage(
        result.message ||
        `Registration submitted for ${nameDetails.fullName}. Your account must be approved before you can sign in.`,
        "success"
      );

    } catch (error) {
      console.error(
        "StockTracker registration error:",
        error
      );

      setMessage(
        error.message ||
        "Could not submit registration.",
        "error"
      );
    } finally {
      setButtonLoading(false);
    }
  }

  async function checkUser() {
    const db = getDb();

    if (!db || checkingUser) return null;

    checkingUser = true;

    try {
      const {
        data: { user },
        error: userError
      } = await db.auth.getUser();

      if (userError || !user) {
        currentUser = null;
        showAuth();
        return null;
      }

      const { data: profile, error: profileError } =
        await db
          .from("profiles")
          .select(`
            id,
            full_name,
            username,
            role,
            department,
            approval_status,
            is_active,
            must_change_password
          `)
          .eq("id", user.id)
          .single();

      if (profileError || !profile) {
        console.error(
          "Could not load user profile:",
          profileError
        );

        await db.auth.signOut();

        showAuth();

        setMessage(
          "Your account profile could not be loaded. Please contact a manager.",
          "error"
        );

        return null;
      }

      currentUser = {
        ...profile,
        authUser: user
      };

      if (profile.approval_status === "rejected") {
        showWaiting(
          "Registration not approved",
          "Your registration has not been approved. Please speak to a manager."
        );

        return null;
      }

      if (profile.approval_status !== "approved") {
        showWaiting(
          "Awaiting approval",
          "Your registration has been received. A manager must approve your account before you can access StockTracker."
        );

        return null;
      }

      if (profile.is_active === false) {
        showWaiting(
          "Account inactive",
          "Your account is currently inactive. Please speak to a manager."
        );

        return null;
      }

      showApp(profile);

      return profile;

    } catch (error) {
      console.error(
        "StockTracker profile check failed:",
        error
      );

      showAuth();
      return null;

    } finally {
      checkingUser = false;
    }
  }

  function showChecking() {
    setVisible("checkingSection", true);
    setVisible("authSection", false);
    setVisible("waitingSection", false);
    setVisible("appSection", false);
  }

  function showAuth() {
    setVisible("checkingSection", false);
    setVisible("authSection", true);
    setVisible("waitingSection", false);
    setVisible("appSection", false);

    currentUser = null;

    if (!element("message")) return;

    if (!element("message").classList.contains("success")) {
      setMessage("");
    }
  }

  function showWaiting(title, message) {
    setVisible("checkingSection", false);
    setVisible("authSection", false);
    setVisible("waitingSection", true);
    setVisible("appSection", false);

    const titleElement = element("waitingTitle");
    const textElement = element("waitingText");

    if (titleElement) {
      titleElement.textContent = title;
    }

    if (textElement) {
      textElement.textContent = message;
    }
  }

  function updateManagementTab() {
    const adminTab = element("adminTab");
    if (!adminTab) return;

    const permissions = window.StockTrackerPermissions;
    adminTab.style.display =
      permissions?.canViewManagement()
        ? ""
        : "none";
  }

  window.addEventListener(
    "stocktracker:permissionsloaded",
    updateManagementTab
  );

  function showApp(profile) {
    setVisible("checkingSection", false);
    setVisible("authSection", false);
    setVisible("waitingSection", false);
    setVisible("appSection", true);

    const fullName =
      profile.full_name ||
      profile.username ||
      "User";

    const role = profile.role || "staff";

    const headerUser = element("headerUser");
    const welcomeText = element("welcomeText");
    const roleText = element("roleText");

    if (headerUser) {
      headerUser.textContent = fullName;
    }

    if (welcomeText) {
      welcomeText.textContent =
        `Welcome, ${fullName}`;
    }

    if (roleText) {
      roleText.textContent = role;
    }

    updateManagementTab();

    const mustChangeBanner =
      element("mustChangePinBanner");

    if (mustChangeBanner) {
      mustChangeBanner.style.display =
        profile.must_change_password
          ? ""
          : "none";
    }

    if (
      typeof window.initialiseStockTracker ===
      "function"
    ) {
      window.initialiseStockTracker(profile);
    }

    window.dispatchEvent(
      new CustomEvent("stocktracker:authenticated", {
        detail: { profile }
      })
    );
  }

  async function logout() {
    const db = getDb();

    if (!db) return;

    try {
      const { error } = await db.auth.signOut();

      if (error) throw error;

      currentUser = null;
      showAuth();

    } catch (error) {
      console.error(
        "StockTracker logout error:",
        error
      );

      setMessage(
        "Could not sign out. Please try again.",
        "error"
      );
    }
  }

  async function initialiseAuthentication() {
    if (initialised) return;

    initialised = true;

    // Keep the login form hidden until the saved session has been checked.
    showChecking();

    const db = getDb();

    if (!db) {
      console.error(
        "StockTracker: Supabase client is unavailable."
      );
      showAuth();
      return;
    }

    const {
      data: { session },
      error
    } = await db.auth.getSession();

    if (error) {
      console.error(
        "Could not restore session:",
        error
      );

      showAuth();
      return;
    }

    if (session) {
      await checkUser();
    } else {
      showAuth();
    }

    db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        currentUser = null;
        showAuth();
      }

      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED"
      ) {
        Promise.resolve().then(checkUser);
      }
    });
  }

  window.authenticate = authenticate;
  window.toggleAuth = toggleAuth;
  window.loginUser = loginUser;
  window.registerUser = registerUser;
  window.checkUser = checkUser;
  window.showAuth = showAuth;
  window.showWaiting = showWaiting;
  window.showApp = showApp;
  window.logout = logout;
  window.callEdgeFunction = callEdgeFunction;

  window.StockTrackerAuth = Object.freeze({
    initialise: initialiseAuthentication,
    getCurrentUser: () => currentUser,
    isAuthenticated: () => Boolean(currentUser)
  });

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialiseAuthentication,
      { once: true }
    );
  } else {
    initialiseAuthentication();
  }
})();
