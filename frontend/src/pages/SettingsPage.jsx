import { useState } from "react";
import { useApp } from "../context/AppContext";
import { Badge } from "../components/UI";

export default function SettingsPage() {
  const { theme, toggleTheme, dbHealth, checkHealth, user, login, register, logout, pushToast } = useApp();
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "admin",
  });
  const [busy, setBusy] = useState(false);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (authMode === "login") {
        await login({ email: authForm.email, password: authForm.password });
      } else {
        await register(authForm);
      }
      setAuthForm({ name: "", email: "", password: "", role: "admin" });
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid-2">
      <div className="stack-md">
        <div className="card">
          <h3>Appearance</h3>
          <div className="setting-row">
            <div>
              <strong>Color Theme</strong>
              <p className="muted-sm">Switch between crisp Light and Dark interface modes.</p>
            </div>
            <button type="button" className="btn secondary small" onClick={toggleTheme}>
              Active: {theme === "dark" ? "Dark" : "Light"}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>System Diagnostics</h3>
            <button type="button" className="btn secondary small" onClick={checkHealth}>
              Re-check Health
            </button>
          </div>
          <div className="detail-grid compact">
            <div><span>API Status</span><Badge tone={dbHealth.status === "ok" ? "success" : "danger"}>{dbHealth.status}</Badge></div>
            <div>
              <span>MongoDB</span>
              <Badge tone={dbHealth.db === "connected" ? "success" : dbHealth.db === "demo" ? "warning" : "danger"}>
                {dbHealth.db === "demo" ? "demo (in-memory)" : dbHealth.db}
              </Badge>
            </div>
            <div><span>API Version</span><strong>v{dbHealth.version}</strong></div>
            <div><span>Node.js Runtime</span><strong>{dbHealth.nodeVersion || "—"}</strong></div>
            <div><span>Uptime</span><strong>{dbHealth.uptimeSeconds}s</strong></div>
            <div><span>Section / Author</span><strong>Krish Katiyar (CSE-23)</strong></div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Account &amp; Role Access</h3>
        {user ? (
          <div className="stack-md">
            <div className="detail-grid compact">
              <div><span>Signed in as</span><strong>{user.name}</strong></div>
              <div><span>Email</span><strong>{user.email}</strong></div>
              <div><span>Role</span><Badge tone="primary">{user.role}</Badge></div>
              <div><span>Department</span><strong>{user.department}</strong></div>
            </div>
            <button type="button" className="btn danger small" onClick={logout}>
              Sign Out
            </button>
          </div>
        ) : (
          <>
            <div className="tabs inline">
              <button type="button" className={`tab ${authMode === "login" ? "active" : ""}`} onClick={() => setAuthMode("login")}>
                Sign In
              </button>
              <button type="button" className={`tab ${authMode === "register" ? "active" : ""}`} onClick={() => setAuthMode("register")}>
                Register
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="form-stack">
              {authMode === "register" && (
                <label>
                  Full Name
                  <input
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    required
                  />
                </label>
              )}
              <label>
                Email Address
                <input
                  type="email"
                  placeholder="admin@campus.edu"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  minLength="6"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  required
                />
              </label>
              {authMode === "register" && (
                <label>
                  Role
                  <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}>
                    <option value="admin">Admin</option>
                    <option value="faculty">Faculty</option>
                    <option value="staff">Staff</option>
                  </select>
                </label>
              )}
              <button type="submit" className="btn primary" disabled={busy}>
                {busy ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
              </button>
              <p className="muted-sm">
                Demo account after seeding: <code>admin@campus.edu</code> / <code>Admin@123</code>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
