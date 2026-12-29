import { useApp } from "../context/AppContext";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { id: "dashboard", label: "Dashboard", badge: null },
      { id: "announcements", label: "Announcements", badge: null },
    ],
  },
  {
    label: "Academics",
    items: [
      { id: "students", label: "Students", badge: null },
      { id: "courses", label: "Courses", badge: null },
      { id: "faculty", label: "Faculty", badge: null },
      { id: "attendance", label: "Attendance", badge: null },
      { id: "grades", label: "Grades & GPA", badge: null },
    ],
  },
  {
    label: "Administration",
    items: [
      { id: "fees", label: "Fees & Billing", badge: null },
      { id: "reports", label: "Reports & CSV", badge: null },
      { id: "audit", label: "Audit Logs", badge: null },
      { id: "settings", label: "Settings", badge: null },
    ],
  },
];

export default function Sidebar() {
  const { activePage, setActivePage, sidebarOpen, setSidebarOpen, dbHealth } = useApp();

  function handleSelect(id) {
    setActivePage(id);
    setSidebarOpen(false);
  }

  return (
    <>
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">CS</div>
          <div>
            <div className="brand-title">CampusSMS</div>
            <div className="brand-sub">MERN Portal • 25VA351</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activePage === item.id ? "active" : ""}`}
                  onClick={() => handleSelect(item.id)}
                >
                  <span className="nav-dot" />
                  <span>{item.label}</span>
                  {item.badge && <span className="nav-badge">{item.badge}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className={`health-card ${dbHealth.db}`}>
            <span className="dot" />
            <div>
              <div className="health-title">
                {dbHealth.db === "connected"
                  ? "MongoDB Online"
                  : dbHealth.db === "demo"
                    ? "Demo Mode Active"
                    : dbHealth.db === "checking"
                      ? "Checking DB..."
                      : "DB Disconnected"}
              </div>
              <div className="health-meta">
                {dbHealth.db === "demo" ? "In-Memory • API v" : "API v"}{dbHealth.version}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
