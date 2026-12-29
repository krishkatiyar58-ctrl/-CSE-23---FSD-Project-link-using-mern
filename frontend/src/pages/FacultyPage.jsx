import { useCallback, useEffect, useState } from "react";
import { FacultyAPI } from "../api/services";
import { useApp } from "../context/AppContext";
import { useDebounce } from "../hooks/useDebounce";
import { useModal } from "../hooks/useModal";
import { FacultyFormModal } from "../components/EntityModals";
import { Badge, ConfirmDialog, EmptyState, LoadingSpinner } from "../components/UI";
import { getInitials, getStatusTone } from "../utils/formatters";

export default function FacultyPage() {
  const { pushToast, refreshKey } = useApp();
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search, 250);
  const formModal = useModal();
  const deleteDialog = useModal();

  const loadFaculty = useCallback(async () => {
    setLoading(true);
    try {
      const res = await FacultyAPI.list({ search: debouncedSearch, department });
      setFaculty(res.faculty || []);
      setDepartments(res.departments || []);
    } catch (err) {
      pushToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, pushToast]);

  useEffect(() => {
    loadFaculty();
  }, [loadFaculty, refreshKey]);

  async function handleSave(payload) {
    setBusy(true);
    try {
      if (formModal.data?._id) {
        await FacultyAPI.update(formModal.data._id, payload);
        pushToast("Faculty profile updated.");
      } else {
        await FacultyAPI.create(payload);
        pushToast("Faculty member added.");
      }
      formModal.close();
      await loadFaculty();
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
      await FacultyAPI.remove(deleteDialog.data._id);
      pushToast(`Removed ${deleteDialog.data.name}.`);
      deleteDialog.close();
      await loadFaculty();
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
              placeholder="Search name, ID, specialization..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="All">All Departments</option>
              {departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <button type="button" className="btn primary small" onClick={() => formModal.open(null)}>
            + Add Faculty
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading faculty directory..." />
        ) : faculty.length === 0 ? (
          <EmptyState
            title="No faculty records"
            description="Add faculty members to assign courses and departments."
            actionLabel="+ Add Faculty"
            onAction={() => formModal.open(null)}
          />
        ) : (
          <div className="entity-grid">
            {faculty.map((member) => (
              <article key={member._id} className="entity-card">
                <div className="faculty-head">
                  <div className="avatar">{getInitials(member.name)}</div>
                  <div>
                    <h3>{member.name}</h3>
                    <div className="muted-sm">{member.designation}</div>
                  </div>
                </div>
                <div className="entity-card-top">
                  <span className="mono">{member.employeeId}</span>
                  <Badge tone={getStatusTone(member.status)}>{member.status}</Badge>
                </div>
                <div className="detail-mini">
                  <div>Department: <strong>{member.department}</strong></div>
                  <div>Specialization: <strong>{member.specialization || "—"}</strong></div>
                  <div>Qualification: <strong>{member.qualification}</strong> ({member.experienceYears} yrs)</div>
                  <div>Office: <strong>{member.officeRoom || "—"}</strong></div>
                  <div className="muted-sm">{member.email}</div>
                </div>
                <div className="entity-actions">
                  <button type="button" className="btn small edit" onClick={() => formModal.open(member)}>Edit</button>
                  <button type="button" className="btn small danger-soft" onClick={() => deleteDialog.open(member)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <FacultyFormModal
        isOpen={formModal.isOpen}
        member={formModal.data}
        busy={busy}
        onClose={formModal.close}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Remove Faculty Member"
        message={deleteDialog.data ? `Remove ${deleteDialog.data.name} (${deleteDialog.data.employeeId})?` : ""}
        confirmLabel="Remove"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={deleteDialog.close}
      />
    </div>
  );
}
