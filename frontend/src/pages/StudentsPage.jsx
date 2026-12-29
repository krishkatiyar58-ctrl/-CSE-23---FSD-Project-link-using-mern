import { useCallback, useEffect, useState } from "react";
import { StudentsAPI } from "../api/services";
import { downloadCsvFile } from "../api/client";
import { useApp } from "../context/AppContext";
import { useDebounce } from "../hooks/useDebounce";
import { useModal } from "../hooks/useModal";
import StudentFormModal from "../components/StudentFormModal";
import StudentDetailModal from "../components/StudentDetailModal";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  Modal,
  Pagination,
} from "../components/UI";
import { COURSE_OPTIONS, formatDate, getStatusTone } from "../utils/formatters";

export default function StudentsPage() {
  const { pushToast, refreshKey } = useApp();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [sections, setSections] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sectionFilter, setSectionFilter] = useState("All");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [csvText, setCsvText] = useState("");

  const debouncedSearch = useDebounce(search, 250);
  const formModal = useModal();
  const detailModal = useModal();
  const deleteDialog = useModal();
  const importModal = useModal();

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await StudentsAPI.list({
        page,
        limit: 12,
        search: debouncedSearch,
        course: courseFilter,
        status: statusFilter,
        section: sectionFilter,
        sortBy,
        order,
      });
      setStudents(res.students || []);
      setPagination(res.pagination || null);
      setSections(res.sections || []);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, courseFilter, statusFilter, sectionFilter, sortBy, order, pushToast]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents, refreshKey]);

  async function handleSave(payload) {
    setBusy(true);
    try {
      if (formModal.data?._id) {
        await StudentsAPI.update(formModal.data._id, payload);
        pushToast("Student record updated.");
      } else {
        await StudentsAPI.create(payload);
        pushToast("Student created successfully.");
      }
      formModal.close();
      await loadStudents();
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
      await StudentsAPI.remove(deleteDialog.data._id);
      pushToast(`Deleted ${deleteDialog.data.name}.`);
      deleteDialog.close();
      await loadStudents();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleImport() {
    setBusy(true);
    try {
      const res = await StudentsAPI.importCsv(csvText);
      pushToast(`Imported ${res.importedCount} student(s). ${res.errorCount ? `${res.errorCount} skipped.` : ""}`);
      setCsvText("");
      importModal.close();
      await loadStudents();
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  function toggleSort(field) {
    if (sortBy === field) {
      setOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setOrder("asc");
    }
  }

  return (
    <div className="stack-md">
      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <input
              type="search"
              placeholder="Search name, roll no, email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <select
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Courses</option>
              {COURSE_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Sections</option>
              {sections.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="action-group">
            <button type="button" className="btn secondary small" onClick={() => importModal.open()}>
              Import CSV
            </button>
            <button
              type="button"
              className="btn secondary small"
              onClick={() => downloadCsvFile(StudentsAPI.exportUrl, "students-report.csv")}
            >
              Export CSV
            </button>
            <button type="button" className="btn primary small" onClick={() => formModal.open(null)}>
              + Add Student
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading students..." />
        ) : students.length === 0 ? (
          <EmptyState
            title="No matching students"
            description="Adjust your filters or add a new student record."
            actionLabel="+ Add Student"
            onAction={() => formModal.open(null)}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => toggleSort("rollNumber")}>Roll No</th>
                    <th className="sortable" onClick={() => toggleSort("name")}>Student</th>
                    <th className="sortable" onClick={() => toggleSort("course")}>Course</th>
                    <th>Section</th>
                    <th className="sortable" onClick={() => toggleSort("age")}>Age</th>
                    <th>Status</th>
                    <th className="sortable" onClick={() => toggleSort("enrollmentDate")}>Enrolled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      <td className="mono">{student.rollNumber}</td>
                      <td>
                        <button
                          type="button"
                          className="table-link"
                          onClick={() => detailModal.open(student._id)}
                        >
                          {student.name}
                        </button>
                        <div className="muted-sm">{student.email}</div>
                      </td>
                      <td><Badge tone="info">{student.course}</Badge></td>
                      <td>{student.section}</td>
                      <td>{student.age}</td>
                      <td><Badge tone={getStatusTone(student.status)}>{student.status}</Badge></td>
                      <td>{formatDate(student.enrollmentDate)}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="btn small ghost" onClick={() => detailModal.open(student._id)}>
                            View
                          </button>
                          <button type="button" className="btn small edit" onClick={() => formModal.open(student)}>
                            Edit
                          </button>
                          <button type="button" className="btn small danger-soft" onClick={() => deleteDialog.open(student)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <StudentFormModal
        isOpen={formModal.isOpen}
        student={formModal.data}
        busy={busy}
        onClose={formModal.close}
        onSubmit={handleSave}
      />

      <StudentDetailModal
        isOpen={detailModal.isOpen}
        studentId={detailModal.data}
        onClose={detailModal.close}
        onEdit={(student) => formModal.open(student)}
      />

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Delete Student"
        message={
          deleteDialog.data
            ? `Delete ${deleteDialog.data.name} (${deleteDialog.data.rollNumber}) and all linked attendance, grade, and fee records?`
            : ""
        }
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={deleteDialog.close}
      />

      <Modal
        isOpen={importModal.isOpen}
        title="Bulk Import Students (CSV)"
        subtitle="Header columns: rollNumber,name,email,age,course,section"
        onClose={importModal.close}
        footer={
          <div className="modal-actions">
            <button type="button" className="btn secondary" onClick={importModal.close}>Cancel</button>
            <button type="button" className="btn primary" onClick={handleImport} disabled={busy || !csvText.trim()}>
              {busy ? "Importing..." : "Import Rows"}
            </button>
          </div>
        }
      >
        <textarea
          rows="7"
          className="code-textarea"
          placeholder={"rollNumber,name,email,age,course,section\n25CSE090,Vivaan Mehta,vivaan@campus.edu,20,B.Tech CSE,CSE-23"}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
        />
      </Modal>
    </div>
  );
}
