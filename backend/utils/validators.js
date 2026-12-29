const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

function isValidObjectId(value) {
  return mongoose.Types.ObjectId.isValid(String(value || ""));
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidEmail(value) {
  return typeof value === "string" && EMAIL_REGEX.test(value.trim());
}

function isValidPhone(value) {
  if (value === undefined || value === null || value === "") return true;
  return typeof value === "string" && PHONE_REGEX.test(value.trim());
}

function validateStudentPayload(payload = {}, { partial = false } = {}) {
  const errors = [];

  if (!partial || payload.rollNumber !== undefined) {
    if (!isNonEmptyString(payload.rollNumber)) {
      errors.push("Roll number is required");
    } else if (payload.rollNumber.trim().length < 3 || payload.rollNumber.trim().length > 24) {
      errors.push("Roll number must be between 3 and 24 characters");
    }
  }

  if (!partial || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) {
      errors.push("Student name is required");
    } else if (payload.name.trim().length < 2) {
      errors.push("Student name must be at least 2 characters");
    }
  }

  if (!partial || payload.email !== undefined) {
    if (!isValidEmail(payload.email)) {
      errors.push("A valid email address is required");
    }
  }

  if (!partial || payload.age !== undefined) {
    const age = Number(payload.age);
    if (!Number.isFinite(age) || age < 15 || age > 100) {
      errors.push("Age must be a number between 15 and 100");
    }
  }

  if (!partial || payload.course !== undefined) {
    if (!isNonEmptyString(payload.course)) {
      errors.push("Course is required");
    }
  }

  if (payload.phone !== undefined && !isValidPhone(payload.phone)) {
    errors.push("Phone number format is invalid");
  }

  if (payload.semester !== undefined) {
    const sem = Number(payload.semester);
    if (!Number.isInteger(sem) || sem < 1 || sem > 10) {
      errors.push("Semester must be an integer between 1 and 10");
    }
  }

  if (payload.status !== undefined) {
    const allowedStatuses = ["Active", "Inactive", "Graduated", "Suspended"];
    if (!allowedStatuses.includes(payload.status)) {
      errors.push(`Status must be one of: ${allowedStatuses.join(", ")}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateCoursePayload(payload = {}, { partial = false } = {}) {
  const errors = [];

  if (!partial || payload.code !== undefined) {
    if (!isNonEmptyString(payload.code) || payload.code.trim().length < 3) {
      errors.push("Course code must be at least 3 characters");
    }
  }

  if (!partial || payload.title !== undefined) {
    if (!isNonEmptyString(payload.title) || payload.title.trim().length < 3) {
      errors.push("Course title must be at least 3 characters");
    }
  }

  if (!partial || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) {
      errors.push("Department is required");
    }
  }

  if (payload.credits !== undefined) {
    const credits = Number(payload.credits);
    if (!Number.isFinite(credits) || credits < 1 || credits > 10) {
      errors.push("Credits must be between 1 and 10");
    }
  }

  if (payload.semester !== undefined) {
    const sem = Number(payload.semester);
    if (!Number.isInteger(sem) || sem < 1 || sem > 10) {
      errors.push("Semester must be between 1 and 10");
    }
  }

  if (payload.capacity !== undefined) {
    const cap = Number(payload.capacity);
    if (!Number.isInteger(cap) || cap < 5 || cap > 500) {
      errors.push("Capacity must be an integer between 5 and 500");
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateFacultyPayload(payload = {}, { partial = false } = {}) {
  const errors = [];

  if (!partial || payload.employeeId !== undefined) {
    if (!isNonEmptyString(payload.employeeId)) {
      errors.push("Employee ID is required");
    }
  }

  if (!partial || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) {
      errors.push("Faculty name is required");
    }
  }

  if (!partial || payload.email !== undefined) {
    if (!isValidEmail(payload.email)) {
      errors.push("A valid email address is required");
    }
  }

  if (!partial || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) {
      errors.push("Department is required");
    }
  }

  if (payload.phone !== undefined && !isValidPhone(payload.phone)) {
    errors.push("Phone number format is invalid");
  }

  return { valid: errors.length === 0, errors };
}

function validateAttendancePayload(payload = {}) {
  const errors = [];
  const allowedStatuses = ["Present", "Absent", "Late", "Excused"];

  if (!isValidObjectId(payload.studentId)) {
    errors.push("Valid studentId is required");
  }

  if (!isValidObjectId(payload.courseId)) {
    errors.push("Valid courseId is required");
  }

  if (!payload.date || Number.isNaN(new Date(payload.date).getTime())) {
    errors.push("Valid attendance date is required");
  }

  if (!allowedStatuses.includes(payload.status)) {
    errors.push(`Status must be one of: ${allowedStatuses.join(", ")}`);
  }

  return { valid: errors.length === 0, errors };
}

function validateGradePayload(payload = {}, { partial = false } = {}) {
  const errors = [];
  const allowedExams = ["Midterm", "Final", "Quiz", "Assignment", "Lab"];

  if (!partial || payload.studentId !== undefined) {
    if (!isValidObjectId(payload.studentId)) {
      errors.push("Valid studentId is required");
    }
  }

  if (!partial || payload.courseId !== undefined) {
    if (!isValidObjectId(payload.courseId)) {
      errors.push("Valid courseId is required");
    }
  }

  if (!partial || payload.examType !== undefined) {
    if (!allowedExams.includes(payload.examType)) {
      errors.push(`examType must be one of: ${allowedExams.join(", ")}`);
    }
  }

  const maxScore = payload.maxScore !== undefined ? Number(payload.maxScore) : 100;
  if (!Number.isFinite(maxScore) || maxScore <= 0 || maxScore > 1000) {
    errors.push("maxScore must be between 1 and 1000");
  }

  if (!partial || payload.score !== undefined) {
    const score = Number(payload.score);
    if (!Number.isFinite(score) || score < 0 || score > maxScore) {
      errors.push(`score must be between 0 and ${maxScore}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateFeePayload(payload = {}, { partial = false } = {}) {
  const errors = [];
  const allowedCategories = ["Tuition", "Hostel", "Transport", "Exam", "Library", "Other"];

  if (!partial || payload.studentId !== undefined) {
    if (!isValidObjectId(payload.studentId)) {
      errors.push("Valid studentId is required");
    }
  }

  if (!partial || payload.title !== undefined) {
    if (!isNonEmptyString(payload.title)) {
      errors.push("Fee title is required");
    }
  }

  if (payload.category !== undefined && !allowedCategories.includes(payload.category)) {
    errors.push(`Category must be one of: ${allowedCategories.join(", ")}`);
  }

  if (!partial || payload.amount !== undefined) {
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push("Amount must be a positive number");
    }
  }

  if (payload.dueDate !== undefined && Number.isNaN(new Date(payload.dueDate).getTime())) {
    errors.push("dueDate must be a valid date");
  }

  return { valid: errors.length === 0, errors };
}

function validateAnnouncementPayload(payload = {}, { partial = false } = {}) {
  const errors = [];
  const allowedCategories = ["Academic", "Exam", "Event", "Notice", "Holiday"];
  const allowedPriorities = ["Low", "Normal", "High", "Urgent"];

  if (!partial || payload.title !== undefined) {
    if (!isNonEmptyString(payload.title) || payload.title.trim().length < 4) {
      errors.push("Announcement title must be at least 4 characters");
    }
  }

  if (!partial || payload.content !== undefined) {
    if (!isNonEmptyString(payload.content) || payload.content.trim().length < 10) {
      errors.push("Announcement content must be at least 10 characters");
    }
  }

  if (payload.category !== undefined && !allowedCategories.includes(payload.category)) {
    errors.push(`Category must be one of: ${allowedCategories.join(", ")}`);
  }

  if (payload.priority !== undefined && !allowedPriorities.includes(payload.priority)) {
    errors.push(`Priority must be one of: ${allowedPriorities.join(", ")}`);
  }

  return { valid: errors.length === 0, errors };
}

module.exports = {
  isValidObjectId,
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  validateStudentPayload,
  validateCoursePayload,
  validateFacultyPayload,
  validateAttendancePayload,
  validateGradePayload,
  validateFeePayload,
  validateAnnouncementPayload,
};
