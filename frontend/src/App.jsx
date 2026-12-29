import { AppProvider, useApp } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import { ToastContainer } from "./components/UI";
import DashboardPage from "./pages/DashboardPage";
import StudentsPage from "./pages/StudentsPage";
import CoursesPage from "./pages/CoursesPage";
import FacultyPage from "./pages/FacultyPage";
import AttendancePage from "./pages/AttendancePage";
import GradesPage from "./pages/GradesPage";
import FeesPage from "./pages/FeesPage";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import ReportsPage from "./pages/ReportsPage";
import AuditLogsPage from "./pages/AuditLogsPage";
import SettingsPage from "./pages/SettingsPage";

const PAGE_COMPONENTS = {
  dashboard: DashboardPage,
  students: StudentsPage,
  courses: CoursesPage,
  faculty: FacultyPage,
  attendance: AttendancePage,
  grades: GradesPage,
  fees: FeesPage,
  announcements: AnnouncementsPage,
  reports: ReportsPage,
  audit: AuditLogsPage,
  settings: SettingsPage,
};

function Shell() {
  const { activePage, toasts, dismissToast, dbHealth } = useApp();
  const ActiveComponent = PAGE_COMPONENTS[activePage] || DashboardPage;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <Topbar />
        <main className="app-content">
          {dbHealth.db === "demo" && (
            <div className="demo-banner" role="note">
              <strong>Demo Mode (In-Memory):</strong> Showing live interactive sample data. Add <code>MONGO_URI</code> in Vercel Environment Variables to switch to persistent MongoDB storage.
            </div>
          )}
          <ActiveComponent />
        </main>
        <footer className="app-footer">
          CampusSMS v2.0 • Built by <strong>Krish Katiyar</strong> (CSE-23) • FSD Workshop-I (25VA351)
        </footer>
      </div>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
