import { useEffect, useState } from "react";
import { Modal } from "./UI";
import { COURSE_OPTIONS, DEPARTMENT_OPTIONS, toInputDate } from "../utils/formatters";

const EMPTY_STUDENT = {
  rollNumber: "",
  name: "",
  email: "",
  phone: "",
  gender: "Prefer not to say",
  dateOfBirth: "",
  age: "",
  course: "B.Tech CSE",
  department: "Computer Science",
  semester: 3,
  section: "CSE-23",
  status: "Active",
  address: { street: "", city: "", state: "", postalCode: "" },
  guardian: { name: "", relation: "Parent", phone: "" },
  notes: "",
};

export default function StudentFormModal({ isOpen, student, busy, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_STUDENT);

  useEffect(() => {
    if (student) {
      setForm({
        rollNumber: student.rollNumber || "",
        name: student.name || "",
        email: student.email || "",
        phone: student.phone || "",
        gender: student.gender || "Prefer not to say",
        dateOfBirth: student.dateOfBirth ? toInputDate(student.dateOfBirth) : "",
        age: String(student.age ?? ""),
        course: student.course || "B.Tech CSE",
        department: student.department || "Computer Science",
        semester: student.semester || 3,
        section: student.section || "CSE-23",
        status: student.status || "Active",
        address: {
          street: student.address?.street || "",
          city: student.address?.city || "",
          state: student.address?.state || "",
          postalCode: student.address?.postalCode || "",
        },
        guardian: {
          name: student.guardian?.name || "",
          relation: student.guardian?.relation || "Parent",
          phone: student.guardian?.phone || "",
        },
        notes: student.notes || "",
      });
    } else {
      setForm(EMPTY_STUDENT);
    }
  }, [student, isOpen]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setNested(group, key, value) {
    setForm((prev) => ({
      ...prev,
      [group]: { ...prev[group], [key]: value },
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      ...form,
      age: Number(form.age),
      semester: Number(form.semester),
      dateOfBirth: form.dateOfBirth || null,
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      title={student ? `Edit Student — ${student.rollNumber}` : "Add New Student"}
      subtitle="Complete academic and contact details persisted in MongoDB."
      width="lg"
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="student-modal-form" className="btn primary" disabled={busy}>
            {busy ? "Saving..." : student ? "Save Changes" : "Create Student"}
          </button>
        </div>
      }
    >
      <form id="student-modal-form" onSubmit={handleSubmit} className="form-grid">
        <label>
          Roll Number *
          <input
            value={form.rollNumber}
            onChange={(e) => setField("rollNumber", e.target.value)}
            placeholder="25CSE001"
            required
          />
        </label>
        <label>
          Full Name *
          <input
            value={form.name}
            onChange={(e) => setField("name", e.target.value)}
            placeholder="Ananya Sharma"
            required
          />
        </label>
        <label>
          Email *
          <input
            type="email"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            placeholder="ananya@campus.edu"
            required
          />
        </label>
        <label>
          Phone
          <input
            value={form.phone}
            onChange={(e) => setField("phone", e.target.value)}
            placeholder="+91-9876543210"
          />
        </label>
        <label>
          Age *
          <input
            type="number"
            min="15"
            max="100"
            value={form.age}
            onChange={(e) => setField("age", e.target.value)}
            required
          />
        </label>
        <label>
          Gender
          <select value={form.gender} onChange={(e) => setField("gender", e.target.value)}>
            <option value="Prefer not to say">Prefer not to say</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label>
          Course *
          <select value={form.course} onChange={(e) => setField("course", e.target.value)}>
            {COURSE_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Department
          <select value={form.department} onChange={(e) => setField("department", e.target.value)}>
            {DEPARTMENT_OPTIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Semester
          <input
            type="number"
            min="1"
            max="10"
            value={form.semester}
            onChange={(e) => setField("semester", e.target.value)}
          />
        </label>
        <label>
          Section
          <input
            value={form.section}
            onChange={(e) => setField("section", e.target.value)}
            placeholder="CSE-23"
          />
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => setField("status", e.target.value)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Graduated">Graduated</option>
            <option value="Suspended">Suspended</option>
          </select>
        </label>
        <label>
          Date of Birth
          <input
            type="date"
            value={form.dateOfBirth}
            onChange={(e) => setField("dateOfBirth", e.target.value)}
          />
        </label>
        <label>
          City
          <input
            value={form.address.city}
            onChange={(e) => setNested("address", "city", e.target.value)}
            placeholder="Noida"
          />
        </label>
        <label>
          State
          <input
            value={form.address.state}
            onChange={(e) => setNested("address", "state", e.target.value)}
            placeholder="Uttar Pradesh"
          />
        </label>
        <label>
          Guardian Name
          <input
            value={form.guardian.name}
            onChange={(e) => setNested("guardian", "name", e.target.value)}
            placeholder="Parent / Guardian"
          />
        </label>
        <label>
          Guardian Phone
          <input
            value={form.guardian.phone}
            onChange={(e) => setNested("guardian", "phone", e.target.value)}
            placeholder="+91-9800000000"
          />
        </label>
        <label className="span-2">
          Notes
          <textarea
            rows="2"
            value={form.notes}
            onChange={(e) => setField("notes", e.target.value)}
            placeholder="Optional academic or administrative notes..."
          />
        </label>
      </form>
    </Modal>
  );
}
