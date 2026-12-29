import { useCallback, useEffect, useState } from "react";
import { AttendanceAPI, CoursesAPI, StudentsAPI } from "../api/services";
import { downloadCsvFile } from "../api/client";
import { useApp } from "../context/AppContext";
import { Badge, EmptyState, LoadingSpinner, StatCard } from "../components/UI";
import { formatDate, getStatusTone, toInputDate } from "../utils/formatters";

export default function AttendancePage() {
  const { pushToast, refreshKey } = useApp();
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedDate, setSelectedDate] = useState(toInputDate());
  const [sheetStatuses, setSheetStatuses] = useState({});
  const [tab, setTab] = useState("mark");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stuRes, crsRes, attRes, sumRes] = await Promise.all([
        StudentsAPI.list({ limit: 100 }),
        CoursesAPI.list({ limit: 100 }),
        AttendanceAPI.list({ limit: 60 }),
        AttendanceAPI.summary(),
      ]);
      const studentList = stuRes.students || [];
      const courseList = crsRes.courses || [];
      setStudents(studentList);
      setCourses(courseList);
      setRecords(attRes.records || []);
      setSummary(sumRes);
      if (!selectedCourse && courseList.length > 0) {
        setSelectedCourse(courseList[0]._id);
      }
      setSheetStatuses((prev) => {
        const next = { ...prev };
        for (const s of studentList) {
          if (!next[s._id]) next[s._id] = "Present";
        }
        return next;
      });
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [pushToast, selectedCourse]);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshKey]);

  function setAll(status) {
    const next = {};
    for (const s of students) next[s._id] = status;
    setSheetStatuses(next);
  }

  async function handleBulkSave() {
    if (!selectedCourse) {
      return pushToast("Select a course first.", "error");
    }
    setSaving(true);
    try {
      const entries = students.map((s) => ({
        studentId: s._id,
        status: sheetStatuses[s._id] || "Present",
      }));
      const res = await AttendanceAPI.bulkMark({
        courseId: selectedCourse,
        date: selectedDate,
        entries,
      });
      pushToast(res.message);
      await loadAll();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading attendance module..." />;

  return (
    <div className="stack-md">
      <section className="stats-grid cols-4">
        <StatCard label="Overall Rate" value={`${summary?.overall?.percentage ?? 0}%`} tone="primary" />
        <StatCard label="Present + Late" value={(summary?.overall?.present || 0) + (summary?.overall?.late || 0)} tone="success" />
        <StatCard label="Absent Entries" value={summary?.overall?.absent || 0} tone="danger" />
        <StatCard label="Low Attendance (<75%)" value={summary?.lowAttendanceCount || 0} tone="warning" />
      </section>

      <div className="card">
        <div className="toolbar">
          <div className="tabs inline">
            {[
              { id: "mark", label: "Bulk Mark Sheet" },
              { id: "history", label: "Attendance History" },
              { id: "summary", label: "Student Summary" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`tab ${tab === item.id ? "active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => downloadCsvFile(AttendanceAPI.exportUrl, "attendance-report.csv")}
          >
            Export CSV
          </button>
        </div>

        {tab === "mark" && (
          <>
            {students.length === 0 || courses.length === 0 ? (
              <EmptyState
                title="Need students and courses"
                description="Add at least one student and one course before marking attendance."
              />
            ) : (
              <>
                <div className="toolbar compact-top">
                  <div className="filter-group">
                    <select value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}>
                      {courses.map((c) => (
                        <option key={c._id} value={c._id}>{c.code} — {c.title}</option>
                      ))}
                    </select>
                    <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
                  </div>
                  <div className="action-group">
                    <button type="button" className="btn secondary small" onClick={() => setAll("Present")}>All Present</button>
                    <button type="button" className="btn secondary small" onClick={() => setAll("Absent")}>All Absent</button>
                    <button type="button" className="btn primary small" disabled={saving} onClick={handleBulkSave}>
                      {saving ? "Saving..." : "Save Attendance"}
                    </button>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Roll No</th><th>Student</th><th>Section</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {students.map((s) => (
                        <tr key={s._id}>
                          <td className="mono">{s.rollNumber}</td>
                          <td><strong>{s.name}</strong></td>
                          <td>{s.section}</td>
                          <td>
                            <div className="status-toggle-group">
                              {["Present", "Absent", "Late", "Excused"].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  className={`status-pill-btn ${sheetStatuses[s._id] === st ? `selected-${getStatusTone(st)}` : ""}`}
                                  onClick={() => setSheetStatuses((prev) => ({ ...prev, [s._id]: st }))}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}

        {tab === "history" && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Roll No</th><th>Student</th><th>Course</th><th>Status</th></tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr><td colSpan="5" className="empty-cell">No attendance history yet.</td></tr>
                ) : (
                  records.map((r) => (
                    <tr key={r._id}>
                      <td>{formatDate(r.date)}</td>
                      <td className="mono">{r.student?.rollNumber || "—"}</td>
                      <td>{r.student?.name || "—"}</td>
                      <td>{r.course ? r.course.code : "—"}</td>
                      <td><Badge tone={getStatusTone(r.status)}>{r.status}</Badge></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "summary" && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Roll No</th><th>Student</th><th>Present</th><th>Late</th><th>Absent</th><th>Rate</th><th>Standing</th></tr>
              </thead>
              <tbody>
                {(summary?.students || []).map((row) => (
                  <tr key={row.studentId}>
                    <td className="mono">{row.rollNumber}</td>
                    <td><strong>{row.name}</strong></td>
                    <td>{row.present}</td>
                    <td>{row.late}</td>
                    <td>{row.absent}</td>
                    <td><strong>{row.percentage}%</strong></td>
                    <td><Badge tone={getStatusTone(row.standing)}>{row.standing}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
