import { useCallback, useEffect, useState } from "react";
import { CoursesAPI, FacultyAPI } from "../api/services";
import { useApp } from "../context/AppContext";
import { useDebounce } from "../hooks/useDebounce";
import { useModal } from "../hooks/useModal";
import { CourseFormModal } from "../components/EntityModals";
import { Badge, ConfirmDialog, EmptyState, LoadingSpinner } from "../components/UI";
import { getStatusTone } from "../utils/formatters";

export default function CoursesPage() {
  const { pushToast, refreshKey } = useApp();
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search, 250);
  const formModal = useModal();
  const deleteDialog = useModal();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, facultyRes] = await Promise.all([
        CoursesAPI.list({ search: debouncedSearch, department }),
        FacultyAPI.list({ limit: 100 }),
      ]);
      setCourses(courseRes.courses || []);
      setDepartments(courseRes.departments || []);
      setFacultyList(facultyRes.faculty || []);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  async function handleSave(payload) {
    setBusy(true);
    try {
      if (formModal.data?._id) {
        await CoursesAPI.update(formModal.data._id, payload);
        pushToast("Course updated.");
      } else {
        await CoursesAPI.create(payload);
        pushToast("Course created.");
      }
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
      await CoursesAPI.remove(deleteDialog.data._id);
      pushToast(`Deleted course ${deleteDialog.data.code}.`);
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
      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <input
              type="search"
              placeholder="Search code, title, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="All">All Departments</option>
              {departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <button type="button" className="btn primary small" onClick={() => formModal.open(null)}>
            + Add Course
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading courses..." />
        ) : courses.length === 0 ? (
          <EmptyState
            title="No courses found"
            description="Create a course to organize syllabus topics, faculty, and attendance."
            actionLabel="+ Add Course"
            onAction={() => formModal.open(null)}
          />
        ) : (
          <div className="entity-grid">
            {courses.map((course) => (
              <article key={course._id} className="entity-card">
                <div className="entity-card-top">
                  <span className="mono code-pill">{course.code}</span>
                  <Badge tone={getStatusTone(course.status)}>{course.status}</Badge>
                </div>
                <h3>{course.title}</h3>
                <p className="muted-sm">{course.department} • Sem {course.semester} • {course.credits} Credits</p>
                {course.description && <p className="entity-desc">{course.description}</p>}
                <div className="entity-meta">
                  <span>Faculty: <strong>{course.faculty?.name || "Unassigned"}</strong></span>
                  <span>Capacity: <strong>{course.capacity}</strong></span>
                </div>
                {course.syllabusTopics?.length > 0 && (
                  <div className="tag-list">
                    {course.syllabusTopics.slice(0, 5).map((topic) => (
                      <span key={topic} className="tag">{topic}</span>
                    ))}
                  </div>
                )}
                <div className="entity-actions">
                  <button type="button" className="btn small edit" onClick={() => formModal.open(course)}>Edit</button>
                  <button type="button" className="btn small danger-soft" onClick={() => deleteDialog.open(course)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <CourseFormModal
        isOpen={formModal.isOpen}
        course={formModal.data}
        facultyList={facultyList}
        busy={busy}
        onClose={formModal.close}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Delete Course"
        message={deleteDialog.data ? `Delete ${deleteDialog.data.code} — ${deleteDialog.data.title}?` : ""}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={deleteDialog.close}
      />
    </div>
  );
}
