const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  computePercentage,
  getGradeFromPercentage,
  calculateWeightedAverage,
  calculateAttendanceStats,
  buildGradeDistribution,
  getAcademicStanding,
} = require("../utils/gpa");
const { toCsv, parseCsv, parseCsvLine, escapeCsvCell } = require("../utils/csv");
const { hashPassword, verifyPassword, signToken, verifyToken } = require("../utils/crypto");
const {
  parsePagination,
  parseSort,
  buildPaginationMeta,
  escapeRegex,
} = require("../utils/pagination");
const {
  validateStudentPayload,
  validateCoursePayload,
  validateFacultyPayload,
  validateGradePayload,
  validateFeePayload,
  validateAnnouncementPayload,
} = require("../utils/validators");

describe("GPA and Attendance Utilities", () => {
  it("computes percentages clamped between 0 and 100", () => {
    assert.equal(computePercentage(85, 100), 85);
    assert.equal(computePercentage(40, 50), 80);
    assert.equal(computePercentage(120, 100), 100);
    assert.equal(computePercentage(-5, 100), 0);
    assert.equal(computePercentage(50, 0), 0);
  });

  it("maps percentages to expected grade letters", () => {
    assert.equal(getGradeFromPercentage(95).letter, "O");
    assert.equal(getGradeFromPercentage(82).letter, "A+");
    assert.equal(getGradeFromPercentage(72).letter, "A");
    assert.equal(getGradeFromPercentage(60).letter, "B+");
    assert.equal(getGradeFromPercentage(45).letter, "C");
    assert.equal(getGradeFromPercentage(25).letter, "F");
  });

  it("calculates weighted average across exam types", () => {
    const result = calculateWeightedAverage([
      { examType: "Midterm", score: 80, maxScore: 100 },
      { examType: "Final", score: 90, maxScore: 100 },
      { examType: "Quiz", score: 10, maxScore: 10 },
    ]);
    assert.ok(result.percentage > 85);
    assert.equal(result.letter, "A+");
    assert.equal(getAcademicStanding(result.gpa), "Dean's List");
  });

  it("calculates attendance percentages and excludes excused sessions", () => {
    const stats = calculateAttendanceStats([
      { status: "Present" },
      { status: "Present" },
      { status: "Late" },
      { status: "Absent" },
      { status: "Excused" },
    ]);
    assert.equal(stats.total, 5);
    assert.equal(stats.percentage, 75);
    assert.equal(stats.standing, "Satisfactory");
  });

  it("builds grade distribution buckets", () => {
    const dist = buildGradeDistribution([
      { score: 95, maxScore: 100 },
      { score: 91, maxScore: 100 },
      { score: 50, maxScore: 100 },
    ]);
    const oBucket = dist.find((d) => d.letter === "O");
    const bBucket = dist.find((d) => d.letter === "B");
    assert.equal(oBucket.count, 2);
    assert.equal(bBucket.count, 1);
  });
});

describe("CSV Utilities", () => {
  it("escapes cells containing commas, quotes, or newlines", () => {
    assert.equal(escapeCsvCell("plain"), "plain");
    assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  });

  it("serializes and parses CSV round-trip", () => {
    const csv = toCsv(
      [
        { rollNumber: "25CSE001", name: "Krish, Katiyar", age: 20 },
        { rollNumber: "25CSE002", name: "Ananya Sharma", age: 19 },
      ],
      [
        { key: "rollNumber", label: "rollNumber" },
        { key: "name", label: "name" },
        { key: "age", label: "age" },
      ]
    );
    const parsed = parseCsv(csv);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].name, "Krish, Katiyar");
    assert.deepEqual(parseCsvLine('a,"b,c",d'), ["a", "b,c", "d"]);
  });
});

describe("Crypto & Token Utilities", () => {
  it("hashes and verifies passwords safely", () => {
    const hash = hashPassword("StrongPass123");
    assert.equal(verifyPassword("StrongPass123", hash), true);
    assert.equal(verifyPassword("WrongPass", hash), false);
  });

  it("signs and verifies HMAC tokens and rejects tampering", () => {
    const token = signToken({ sub: "u1", role: "admin" }, 60);
    const payload = verifyToken(token);
    assert.equal(payload.sub, "u1");
    assert.equal(payload.role, "admin");
    assert.equal(verifyToken(token + "x"), null);
  });
});

describe("Pagination & Regex Helpers", () => {
  it("parses pagination, sort, metadata, and escapes regex", () => {
    const pg = parsePagination({ page: "2", limit: "10" });
    assert.deepEqual(pg, { page: 2, limit: 10, skip: 10 });
    assert.deepEqual(parseSort({ sortBy: "name", order: "asc" }, ["name"]), { name: 1 });
    assert.equal(buildPaginationMeta(45, 2, 10).totalPages, 5);
    assert.equal(escapeRegex("C++"), "C\\+\\+");
  });
});

describe("Validators", () => {
  it("validates student payloads", () => {
    assert.equal(
      validateStudentPayload({
        rollNumber: "25CSE001",
        name: "Krish Katiyar",
        email: "krish@campus.edu",
        age: 20,
        course: "B.Tech CSE",
      }).valid,
      true
    );
    assert.equal(validateStudentPayload({ name: "X", age: 10 }).valid, false);
  });

  it("validates course, faculty, grade, fee, and announcement payloads", () => {
    assert.equal(
      validateCoursePayload({ code: "25VA351", title: "FSD Workshop", department: "CSE", credits: 4 }).valid,
      true
    );
    assert.equal(
      validateFacultyPayload({
        employeeId: "FAC-1",
        name: "Prof. Nair",
        email: "nair@campus.edu",
        department: "CSE",
      }).valid,
      true
    );
    assert.equal(
      validateGradePayload({
        studentId: "507f1f77bcf86cd799439011",
        courseId: "507f1f77bcf86cd799439012",
        examType: "Midterm",
        score: 88,
        maxScore: 100,
      }).valid,
      true
    );
    assert.equal(
      validateFeePayload({
        studentId: "507f1f77bcf86cd799439011",
        title: "Tuition Fee",
        amount: 25000,
      }).valid,
      true
    );
    assert.equal(
      validateAnnouncementPayload({
        title: "Exam Notice",
        content: "Midterm exams begin next Monday at 9:30 AM.",
      }).valid,
      true
    );
  });
});
