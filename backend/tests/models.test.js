const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Student = require("../models/Student");
const Course = require("../models/Course");
const Faculty = require("../models/Faculty");
const Fee = require("../models/Fee");
const Grade = require("../models/Grade");
const Announcement = require("../models/Announcement");
const User = require("../models/User");

describe("Mongoose Schema Validation", () => {
  it("normalizes and validates Student documents", async () => {
    const doc = new Student({
      rollNumber: "25cse099",
      name: "Test Student",
      email: "TEST@CAMPUS.EDU",
      age: 20,
      course: "B.Tech CSE",
    });
    await doc.validate();
    assert.equal(doc.rollNumber, "25CSE099");
    assert.equal(doc.email, "test@campus.edu");
    assert.equal(doc.status, "Active");
    assert.equal(doc.section, "CSE-23");
  });

  it("rejects underage Student documents", async () => {
    const doc = new Student({
      rollNumber: "25CSE100",
      name: "Too Young",
      email: "young@campus.edu",
      age: 12,
      course: "BCA",
    });
    await assert.rejects(() => doc.validate());
  });

  it("validates Course and Faculty models", async () => {
    const course = new Course({
      code: "25va351",
      title: "FSD Workshop-I",
      department: "Computer Science",
      credits: 4,
      semester: 3,
    });
    await course.validate();
    assert.equal(course.code, "25VA351");

    const faculty = new Faculty({
      employeeId: "fac-201",
      name: "Dr. Rao",
      email: "RAO@CAMPUS.EDU",
      department: "Computer Science",
    });
    await faculty.validate();
    assert.equal(faculty.employeeId, "FAC-201");
    assert.equal(faculty.email, "rao@campus.edu");
  });

  it("recalculates Fee invoice status from payments", () => {
    const fee = new Fee({
      invoiceNumber: "INV-2026-TEST",
      student: new mongoose.Types.ObjectId(),
      title: "Tuition",
      amount: 10000,
      dueDate: new Date(Date.now() + 86400000 * 10),
      payments: [{ amount: 4000, method: "UPI" }],
    });
    fee.recalculateStatus();
    assert.equal(fee.paidAmount, 4000);
    assert.equal(fee.status, "Partial");

    fee.payments.push({ amount: 6000, method: "Card" });
    fee.recalculateStatus();
    assert.equal(fee.paidAmount, 10000);
    assert.equal(fee.status, "Paid");
  });

  it("validates Grade, Announcement, and safe User serialization", async () => {
    const grade = new Grade({
      student: new mongoose.Types.ObjectId(),
      course: new mongoose.Types.ObjectId(),
      examType: "Final",
      score: 92,
      maxScore: 100,
    });
    await grade.validate();

    const announcement = new Announcement({
      title: "Holiday Notice",
      content: "Campus will remain closed on Friday for annual maintenance.",
    });
    await announcement.validate();

    const user = new User({
      name: "Admin",
      email: "admin@campus.edu",
      passwordHash: "salt:hash",
      role: "admin",
    });
    const safe = user.toSafeJSON();
    assert.equal(safe.passwordHash, undefined);
    assert.equal(safe.role, "admin");
  });
});
