import { useApp } from "../context/AppContext";
import { getInitials } from "../utils/formatters";

const PAGE_TITLES = {
  dashboard: { title: "Campus Overview", sub: "Real-time student, academic, and billing insights" },
  students: { title: "Student Directory", sub: "Manage enrollments, profiles, statuses, and CSV data" },
  courses: { title: "Course Catalog", sub: "Organize subjects, credits, syllabus topics, and faculty" },
  faculty: { title: "Faculty Directory", sub: "Manage instructors, departments, and office hours" },
  attendance: { title: "Attendance Tracker", sub: "Mark daily sessions and monitor attendance thresholds" },
  grades: { title: "Grades & GPA", sub: "Record assessments with automatic grade letter calculation" },
  fees: { title: "Fees & Billing", sub: "Track student invoices, partial payments, and overdue dues" },
  announcements: { title: "Announcements", sub: "Campus notices, exam schedules, and pinned updates" },
  reports: { title: "Reports & Exports", sub: "Download CSV spreadsheets and printable summaries" },
  audit: { title: "Audit Logs", sub: "Track system mutations and operational activity" },
  settings: { title: "Settings & Auth", sub: "Theme preferences, API diagnostics, and account sign-in" },
};

export default function Topbar() {
  const {
    activePage,
    setActivePage,
    setSidebarOpen,
    theme,
    toggleTheme,
    triggerRefresh,
    user,
  } = useApp();

  const meta = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-only"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open menu"
        >
          ☰
        </button>
        <div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-subtitle">{meta.sub}</p>
        </div>
      </div>

      <div className="topbar-right">
        <button type="button" className="btn ghost small" onClick={triggerRefresh} title="Refresh data">
          Refresh
        </button>
        <button type="button" className="btn ghost small" onClick={toggleTheme}>
          {theme === "dark" ? "Light Mode" : "Dark Mode"}
        </button>
        <button
          type="button"
          className="user-chip"
          onClick={() => setActivePage("settings")}
          title="Account & Settings"
        >
          <span className="avatar small">{getInitials(user?.name || "Krish Katiyar")}</span>
          <span className="user-chip-name">{user ? user.name : "Guest View"}</span>
        </button>
      </div>
    </header>
  );
}
