import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AuthAPI, HealthAPI } from "../api/services";
import { getStoredToken, setStoredToken } from "../api/client";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem("sms_theme") || "light";
    } catch {
      return "light";
    }
  });
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dbHealth, setDbHealth] = useState({
    status: "checking",
    db: "checking",
    version: "2.0.0",
    uptimeSeconds: 0,
    nodeVersion: "",
  });
  const [user, setUser] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("sms_theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message, type = "success", duration = 3800) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    if (duration > 0) {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const data = await HealthAPI.check();
      setDbHealth({
        status: data.status || "ok",
        db: data.db === "connected" ? "connected" : data.db === "demo" ? "demo" : "disconnected",
        version: data.version || "2.0.0",
        uptimeSeconds: data.uptimeSeconds || 0,
        nodeVersion: data.nodeVersion || "",
      });
    } catch {
      setDbHealth((prev) => ({ ...prev, status: "offline", db: "disconnected" }));
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const interval = window.setInterval(checkHealth, 30000);
    return () => window.clearInterval(interval);
  }, [checkHealth]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    AuthAPI.me()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken("");
        setUser(null);
      });
  }, []);

  const login = useCallback(
    async (credentials) => {
      const res = await AuthAPI.login(credentials);
      setStoredToken(res.token);
      setUser(res.user);
      pushToast(`Welcome back, ${res.user.name}!`);
      return res.user;
    },
    [pushToast]
  );

  const register = useCallback(
    async (payload) => {
      const res = await AuthAPI.register(payload);
      setStoredToken(res.token);
      setUser(res.user);
      pushToast(`Account created for ${res.user.name}!`);
      return res.user;
    },
    [pushToast]
  );

  const logout = useCallback(() => {
    setStoredToken("");
    setUser(null);
    pushToast("Signed out successfully.", "info");
  }, [pushToast]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        activePage,
        setActivePage,
        sidebarOpen,
        setSidebarOpen,
        dbHealth,
        checkHealth,
        user,
        login,
        register,
        logout,
        toasts,
        pushToast,
        dismissToast,
        refreshKey,
        triggerRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
