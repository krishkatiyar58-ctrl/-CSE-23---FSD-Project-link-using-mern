import { useEffect, useState } from "react";
import { StudentsAPI } from "../api/services";
import { Badge, LoadingSpinner, Modal } from "./UI";
import { formatCurrency, formatDate, getStatusTone } from "../utils/formatters";

export default function StudentDetailModal({ isOpen, studentId, onClose, onEdit }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    if (!isOpen || !studentId) return;
    setLoading(true);
    setError("");
    setTab("overview");
    StudentsAPI.profile(studentId)
      .then((data) => setProfile(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isOpen, studentId]);

  const student = profile?.student;

  return (
    <Modal
      isOpen={isOpen}
      title={student ? student.name : "Student Profile"}
      subtitle={student ? `${student.rollNumber} • ${student.course} (${student.section})` : ""}
      width="lg"
      onClose={onClose}
      footer={
        student ? (
          <div className="modal-actions">
            <button type="button" className="btn secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                onClose();
                onEdit(student);
              }}
            >
              Edit Student
            </button>
          </div>
        ) : null
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading student profile..." />
      ) : error ? (
        <div className="inline-error">{error}</div>
      ) : profile ? (
        <>
          <div className="mini-kpi-row">
            <div className="mini-kpi">
              <span>Attendance</span>
              <strong>{profile.attendanceSummary.percentage}%</strong>
              <Badge tone={getStatusTone(profile.attendanceSummary.standing)}>
                {profile.attendanceSummary.standing}
              </Badge>
            </div>
            <div className="mini-kpi">
              <span>Weighted GPA</span>
              <strong>{profile.academicSummary.gpa} / 10</strong>
              <Badge tone="info">{profile.academicSummary.letter}</Badge>
            </div>
            <div className="mini-kpi">
              <span>Fee Balance</span>
              <strong>{formatCurrency(profile.feeSummary.balance)}</strong>
              <Badge tone={profile.feeSummary.balance === 0 ? "success" : "warning"}>
                {profile.feeSummary.balance === 0 ? "Cleared" : "Due"}
              </Badge>
            </div>
          </div>

          <div className="tabs">
            {["overview", "attendance", "grades", "fees"].map((item) => (
              <button
                key={item}
                type="button"
                className={`tab ${tab === item ? "active" : ""}`}
                onClick={() => setTab(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="detail-grid">
              <div><span>Email</span><strong>{student.email}</strong></div>
              <div><span>Phone</span><strong>{student.phone || "—"}</strong></div>
              <div><span>Department</span><strong>{student.department}</strong></div>
              <div><span>Semester</span><strong>Semester {student.semester}</strong></div>
              <div><span>Age / Gender</span><strong>{student.age} / {student.gender}</strong></div>
              <div><span>Status</span><Badge tone={getStatusTone(student.status)}>{student.status}</Badge></div>
              <div><span>Enrolled</span><strong>{formatDate(student.enrollmentDate)}</strong></div>
              <div><span>City / State</span><strong>{[student.address?.city, student.address?.state].filter(Boolean).join(", ") || "—"}</strong></div>
              <div><span>Guardian</span><strong>{student.guardian?.name || "—"} {student.guardian?.phone ? `(${student.guardian.phone})` : ""}</strong></div>
              <div><span>Academic Standing</span><strong>{profile.academicSummary.standing}</strong></div>
            </div>
          )}

          {tab === "attendance" && (
            <div className="table-wrap compact">
              <table>
                <thead>
                  <tr><th>Date</th><th>Course</th><th>Status</th><th>Remarks</th></tr>
                </thead>
                <tbody>
                  {profile.recentAttendance.length === 0 ? (
                    <tr><td colSpan="4" className="empty-cell">No attendance records yet.</td></tr>
                  ) : (
                    profile.recentAttendance.map((rec) => (
                      <tr key={rec._id}>
                        <td>{formatDate(rec.date)}</td>
                        <td>{rec.course?.code || "—"}</td>
                        <td><Badge tone={getStatusTone(rec.status)}>{rec.status}</Badge></td>
                        <td>{rec.remarks || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "grades" && (
            <div className="table-wrap compact">
              <table>
                <thead>
                  <tr><th>Course</th><th>Exam</th><th>Score</th><th>%</th><th>Grade</th></tr>
                </thead>
                <tbody>
                  {profile.grades.length === 0 ? (
                    <tr><td colSpan="5" className="empty-cell">No grades recorded yet.</td></tr>
                  ) : (
                    profile.grades.map((g) => (
                      <tr key={g._id}>
                        <td>{g.course ? `${g.course.code} — ${g.course.title}` : "—"}</td>
                        <td>{g.examType}</td>
                        <td>{g.score}/{g.maxScore}</td>
                        <td>{g.percentage}%</td>
                        <td><Badge tone="info">{g.gradeLetter}</Badge></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "fees" && (
            <div className="table-wrap compact">
              <table>
                <thead>
                  <tr><th>Invoice</th><th>Title</th><th>Amount</th><th>Paid</th><th>Due</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {profile.fees.length === 0 ? (
                    <tr><td colSpan="6" className="empty-cell">No invoices found.</td></tr>
                  ) : (
                    profile.fees.map((f) => (
                      <tr key={f._id}>
                        <td className="mono">{f.invoiceNumber}</td>
                        <td>{f.title}</td>
                        <td>{formatCurrency(f.amount)}</td>
                        <td>{formatCurrency(f.paidAmount)}</td>
                        <td>{formatDate(f.dueDate)}</td>
                        <td><Badge tone={getStatusTone(f.status)}>{f.status}</Badge></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </Modal>
  );
}
