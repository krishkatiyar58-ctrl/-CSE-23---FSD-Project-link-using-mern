export function formatDate(value, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function getInitials(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function toInputDate(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function getStatusTone(status) {
  const map = {
    Active: "success",
    Present: "success",
    Paid: "success",
    Good: "success",
    Graduated: "info",
    Excused: "info",
    Upcoming: "info",
    Late: "warning",
    Partial: "warning",
    Pending: "warning",
    "On Leave": "warning",
    Satisfactory: "warning",
    Warning: "warning",
    High: "warning",
    Absent: "danger",
    Overdue: "danger",
    Suspended: "danger",
    Critical: "danger",
    Urgent: "danger",
    Inactive: "neutral",
    Archived: "neutral",
    Low: "neutral",
    Normal: "info",
  };
  return map[status] || "neutral";
}

export const COURSE_OPTIONS = [
  "B.Tech CSE",
  "B.Tech IT",
  "B.Tech AI/ML",
  "BCA",
  "MCA",
];

export const DEPARTMENT_OPTIONS = [
  "Computer Science",
  "Information Technology",
  "AI & Data Science",
  "Computer Applications",
  "Electronics & Comm.",
];

export const DESIGNATION_OPTIONS = [
  "Head of Department",
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
  "Lab Instructor",
];

export const EXAM_TYPES = ["Quiz", "Assignment", "Lab", "Midterm", "Final"];
export const FEE_CATEGORIES = ["Tuition", "Hostel", "Transport", "Exam", "Library", "Other"];
export const ANNOUNCEMENT_CATEGORIES = ["Academic", "Exam", "Event", "Notice", "Holiday"];
export const PRIORITY_OPTIONS = ["Low", "Normal", "High", "Urgent"];
