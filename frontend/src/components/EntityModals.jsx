import { useEffect, useState } from "react";
import { Modal } from "./UI";
import {
  ANNOUNCEMENT_CATEGORIES,
  DEPARTMENT_OPTIONS,
  DESIGNATION_OPTIONS,
  EXAM_TYPES,
  FEE_CATEGORIES,
  PRIORITY_OPTIONS,
  toInputDate,
} from "../utils/formatters";

export function CourseFormModal({ isOpen, course, facultyList = [], busy, onClose, onSubmit }) {
  const [form, setForm] = useState({
    code: "",
    title: "",
    department: "Computer Science",
    credits: 4,
    semester: 3,
    capacity: 60,
    faculty: "",
    description: "",
    syllabusTopics: "",
    status: "Active",
  });

  useEffect(() => {
    if (course) {
      setForm({
        code: course.code || "",
        title: course.title || "",
        department: course.department || "Computer Science",
        credits: course.credits ?? 4,
        semester: course.semester ?? 3,
        capacity: course.capacity ?? 60,
        faculty: course.faculty?._id || course.faculty || "",
        description: course.description || "",
        syllabusTopics: Array.isArray(course.syllabusTopics) ? course.syllabusTopics.join(", ") : "",
        status: course.status || "Active",
      });
    } else {
      setForm({
        code: "",
        title: "",
        department: "Computer Science",
        credits: 4,
        semester: 3,
        capacity: 60,
        faculty: "",
        description: "",
        syllabusTopics: "",
        status: "Active",
      });
    }
  }, [course, isOpen]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      ...form,
      credits: Number(form.credits),
      semester: Number(form.semester),
      capacity: Number(form.capacity),
      syllabusTopics: form.syllabusTopics.split(",").map((t) => t.trim()).filter(Boolean),
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      title={course ? `Edit Course — ${course.code}` : "Add New Course"}
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="course-form" className="btn primary" disabled={busy}>
            {busy ? "Saving..." : course ? "Update Course" : "Create Course"}
          </button>
        </div>
      }
    >
      <form id="course-form" onSubmit={handleSubmit} className="form-grid">
        <label>
          Course Code *
          <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="25VA351" required />
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="Active">Active</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Archived">Archived</option>
          </select>
        </label>
        <label className="span-2">
          Course Title *
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Full Stack Development Workshop-I" required />
        </label>
        <label>
          Department *
          <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
            {DEPARTMENT_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label>
          Assigned Faculty
          <select value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })}>
            <option value="">Unassigned</option>
            {facultyList.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
          </select>
        </label>
        <label>
          Credits
          <input type="number" min="1" max="10" value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} />
        </label>
        <label>
          Semester
          <input type="number" min="1" max="10" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} />
        </label>
        <label>
          Capacity
          <input type="number" min="5" max="500" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
        </label>
        <label className="span-2">
          Syllabus Topics (comma separated)
          <input value={form.syllabusTopics} onChange={(e) => setForm({ ...form, syllabusTopics: e.target.value })} placeholder="Node.js, Express, GraphQL, MongoDB, Docker" />
        </label>
        <label className="span-2">
          Description
          <textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
      </form>
    </Modal>
  );
}

export function FacultyFormModal({ isOpen, member, busy, onClose, onSubmit }) {
  const [form, setForm] = useState({
    employeeId: "",
    name: "",
    email: "",
    phone: "",
    department: "Computer Science",
    designation: "Assistant Professor",
    specialization: "",
    qualification: "M.Tech",
    officeRoom: "",
    experienceYears: 0,
    status: "Active",
  });

  useEffect(() => {
    if (member) {
      setForm({
        employeeId: member.employeeId || "",
        name: member.name || "",
        email: member.email || "",
        phone: member.phone || "",
        department: member.department || "Computer Science",
        designation: member.designation || "Assistant Professor",
        specialization: member.specialization || "",
        qualification: member.qualification || "M.Tech",
        officeRoom: member.officeRoom || "",
        experienceYears: member.experienceYears ?? 0,
        status: member.status || "Active",
      });
    } else {
      setForm({
        employeeId: "",
        name: "",
        email: "",
        phone: "",
        department: "Computer Science",
        designation: "Assistant Professor",
        specialization: "",
        qualification: "M.Tech",
        officeRoom: "",
        experienceYears: 0,
        status: "Active",
      });
    }
  }, [member, isOpen]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({ ...form, experienceYears: Number(form.experienceYears || 0) });
  }

  return (
    <Modal
      isOpen={isOpen}
      title={member ? `Edit Faculty — ${member.employeeId}` : "Add Faculty Member"}
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="faculty-form" className="btn primary" disabled={busy}>
            {busy ? "Saving..." : member ? "Save Changes" : "Add Faculty"}
          </button>
        </div>
      }
    >
      <form id="faculty-form" onSubmit={handleSubmit} className="form-grid">
        <label>
          Employee ID *
          <input value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} placeholder="FAC-105" required />
        </label>
        <label>
          Full Name *
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </label>
        <label>
          Email *
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </label>
        <label>
          Phone
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        <label>
          Department *
          <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
            {DEPARTMENT_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label>
          Designation
          <select value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })}>
            {DESIGNATION_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label>
          Qualification
          <input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
        </label>
        <label>
          Experience (Years)
          <input type="number" min="0" max="60" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
        </label>
        <label>
          Office Room
          <input value={form.officeRoom} onChange={(e) => setForm({ ...form, officeRoom: e.target.value })} placeholder="Block A - 204" />
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </label>
        <label className="span-2">
          Specialization
          <input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Cloud Computing, MERN Stack, AI" />
        </label>
      </form>
    </Modal>
  );
}

export function GradeFormModal({ isOpen, students = [], courses = [], busy, onClose, onSubmit }) {
  const [form, setForm] = useState({
    studentId: "",
    courseId: "",
    examType: "Midterm",
    score: "",
    maxScore: 100,
    semester: 3,
    remarks: "",
  });

  useEffect(() => {
    if (isOpen) {
      setForm({
        studentId: students[0]?._id || "",
        courseId: courses[0]?._id || "",
        examType: "Midterm",
        score: "",
        maxScore: 100,
        semester: 3,
        remarks: "",
      });
    }
  }, [isOpen, students, courses]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      ...form,
      score: Number(form.score),
      maxScore: Number(form.maxScore),
      semester: Number(form.semester),
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      title="Record Assessment Grade"
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="grade-form" className="btn primary" disabled={busy}>
            {busy ? "Saving..." : "Save Grade"}
          </button>
        </div>
      }
    >
      <form id="grade-form" onSubmit={handleSubmit} className="form-grid">
        <label className="span-2">
          Student *
          <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required>
            <option value="">Select student...</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>{s.rollNumber} — {s.name}</option>
            ))}
          </select>
        </label>
        <label className="span-2">
          Course *
          <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} required>
            <option value="">Select course...</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>{c.code} — {c.title}</option>
            ))}
          </select>
        </label>
        <label>
          Exam Type
          <select value={form.examType} onChange={(e) => setForm({ ...form, examType: e.target.value })}>
            {EXAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>
          Semester
          <input type="number" min="1" max="10" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} />
        </label>
        <label>
          Score *
          <input type="number" min="0" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} required />
        </label>
        <label>
          Max Score *
          <input type="number" min="1" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: e.target.value })} required />
        </label>
        <label className="span-2">
          Remarks
          <input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional feedback" />
        </label>
      </form>
    </Modal>
  );
}

export function FeeFormModal({ isOpen, students = [], busy, onClose, onSubmit }) {
  const [form, setForm] = useState({
    studentId: "",
    title: "Semester Tuition Fee",
    category: "Tuition",
    amount: "",
    dueDate: toInputDate(new Date(Date.now() + 14 * 86400000)),
    initialPayment: "",
    paymentMethod: "UPI",
    notes: "",
  });

  useEffect(() => {
    if (isOpen) {
      setForm({
        studentId: students[0]?._id || "",
        title: "Semester Tuition Fee",
        category: "Tuition",
        amount: "",
        dueDate: toInputDate(new Date(Date.now() + 14 * 86400000)),
        initialPayment: "",
        paymentMethod: "UPI",
        notes: "",
      });
    }
  }, [isOpen, students]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      ...form,
      amount: Number(form.amount),
      initialPayment: form.initialPayment ? Number(form.initialPayment) : 0,
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      title="Create Fee Invoice"
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="fee-form" className="btn primary" disabled={busy}>
            {busy ? "Creating..." : "Create Invoice"}
          </button>
        </div>
      }
    >
      <form id="fee-form" onSubmit={handleSubmit} className="form-grid">
        <label className="span-2">
          Student *
          <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required>
            <option value="">Select student...</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>{s.rollNumber} — {s.name}</option>
            ))}
          </select>
        </label>
        <label className="span-2">
          Invoice Title *
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </label>
        <label>
          Category
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {FEE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>
          Amount (INR) *
          <input type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        </label>
        <label>
          Due Date *
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
        </label>
        <label>
          Initial Payment
          <input type="number" min="0" value={form.initialPayment} onChange={(e) => setForm({ ...form, initialPayment: e.target.value })} placeholder="0" />
        </label>
      </form>
    </Modal>
  );
}

export function PaymentModal({ isOpen, invoice, busy, onClose, onSubmit }) {
  const remaining = invoice ? Math.max(0, invoice.amount - invoice.paidAmount) : 0;
  const [form, setForm] = useState({ amount: "", method: "UPI", reference: "", note: "" });

  useEffect(() => {
    if (invoice) {
      setForm({ amount: String(remaining), method: "UPI", reference: "", note: "" });
    }
  }, [invoice, remaining]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({ ...form, amount: Number(form.amount) });
  }

  return (
    <Modal
      isOpen={isOpen}
      title={invoice ? `Record Payment — ${invoice.invoiceNumber}` : "Record Payment"}
      subtitle={invoice ? `Remaining balance: ₹${remaining}` : ""}
      width="sm"
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="payment-form" className="btn primary" disabled={busy}>
            {busy ? "Recording..." : "Submit Payment"}
          </button>
        </div>
      }
    >
      <form id="payment-form" onSubmit={handleSubmit} className="form-stack">
        <label>
          Amount (INR) *
          <input type="number" min="1" max={remaining || undefined} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        </label>
        <label>
          Payment Method
          <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cash">Cash</option>
            <option value="Cheque">Cheque</option>
          </select>
        </label>
        <label>
          Transaction Reference
          <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="UPI / NEFT Ref #" />
        </label>
        <label>
          Note
          <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Optional receipt note" />
        </label>
      </form>
    </Modal>
  );
}

export function AnnouncementFormModal({ isOpen, announcement, busy, onClose, onSubmit }) {
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "Notice",
    priority: "Normal",
    audience: "All",
    author: "Admin",
    pinned: false,
  });

  useEffect(() => {
    if (announcement) {
      setForm({
        title: announcement.title || "",
        content: announcement.content || "",
        category: announcement.category || "Notice",
        priority: announcement.priority || "Normal",
        audience: announcement.audience || "All",
        author: announcement.author || "Admin",
        pinned: Boolean(announcement.pinned),
      });
    } else {
      setForm({
        title: "",
        content: "",
        category: "Notice",
        priority: "Normal",
        audience: "All",
        author: "Admin",
        pinned: false,
      });
    }
  }, [announcement, isOpen]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <Modal
      isOpen={isOpen}
      title={announcement ? "Edit Announcement" : "Publish Announcement"}
      onClose={onClose}
      footer={
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="announcement-form" className="btn primary" disabled={busy}>
            {busy ? "Publishing..." : announcement ? "Update" : "Publish"}
          </button>
        </div>
      }
    >
      <form id="announcement-form" onSubmit={handleSubmit} className="form-grid">
        <label className="span-2">
          Title *
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </label>
        <label>
          Category
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {ANNOUNCEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>
          Priority
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label>
          Audience
          <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
            <option value="All">All</option>
            <option value="Students">Students</option>
            <option value="Faculty">Faculty</option>
            <option value="CSE-23">CSE-23</option>
            <option value="B.Tech CSE">B.Tech CSE</option>
          </select>
        </label>
        <label>
          Author
          <input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
        </label>
        <label className="span-2">
          Content *
          <textarea rows="4" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
        </label>
        <label className="checkbox-row span-2">
          <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
          <span>Pin announcement to the Dashboard</span>
        </label>
      </form>
    </Modal>
  );
}
