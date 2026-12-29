import { useEffect, useState } from "react";
import { AnalyticsAPI } from "../api/services";
import { useApp } from "../context/AppContext";
import { BarChart, DonutChart, SparklineTrend } from "../components/Charts";
import { Badge, EmptyState, LoadingSpinner, StatCard } from "../components/UI";
import { formatCurrency, formatDateTime, getStatusTone } from "../utils/formatters";

export default function DashboardPage() {
  const { refreshKey, setActivePage, dbHealth } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    AnalyticsAPI.dashboard()
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) {
    return <LoadingSpinner label="Loading campus analytics..." />;
  }

  if (error) {
    return (
      <div className="card">
        <EmptyState
          title={dbHealth.db === "connected" ? "Unable to load dashboard" : "MongoDB Not Connected"}
          description={error}
          actionLabel="Open Settings"
          onAction={() => setActivePage("settings")}
        />
      </div>
    );
  }

  const { kpis, charts, pinnedAnnouncements = [], recentLogs = [] } = data;

  return (
    <div className="stack-lg">
      <section className="stats-grid cols-4">
        <StatCard
          label="Total Students"
          value={kpis.totalStudents}
          hint={`${kpis.activeStudents} active • Avg age ${kpis.averageAge}`}
          tone="primary"
        />
        <StatCard
          label="Attendance Rate"
          value={`${kpis.attendanceRate}%`}
          hint={`${kpis.totalCourses} active courses`}
          tone="success"
        />
        <StatCard
          label="Average GPA"
          value={`${kpis.averageGpa} / 10`}
          hint={`${kpis.totalFaculty} faculty members`}
          tone="info"
        />
        <StatCard
          label="Fee Collection"
          value={`${kpis.feeCollectionRate}%`}
          hint={`${formatCurrency(kpis.totalPending)} pending (${kpis.overdueCount} overdue)`}
          tone={kpis.overdueCount > 0 ? "danger" : "warning"}
        />
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Enrollment Trend (6 Months)</h3>
            <button type="button" className="link-btn" onClick={() => setActivePage("students")}>
              View Students →
            </button>
          </div>
          <SparklineTrend data={charts.enrollmentTrend} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Students by Course</h3>
          </div>
          <BarChart data={charts.courseBreakdown} />
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Attendance Breakdown</h3>
            <button type="button" className="link-btn" onClick={() => setActivePage("attendance")}>
              Mark Attendance →
            </button>
          </div>
          <DonutChart data={charts.attendanceBreakdown} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Grade Distribution</h3>
            <button type="button" className="link-btn" onClick={() => setActivePage("grades")}>
              Open Grades →
            </button>
          </div>
          <BarChart data={charts.gradeDistribution} />
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Pinned Announcements</h3>
            <button type="button" className="link-btn" onClick={() => setActivePage("announcements")}>
              See All →
            </button>
          </div>
          {pinnedAnnouncements.length === 0 ? (
            <EmptyState
              title="No pinned notices"
              description="Pin an important announcement to highlight it here."
            />
          ) : (
            <div className="notice-list">
              {pinnedAnnouncements.map((item) => (
                <article key={item._id} className="notice-item">
                  <div className="notice-top">
                    <Badge tone={getStatusTone(item.priority)}>{item.priority}</Badge>
                    <span className="muted-sm">{item.category}</span>
                  </div>
                  <h4>{item.title}</h4>
                  <p>{item.content}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Recent Activity</h3>
            <button type="button" className="link-btn" onClick={() => setActivePage("audit")}>
              Audit Logs →
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <EmptyState
              title="No activity yet"
              description="Actions like creating students or recording payments appear here."
            />
          ) : (
            <ul className="activity-list">
              {recentLogs.map((log) => (
                <li key={log._id} className="activity-item">
                  <Badge tone="info">{log.action}</Badge>
                  <div>
                    <div className="activity-summary">{log.summary}</div>
                    <div className="muted-sm">
                      {log.actor} • {formatDateTime(log.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
