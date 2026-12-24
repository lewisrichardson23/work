
(function () {
  "use strict";

  const SUPABASE_URL =
    "https://njledggjcapqctmabras.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_fGASwJVeOUvRgxDSGF9ILg_-LggScKO";

  let isRegistering = false;
  let currentUser = null;
  let checkingUser = false;

  function getDb() {
    return window.stockTrackerDb;
  }

  function element(id) {
    return document.getElementById(id);
  }

  function setVisible(id, visible) {
    const el = element(id);
    if (el) {
      el.style.display = visible ? "" : "none";
    }
  }

  function setMessage(message, type) {
    const el = element("message");
    if (!el) return;

    el.textContent = message || "";
    el.className = type || "";
  }

  function setButtonLoading(loading) {
    const button = element("authButton");
    if (!button) return;

    button.disabled = loading;

    if (loading) {
      button.dataset.originalText = button.textContent;
      button.textContent = isRegistering
        ? "Creating account..."
        : "Signing in...";
    } else {
      button.textContent =
        button.dataset.originalText ||
        (isRegistering ? "Create account" : "Sign in");
    }
  }

  async function callEdgeFunction(functionName, payload) {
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
    } catch (error) {
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || !result || result.success !== true) {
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

    setMessage("", "");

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
    const db = getDb();

    if (!db) {
      setMessage("The application has not finished loading. Please refresh.", "error");
      return;
    }

    setMessage("", "");
    setButtonLoading(true);

    try {
      if (isRegistering) {
        await registerUser();
      } else {
        await loginUser();
      }
    } catch (error) {
      console.error("StockTracker authentication error:", error);
      setMessage(error.message || "Something went wrong. Please try again.", "error");
    } finally {
      setButtonLoading(false);
    }
  }

  async function loginUser() {
    const username = element("authUsername")?.value.trim();
    const pin = element("authPin")?.value.trim();

    if (!username || !pin) {
      throw new Error("Enter your username and PIN.");
    }

    if (!/^\d{6}$/.test(pin)) {
      throw new Error("Your PIN must contain exactly 6 digits.");
    }

    const result = await callEdgeFunction("login-user", {
      username,
      pin
    });

    if (
      !result.session ||
      !result.session.access_token ||
      !result.session.refresh_token
    ) {
      throw new Error("The server did not return a valid login session.");
    }

    const db = getDb();

    const { error } = await db.auth.setSession({
      access_token: result.session.access_token,
      refresh_token: result.session.refresh_token
    });

    if (error) {
      throw error;
    }

    await checkUser();
  }

  async function registerUser() {
    const firstName = element("registerName")?.value.trim();
    const surnameInitial = element("registerSurname")?.value.trim();
    const department = element("registerDepartment")?.value;
    const pin = element("registerPin")?.value.trim();
    const confirmPin = element("registerConfirmPin")?.value.trim();

    if (!firstName || !surnameInitial || !department || !pin || !confirmPin) {
      throw new Error("Complete all registration fields.");
    }

    if (!/^\d{6}$/.test(pin)) {
      throw new Error("Your PIN must contain exactly 6 digits.");
    }

    if (pin !== confirmPin) {
      throw new Error("Your PIN entries do not match.");
    }

    const result = await callEdgeFunction("register-user", {
      firstName,
      surnameInitial,
      department,
      pin,
      confirmPin
    });

    const username = result.username || "";

    setMessage(
      result.message ||
      `Registration submitted. Your username is ${username}. Your account must be approved before you can sign in.`,
      "success"
    );

    const usernameField = element("authUsername");
    if (usernameField && username) {
      usernameField.value = username;
    }

    const pinField = element("registerPin");
    const confirmField = element("registerConfirmPin");

    if (pinField) pinField.value = "";
    if (confirmField) confirmField.value = "";

    isRegistering = true;
    toggleAuth();
  }

  async function checkUser() {
    const db = getDb();

    if (!db || checkingUser) return;

    checkingUser = true;

    try {
      const {
        data: { user },
        error: userError
      } = await db.auth.getUser();

      if (userError || !user) {
        currentUser = null;
        showAuth();
        return;
      }

      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("id,full_name,username,role,approval_status")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        console.error("Could not load user profile:", profileError);
        await db.auth.signOut();
        showAuth();
        setMessage("Your account profile could not be loaded. Please contact a manager.", "error");
        return;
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
        return;
      }

      if (profile.approval_status !== "approved") {
        showWaiting(
          "Awaiting approval",
          "Your registration has been received. A manager must approve your account before you can access StockTracker."
        );
        return;
      }

      showApp(profile);
    } catch (error) {
      console.error("StockTracker profile check failed:", error);
      showAuth();
    } finally {
      checkingUser = false;
    }
  }

  function showAuth() {
    setVisible("authSection", true);
    setVisible("waitingSection", false);
    setVisible("appSection", false);

    currentUser = null;
    setMessage("", "");
  }

  function showWaiting(title, text) {
    setVisible("authSection", false);
    setVisible("waitingSection", true);
    setVisible("appSection", false);

    const titleElement = element("waitingTitle");
    const textElement = element("waitingText");

    if (titleElement) titleElement.textContent = title;
    if (textElement) textElement.textContent = text;
  }

  function showApp(profile) {
    setVisible("authSection", false);
    setVisible("waitingSection", false);
    setVisible("appSection", true);

    const fullName = profile.full_name || profile.username || "User";
    const role = profile.role || "staff";

    const headerUser = element("headerUser");
    const welcomeText = element("welcomeText");
    const roleText = element("roleText");

    if (headerUser) headerUser.textContent = fullName;
    if (welcomeText) welcomeText.textContent = `Welcome, ${fullName}`;
    if (roleText) roleText.textContent = role;

    const adminTab = element("adminTab");

    if (adminTab) {
      adminTab.style.display =
        role === "admin" || role === "manager"
          ? ""
          : "none";
    }

    if (typeof window.initialiseStockTracker === "function") {
      window.initialiseStockTracker(profile);
    }
  }

  async function logout() {
    const db = getDb();

    if (db) {
      const { error } = await db.auth.signOut();

      if (error) {
        console.error("StockTracker logout error:", error);
        setMessage("Could not sign out. Please try again.", "error");
        return;
      }
    }

    currentUser = null;
    showAuth();
  }

  function initialiseAuthentication() {
    const db = getDb();

    if (!db) {
      console.error("StockTracker: Supabase client is unavailable.");
      return;
    }

    // Restore an existing session when the page loads.
    db.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Could not restore session:", error);
        showAuth();
        return;
      }

      if (data.session) {
        checkUser();
      } else {
        showAuth();
      }
    });

    // Keep the interface in sync when the session changes.
    db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        currentUser = null;
        showAuth();
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        Promise.resolve().then(() => checkUser());
      }
    });
  }

  // Expose functions for the existing HTML buttons and other scripts.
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
    getCurrentUser: () => currentUser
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
