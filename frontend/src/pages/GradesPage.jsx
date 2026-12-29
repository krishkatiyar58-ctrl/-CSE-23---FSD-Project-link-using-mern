import { useCallback, useEffect, useState } from "react";
import { CoursesAPI, GradesAPI, StudentsAPI } from "../api/services";
import { downloadCsvFile } from "../api/client";
import { useApp } from "../context/AppContext";
import { useModal } from "../hooks/useModal";
import { BarChart } from "../components/Charts";
import { GradeFormModal } from "../components/EntityModals";
import { Badge, ConfirmDialog, EmptyState, LoadingSpinner, StatCard } from "../components/UI";
import { EXAM_TYPES } from "../utils/formatters";

export default function GradesPage() {
  const { pushToast, refreshKey } = useApp();
  const [grades, setGrades] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [average, setAverage] = useState({ percentage: 0, gpa: 0, letter: "N/A" });
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [examFilter, setExamFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const formModal = useModal();
  const deleteDialog = useModal();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, sRes, cRes] = await Promise.all([
        GradesAPI.list({ examType: examFilter, limit: 80 }),
        StudentsAPI.list({ limit: 100 }),
        CoursesAPI.list({ limit: 100 }),
      ]);
      setGrades(gRes.grades || []);
      setDistribution(gRes.distribution || []);
      setAverage(gRes.average || { percentage: 0, gpa: 0, letter: "N/A" });
      setStudents(sRes.students || []);
      setCourses(cRes.courses || []);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [examFilter, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  async function handleSave(payload) {
    setBusy(true);
    try {
      await GradesAPI.create(payload);
      pushToast("Grade recorded successfully.");
      formModal.close();
      await loadData();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deleteDialog.data) return;
    setBusy(true);
    try {
      await GradesAPI.remove(deleteDialog.data._id);
      pushToast("Grade deleted.");
      deleteDialog.close();
      await loadData();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-md">
      <section className="stats-grid cols-3">
        <StatCard label="Average Percentage" value={`${average.percentage}%`} tone="primary" />
        <StatCard label="Weighted GPA" value={`${average.gpa} / 10`} tone="info" />
        <StatCard label="Overall Grade" value={average.letter} hint={average.label || ""} tone="success" />
      </section>

      <div className="card">
        <h3>Grade Distribution</h3>
        <BarChart data={distribution} height={160} emptyText="Record grades to see the distribution chart." />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)}>
              <option value="All">All Exam Types</option>
              {EXAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="action-group">
            <button
              type="button"
              className="btn secondary small"
              onClick={() => downloadCsvFile(GradesAPI.exportUrl, "grades-report.csv")}
            >
              Export CSV
            </button>
            <button type="button" className="btn primary small" onClick={() => formModal.open()}>
              + Record Grade
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading grades..." />
        ) : grades.length === 0 ? (
          <EmptyState
            title="No grades recorded"
            description="Record assessment scores to calculate weighted GPA automatically."
            actionLabel="+ Record Grade"
            onAction={() => formModal.open()}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Roll No</th><th>Student</th><th>Course</th><th>Exam</th><th>Score</th><th>%</th><th>Grade</th><th>Action</th></tr>
              </thead>
              <tbody>
                {grades.map((g) => (
                  <tr key={g._id}>
                    <td className="mono">{g.student?.rollNumber || "—"}</td>
                    <td><strong>{g.student?.name || "—"}</strong></td>
                    <td>{g.course ? `${g.course.code} — ${g.course.title}` : "—"}</td>
                    <td>{g.examType}</td>
                    <td>{g.score} / {g.maxScore}</td>
                    <td>{g.percentage}%</td>
                    <td><Badge tone={g.gradeLetter === "F" ? "danger" : "success"}>{g.gradeLetter}</Badge></td>
                    <td>
                      <button type="button" className="btn small danger-soft" onClick={() => deleteDialog.open(g)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <GradeFormModal
        isOpen={formModal.isOpen}
        students={students}
        courses={courses}
        busy={busy}
        onClose={formModal.close}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Delete Grade"
        message="Remove this grade record permanently?"
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={deleteDialog.close}
      />
    </div>
  );
}
