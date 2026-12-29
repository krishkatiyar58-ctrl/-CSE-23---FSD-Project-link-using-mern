const crypto = require("crypto");
const express = require("express");
const {
  computePercentage,
  getGradeFromPercentage,
  calculateWeightedAverage,
  calculateAttendanceStats,
  buildGradeDistribution,
  getAcademicStanding,
} = require("./gpa");
const { toCsv, parseCsv, sendCsvResponse } = require("./csv");
const { buildPaginationMeta, parsePagination } = require("./pagination");
const { hashPassword, verifyPassword, signToken } = require("./crypto");

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function createInitialState() {
  const now = new Date();
  const faculty = [
    {
      _id: "fac_101",
      employeeId: "FAC-101",
      name: "Dr. Arvind Kulkarni",
      email: "arvind.kulkarni@campus.edu",
      phone: "+91-9811001001",
      department: "Computer Science",
      designation: "Head of Department",
      specialization: "Distributed Systems",
      qualification: "Ph.D. (IIT Delhi)",
      officeRoom: "Block A - 301",
      experienceYears: 16,
      status: "Active",
    },
    {
      _id: "fac_102",
      employeeId: "FAC-102",
      name: "Prof. Meenakshi Nair",
      email: "meenakshi.nair@campus.edu",
      phone: "+91-9811001002",
      department: "Computer Science",
      designation: "Associate Professor",
      specialization: "Full Stack Web Engineering",
      qualification: "M.Tech (IIIT Hyderabad)",
      officeRoom: "Block A - 305",
      experienceYears: 11,
      status: "Active",
    },
    {
      _id: "fac_103",
      employeeId: "FAC-103",
      name: "Dr. Rajeev Menon",
      email: "rajeev.menon@campus.edu",
      phone: "+91-9811001003",
      department: "AI & Data Science",
      designation: "Professor",
      specialization: "Machine Learning & NLP",
      qualification: "Ph.D. (IISc Bangalore)",
      officeRoom: "Block B - 204",
      experienceYears: 14,
      status: "Active",
    },
    {
      _id: "fac_104",
      employeeId: "FAC-104",
      name: "Prof. Sonia Bansal",
      email: "sonia.bansal@campus.edu",
      phone: "+91-9811001004",
      department: "Information Technology",
      designation: "Assistant Professor",
      specialization: "Database Systems & Cloud",
      qualification: "M.Tech (NSUT)",
      officeRoom: "Block C - 108",
      experienceYears: 7,
      status: "Active",
    },
  ];

  const courses = [
    {
      _id: "crs_1",
      code: "25VA351",
      title: "Full Stack Development Workshop-I",
      department: "Computer Science",
      credits: 4,
      semester: 3,
      capacity: 60,
      faculty: faculty[1],
      description: "Node.js, Express.js, GraphQL, MongoDB, Docker, and React deployment.",
      syllabusTopics: ["Event Loop & Events", "FS & HTTP", "Express REST", "GraphQL", "MongoDB CRUD", "Docker & Deploy"],
      status: "Active",
    },
    {
      _id: "crs_2",
      code: "25CS301",
      title: "Data Structures & Algorithms",
      department: "Computer Science",
      credits: 4,
      semester: 3,
      capacity: 60,
      faculty: faculty[0],
      description: "Arrays, linked lists, trees, graphs, sorting, and dynamic programming.",
      syllabusTopics: ["Asymptotic Analysis", "Trees & Heaps", "Graphs", "Greedy & DP"],
      status: "Active",
    },
    {
      _id: "crs_3",
      code: "25IT302",
      title: "Database Management Systems",
      department: "Information Technology",
      credits: 4,
      semester: 3,
      capacity: 60,
      faculty: faculty[3],
      description: "Relational algebra, SQL, normalization, indexing, and NoSQL databases.",
      syllabusTopics: ["ER Modeling", "SQL", "Normalization", "Transactions", "MongoDB"],
      status: "Active",
    },
    {
      _id: "crs_4",
      code: "25AI304",
      title: "Introduction to Machine Learning",
      department: "AI & Data Science",
      credits: 3,
      semester: 5,
      capacity: 50,
      faculty: faculty[2],
      description: "Supervised and unsupervised learning, model evaluation, and deployment.",
      syllabusTopics: ["Regression", "Classification", "Clustering", "Neural Networks"],
      status: "Active",
    },
  ];

  const baseStudents = [
    ["stu_1", "25CSE001", "Krish Katiyar", "krish.katiyar@campus.edu", "+91-9876500001", "Male", 20, "B.Tech CSE", "Computer Science", 3, "CSE-23", "Active", "Kanpur", "UP"],
    ["stu_2", "25CSE002", "Ananya Sharma", "ananya.sharma@campus.edu", "+91-9876500002", "Female", 19, "B.Tech CSE", "Computer Science", 3, "CSE-23", "Active", "Noida", "UP"],
    ["stu_3", "25CSE003", "Aarav Verma", "aarav.verma@campus.edu", "+91-9876500003", "Male", 20, "B.Tech CSE", "Computer Science", 3, "CSE-23", "Active", "Ghaziabad", "UP"],
    ["stu_4", "25IT004", "Diya Patel", "diya.patel@campus.edu", "+91-9876500004", "Female", 21, "B.Tech IT", "Information Technology", 5, "IT-11", "Active", "Ahmedabad", "GJ"],
    ["stu_5", "25AI005", "Kabir Singh", "kabir.singh@campus.edu", "+91-9876500005", "Male", 20, "B.Tech AI/ML", "AI & Data Science", 3, "AI-02", "Active", "Delhi", "DL"],
    ["stu_6", "25BCA006", "Meera Joshi", "meera.joshi@campus.edu", "+91-9876500006", "Female", 20, "BCA", "Computer Applications", 3, "BCA-01", "Active", "Meerut", "UP"],
    ["stu_7", "25CSE007", "Rohan Gupta", "rohan.gupta@campus.edu", "+91-9876500007", "Male", 22, "B.Tech CSE", "Computer Science", 7, "CSE-12", "Graduated", "Lucknow", "UP"],
    ["stu_8", "25MCA008", "Priya Kapoor", "priya.kapoor@campus.edu", "+91-9876500008", "Female", 23, "MCA", "Computer Applications", 2, "MCA-01", "Active", "Jaipur", "RJ"],
  ];

  const students = baseStudents.map((s, idx) => ({
    _id: s[0],
    rollNumber: s[1],
    name: s[2],
    email: s[3],
    phone: s[4],
    gender: s[5],
    age: s[6],
    course: s[7],
    department: s[8],
    semester: s[9],
    section: s[10],
    status: s[11],
    address: { street: "", city: s[12], state: s[13], postalCode: "" },
    guardian: { name: "", relation: "Parent", phone: "" },
    notes: "",
    enrollmentDate: new Date(now.getFullYear(), now.getMonth() - (idx % 5), 5 + idx).toISOString(),
    createdAt: new Date(now.getTime() - idx * 86400000).toISOString(),
  }));

  const statuses = ["Present", "Present", "Present", "Late", "Absent"];
  const attendance = [];
  for (let d = 0; d < 5; d += 1) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - d));
    for (let i = 0; i < 6; i += 1) {
      attendance.push({
        _id: `att_${d}_${i}`,
        student: { _id: students[i]._id, name: students[i].name, rollNumber: students[i].rollNumber, section: students[i].section, course: students[i].course },
        course: { _id: courses[i % 2]._id, code: courses[i % 2].code, title: courses[i % 2].title },
        date: day.toISOString(),
        status: statuses[(i + d) % statuses.length],
        remarks: "",
        markedBy: "Prof. Meenakshi Nair",
      });
    }
  }

  const examTypes = ["Quiz", "Assignment", "Lab", "Midterm", "Final"];
  const grades = [];
  for (let i = 0; i < 6; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const score = 64 + ((i * 7 + j * 9) % 34);
      const pct = computePercentage(score, 100);
      const band = getGradeFromPercentage(pct);
      const crs = courses[j % courses.length];
      grades.push({
        _id: `grd_${i}_${j}`,
        student: { _id: students[i]._id, name: students[i].name, rollNumber: students[i].rollNumber, course: students[i].course, section: students[i].section },
        course: { _id: crs._id, code: crs.code, title: crs.title, credits: crs.credits },
        examType: examTypes[(i + j) % examTypes.length],
        score,
        maxScore: 100,
        percentage: pct,
        gradeLetter: band.letter,
        gradePoints: band.points,
        semester: students[i].semester,
        remarks: "",
        evaluatedAt: new Date(now.getTime() - (i + j) * 86400000).toISOString(),
      });
    }
  }

  const fees = [];
  for (let i = 0; i < 6; i += 1) {
    const amount = i % 2 === 0 ? 45000 : 12000;
    const paidAmount = i < 2 ? amount : i === 2 ? 20000 : 0;
    const dueDate = new Date(now.getTime() + (i === 4 ? -7 : 18) * 86400000);
    const status = paidAmount >= amount ? "Paid" : dueDate < now ? "Overdue" : paidAmount > 0 ? "Partial" : "Pending";
    fees.push({
      _id: `fee_${i + 1}`,
      invoiceNumber: `INV-${now.getFullYear()}-10${i + 1}`,
      student: { _id: students[i]._id, name: students[i].name, rollNumber: students[i].rollNumber, course: students[i].course, section: students[i].section, email: students[i].email },
      title: i % 2 === 0 ? "Semester III Tuition Fee" : "Lab & Exam Registration Fee",
      category: i % 2 === 0 ? "Tuition" : "Exam",
      amount,
      paidAmount,
      dueDate: dueDate.toISOString(),
      status,
      semester: students[i].semester,
      payments: paidAmount > 0 ? [{ amount: paidAmount, method: i === 2 ? "Bank Transfer" : "UPI", reference: `REF99${i}`, paidAt: now.toISOString() }] : [],
      notes: "",
    });
  }

  const announcements = [
    {
      _id: "ann_1",
      title: "FSD Workshop-I Practical Submission Deadline",
      content: "All B.Tech Semester III students (CSE-23) must submit their GitHub repository link with all 10 experiments, 5 assignments, and deployed MERN project URL.",
      category: "Academic",
      priority: "Urgent",
      audience: "CSE-23",
      author: "Prof. Meenakshi Nair",
      pinned: true,
      publishedAt: new Date(now.getTime() - 2 * 3600000).toISOString(),
    },
    {
      _id: "ann_2",
      title: "Mid-Semester Practical Viva Schedule",
      content: "Viva examinations for 25VA351 will be conducted in Lab 204 starting next Monday. Keep your GitHub repositories and deployed link ready.",
      category: "Exam",
      priority: "High",
      audience: "Students",
      author: "Dr. Arvind Kulkarni",
      pinned: true,
      publishedAt: new Date(now.getTime() - 86400000).toISOString(),
    },
    {
      _id: "ann_3",
      title: "Cloud & Docker Hands-On Bootcamp",
      content: "Join the weekend hands-on session covering multi-stage Docker builds, Vercel Services, and MongoDB Atlas setup.",
      category: "Event",
      priority: "Normal",
      audience: "All",
      author: "Student Dev Club",
      pinned: false,
      publishedAt: new Date(now.getTime() - 3 * 86400000).toISOString(),
    },
  ];

  const auditLogs = [
    {
      _id: "log_1",
      action: "CREATE",
      entity: "System",
      actor: "demo-mode",
      actorRole: "admin",
      summary: "Loaded 8 sample students, 4 courses, 4 faculty members, attendance, grades, and fee records in Demo Mode.",
      createdAt: now.toISOString(),
    },
  ];

  const users = [
    {
      id: "usr_admin",
      name: "Krish Katiyar",
      email: "admin@campus.edu",
      passwordHash: hashPassword("Admin@123"),
      role: "admin",
      department: "Computer Science",
      active: true,
      lastLoginAt: null,
      createdAt: now.toISOString(),
    },
  ];

  return { students, courses, faculty, attendance, grades, fees, announcements, auditLogs, users };
}

function createDemoRouter() {
  const state = createInitialState();
  const router = express.Router();

  function addLog(action, entity, summary, actor = "demo-user") {
    state.auditLogs.unshift({
      _id: makeId("log"),
      action,
      entity,
      actor,
      actorRole: "admin",
      summary,
      createdAt: new Date().toISOString(),
    });
  }

  // Auth
  router.post("/auth/login", (req, res) => {
    const { email, password } = req.body || {};
    const user = state.users.find((u) => u.email === String(email || "").trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ success: false, message: "Invalid email or password. Try admin@campus.edu / Admin@123" });
    }
    const token = signToken({ sub: user.id, name: user.name, email: user.email, role: user.role });
    const { passwordHash: _omit, ...safeUser } = user;
    addLog("LOGIN", "User", `${user.email} signed in (Demo Mode)`, user.email);
    return res.status(200).json({ token, user: safeUser });
  });

  router.post("/auth/register", (req, res) => {
    const { name, email, password, role = "staff" } = req.body || {};
    if (!name || !email || !password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: "Name, valid email, and password (min 6 chars) are required." });
    }
    const normEmail = String(email).trim().toLowerCase();
    if (state.users.some((u) => u.email === normEmail)) {
      return res.status(400).json({ success: false, message: "An account with this email already exists." });
    }
    const user = {
      id: makeId("usr"),
      name: String(name).trim(),
      email: normEmail,
      passwordHash: hashPassword(password),
      role,
      department: "Administration",
      active: true,
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    const token = signToken({ sub: user.id, name: user.name, email: user.email, role: user.role });
    const { passwordHash: _omit, ...safeUser } = user;
    return res.status(201).json({ token, user: safeUser });
  });

  router.get("/auth/me", (req, res) => {
    if (!req.user) return res.status(401).json({ success: false, message: "Authentication token required" });
    const user = state.users.find((u) => u.id === req.user.sub);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const { passwordHash: _omit, ...safeUser } = user;
    return res.status(200).json({ user: safeUser });
  });

  // Analytics
  router.get("/analytics/dashboard", (_req, res) => {
    const byCourse = {};
    const byStatus = {};
    let ageSum = 0;
    for (const s of state.students) {
      byCourse[s.course] = (byCourse[s.course] || 0) + 1;
      byStatus[s.status] = (byStatus[s.status] || 0) + 1;
      ageSum += Number(s.age || 0);
    }

    const attSummary = calculateAttendanceStats(state.attendance);
    const gradeDistribution = buildGradeDistribution(state.grades);
    const avgAcademic = calculateWeightedAverage(state.grades);

    let totalBilled = 0;
    let totalCollected = 0;
    let overdueCount = 0;
    const feeByStatus = {};
    for (const f of state.fees) {
      totalBilled += Number(f.amount || 0);
      totalCollected += Number(f.paidAmount || 0);
      feeByStatus[f.status] = (feeByStatus[f.status] || 0) + 1;
      if (f.status === "Overdue") overdueCount += 1;
    }

    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: d.toLocaleString("en-US", { month: "short" }),
        value: 0,
      });
    }
    for (const s of state.students) {
      const d = new Date(s.enrollmentDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = months.find((m) => m.key === key);
      if (b) b.value += 1;
    }

    res.json({
      kpis: {
        totalStudents: state.students.length,
        activeStudents: byStatus.Active || 0,
        averageAge: state.students.length ? Number((ageSum / state.students.length).toFixed(1)) : 0,
        totalCourses: state.courses.length,
        totalFaculty: state.faculty.length,
        attendanceRate: attSummary.percentage,
        averageGpa: avgAcademic.gpa,
        feeCollectionRate: totalBilled ? Math.round((totalCollected / totalBilled) * 100) : 0,
        totalBilled,
        totalCollected,
        totalPending: Math.max(0, totalBilled - totalCollected),
        overdueCount,
      },
      charts: {
        courseBreakdown: Object.entries(byCourse).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
        statusBreakdown: Object.entries(byStatus).map(([label, value]) => ({ label, value })),
        gradeDistribution,
        feeBreakdown: Object.entries(feeByStatus).map(([label, value]) => ({ label, value })),
        enrollmentTrend: months.map(({ label, value }) => ({ label, value })),
        attendanceBreakdown: [
          { label: "Present", value: attSummary.present },
          { label: "Late", value: attSummary.late },
          { label: "Absent", value: attSummary.absent },
          { label: "Excused", value: attSummary.excused },
        ],
      },
      pinnedAnnouncements: state.announcements.filter((a) => a.pinned).slice(0, 4),
      recentLogs: state.auditLogs.slice(0, 8),
    });
  });

  // Students
  router.get("/students/export/csv", (_req, res) => {
    const csv = toCsv(state.students, [
      { key: "rollNumber", label: "Roll Number" },
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "age", label: "Age" },
      { key: "course", label: "Course" },
      { key: "department", label: "Department" },
      { key: "semester", label: "Semester" },
      { key: "section", label: "Section" },
      { key: "status", label: "Status" },
    ]);
    sendCsvResponse(res, "students-report.csv", csv);
  });

  router.post("/students/import/csv", (req, res) => {
    const rows = parseCsv(req.body?.csvText || "");
    const inserted = [];
    for (const raw of rows) {
      if (!raw.rollNumber || !raw.name || !raw.email) continue;
      const doc = {
        _id: makeId("stu"),
        rollNumber: String(raw.rollNumber).toUpperCase(),
        name: raw.name,
        email: String(raw.email).toLowerCase(),
        age: Number(raw.age || 19),
        course: raw.course || "B.Tech CSE",
        department: raw.department || "Computer Science",
        semester: Number(raw.semester || 3),
        section: raw.section || "CSE-23",
        status: raw.status || "Active",
        address: {},
        guardian: {},
        enrollmentDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      state.students.unshift(doc);
      inserted.push(doc);
    }
    addLog("IMPORT", "Student", `Imported ${inserted.length} students via CSV`);
    res.json({ importedCount: inserted.length, errorCount: 0, errors: [], students: inserted });
  });

  router.get("/students", (req, res) => {
    let list = [...state.students];
    if (req.query.course && req.query.course !== "All") list = list.filter((s) => s.course === req.query.course);
    if (req.query.section && req.query.section !== "All") list = list.filter((s) => s.section === req.query.section);
    if (req.query.status && req.query.status !== "All") list = list.filter((s) => s.status === req.query.status);
    if (req.query.search && req.query.search.trim()) {
      const q = req.query.search.trim().toLowerCase();
      list = list.filter((s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q)
      );
    }
    const { page, limit, skip } = parsePagination(req.query, { limit: 25 });
    const sliced = list.slice(skip, skip + limit);
    res.json({
      count: sliced.length,
      pagination: buildPaginationMeta(list.length, page, limit),
      courses: [...new Set(state.students.map((s) => s.course))].sort(),
      sections: [...new Set(state.students.map((s) => s.section))].sort(),
      departments: [...new Set(state.students.map((s) => s.department))].sort(),
      students: sliced,
    });
  });

  router.get("/students/:id/profile", (req, res) => {
    const student = state.students.find((s) => s._id === req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found" });
    const att = state.attendance.filter((a) => a.student._id === student._id);
    const grd = state.grades.filter((g) => g.student._id === student._id);
    const fee = state.fees.filter((f) => f.student._id === student._id);
    const academic = calculateWeightedAverage(grd);
    const totalAmount = fee.reduce((s, f) => s + f.amount, 0);
    const totalPaid = fee.reduce((s, f) => s + f.paidAmount, 0);
    return res.json({
      student,
      attendanceSummary: calculateAttendanceStats(att),
      recentAttendance: att.slice(0, 15),
      academicSummary: { ...academic, standing: getAcademicStanding(academic.gpa) },
      grades: grd,
      feeSummary: { totalAmount, totalPaid, balance: Math.max(0, totalAmount - totalPaid), invoicesCount: fee.length },
      fees: fee,
    });
  });

  router.post("/students", (req, res) => {
    const { rollNumber, name, email, age, course } = req.body || {};
    if (!rollNumber || !name || !email || !age || !course) {
      return res.status(400).json({ message: "rollNumber, name, email, age, and course are required" });
    }
    const student = {
      _id: makeId("stu"),
      ...req.body,
      rollNumber: String(rollNumber).toUpperCase(),
      email: String(email).toLowerCase(),
      age: Number(age),
      section: String(req.body.section || "CSE-23").toUpperCase(),
      status: req.body.status || "Active",
      enrollmentDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    state.students.unshift(student);
    addLog("CREATE", "Student", `Added student ${student.name} (${student.rollNumber})`);
    return res.status(201).json(student);
  });

  router.put("/students/:id", (req, res) => {
    const idx = state.students.findIndex((s) => s._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Student not found" });
    state.students[idx] = { ...state.students[idx], ...req.body, _id: state.students[idx]._id };
    addLog("UPDATE", "Student", `Updated student ${state.students[idx].name}`);
    return res.json(state.students[idx]);
  });

  router.delete("/students/:id", (req, res) => {
    const idx = state.students.findIndex((s) => s._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Student not found" });
    const [removed] = state.students.splice(idx, 1);
    addLog("DELETE", "Student", `Deleted student ${removed.name}`);
    return res.json({ message: "Student deleted", student: removed });
  });

  // Courses
  router.get("/courses", (req, res) => {
    let list = [...state.courses];
    if (req.query.department && req.query.department !== "All") list = list.filter((c) => c.department === req.query.department);
    if (req.query.search && req.query.search.trim()) {
      const q = req.query.search.trim().toLowerCase();
      list = list.filter((c) => c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q));
    }
    res.json({ count: list.length, departments: [...new Set(state.courses.map((c) => c.department))].sort(), courses: list });
  });

  router.post("/courses", (req, res) => {
    const facultyObj = state.faculty.find((f) => f._id === req.body.faculty) || null;
    const course = { _id: makeId("crs"), ...req.body, code: String(req.body.code || "NEW").toUpperCase(), faculty: facultyObj };
    state.courses.push(course);
    addLog("CREATE", "Course", `Created course ${course.code} — ${course.title}`);
    res.status(201).json(course);
  });

  router.put("/courses/:id", (req, res) => {
    const idx = state.courses.findIndex((c) => c._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Course not found" });
    const facultyObj = req.body.faculty ? state.faculty.find((f) => f._id === req.body.faculty) || null : state.courses[idx].faculty;
    state.courses[idx] = { ...state.courses[idx], ...req.body, _id: req.params.id, faculty: facultyObj };
    return res.json(state.courses[idx]);
  });

  router.delete("/courses/:id", (req, res) => {
    const idx = state.courses.findIndex((c) => c._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Course not found" });
    state.courses.splice(idx, 1);
    return res.json({ message: "Course deleted" });
  });

  // Faculty
  router.get("/faculty", (req, res) => {
    let list = [...state.faculty];
    if (req.query.department && req.query.department !== "All") list = list.filter((f) => f.department === req.query.department);
    if (req.query.search && req.query.search.trim()) {
      const q = req.query.search.trim().toLowerCase();
      list = list.filter((f) => f.name.toLowerCase().includes(q) || f.employeeId.toLowerCase().includes(q));
    }
    res.json({ count: list.length, departments: [...new Set(state.faculty.map((f) => f.department))].sort(), faculty: list });
  });

  router.post("/faculty", (req, res) => {
    const member = { _id: makeId("fac"), ...req.body, employeeId: String(req.body.employeeId || "FAC").toUpperCase() };
    state.faculty.push(member);
    addLog("CREATE", "Faculty", `Added faculty ${member.name}`);
    res.status(201).json(member);
  });

  router.put("/faculty/:id", (req, res) => {
    const idx = state.faculty.findIndex((f) => f._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Faculty not found" });
    state.faculty[idx] = { ...state.faculty[idx], ...req.body, _id: req.params.id };
    return res.json(state.faculty[idx]);
  });

  router.delete("/faculty/:id", (req, res) => {
    const idx = state.faculty.findIndex((f) => f._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Faculty not found" });
    state.faculty.splice(idx, 1);
    return res.json({ message: "Faculty removed" });
  });

  // Attendance
  router.get("/attendance/export/csv", (_req, res) => {
    const csv = toCsv(state.attendance, [
      { key: "date", label: "Date", value: (r) => new Date(r.date).toISOString().slice(0, 10) },
      { key: "rollNumber", label: "Roll Number", value: (r) => r.student?.rollNumber || "" },
      { key: "student", label: "Student", value: (r) => r.student?.name || "" },
      { key: "course", label: "Course", value: (r) => r.course?.code || "" },
      { key: "status", label: "Status" },
    ]);
    sendCsvResponse(res, "attendance-report.csv", csv);
  });

  router.get("/attendance/summary", (_req, res) => {
    const report = state.students.map((s) => {
      const recs = state.attendance.filter((a) => a.student._id === s._id);
      return { studentId: s._id, rollNumber: s.rollNumber, name: s.name, course: s.course, section: s.section, ...calculateAttendanceStats(recs) };
    });
    const low = report.filter((r) => r.total > 0 && r.percentage < 75);
    res.json({ overall: calculateAttendanceStats(state.attendance), lowAttendanceCount: low.length, lowAttendance: low, students: report });
  });

  router.get("/attendance", (_req, res) => {
    res.json({ count: state.attendance.length, summary: calculateAttendanceStats(state.attendance), records: state.attendance.slice(0, 60) });
  });

  router.post("/attendance/bulk", (req, res) => {
    const { courseId, date, entries = [] } = req.body || {};
    const crs = state.courses.find((c) => c._id === courseId) || state.courses[0];
    let saved = 0;
    for (const e of entries) {
      const stu = state.students.find((s) => s._id === e.studentId);
      if (!stu || !crs) continue;
      state.attendance.unshift({
        _id: makeId("att"),
        student: { _id: stu._id, name: stu.name, rollNumber: stu.rollNumber, section: stu.section, course: stu.course },
        course: { _id: crs._id, code: crs.code, title: crs.title },
        date: new Date(date || Date.now()).toISOString(),
        status: e.status || "Present",
        remarks: "",
      });
      saved += 1;
    }
    addLog("BULK_MARK", "Attendance", `Marked attendance for ${saved} students in ${crs?.code || "course"}`);
    res.json({ message: `Attendance saved for ${saved} students`, count: saved });
  });

  // Grades
  router.get("/grades/export/csv", (_req, res) => {
    const csv = toCsv(state.grades, [
      { key: "rollNumber", label: "Roll Number", value: (g) => g.student?.rollNumber || "" },
      { key: "student", label: "Student", value: (g) => g.student?.name || "" },
      { key: "course", label: "Course", value: (g) => g.course?.code || "" },
      { key: "examType", label: "Exam Type" },
      { key: "score", label: "Score" },
      { key: "maxScore", label: "Max Score" },
      { key: "percentage", label: "Percentage" },
      { key: "gradeLetter", label: "Grade" },
    ]);
    sendCsvResponse(res, "grades-report.csv", csv);
  });

  router.get("/grades", (req, res) => {
    let list = [...state.grades];
    if (req.query.examType && req.query.examType !== "All") list = list.filter((g) => g.examType === req.query.examType);
    res.json({ count: list.length, distribution: buildGradeDistribution(list), average: calculateWeightedAverage(list), grades: list });
  });

  router.post("/grades", (req, res) => {
    const stu = state.students.find((s) => s._id === req.body.studentId);
    const crs = state.courses.find((c) => c._id === req.body.courseId);
    if (!stu || !crs) return res.status(400).json({ message: "Select valid student and course" });
    const score = Number(req.body.score);
    const maxScore = Number(req.body.maxScore || 100);
    const pct = computePercentage(score, maxScore);
    const band = getGradeFromPercentage(pct);
    const grade = {
      _id: makeId("grd"),
      student: { _id: stu._id, name: stu.name, rollNumber: stu.rollNumber },
      course: { _id: crs._id, code: crs.code, title: crs.title, credits: crs.credits },
      examType: req.body.examType || "Midterm",
      score,
      maxScore,
      percentage: pct,
      gradeLetter: band.letter,
      gradePoints: band.points,
      semester: Number(req.body.semester || 3),
      remarks: req.body.remarks || "",
      evaluatedAt: new Date().toISOString(),
    };
    state.grades.unshift(grade);
    addLog("CREATE", "Grade", `Recorded ${grade.examType} (${grade.gradeLetter}) for ${stu.rollNumber}`);
    return res.status(201).json(grade);
  });

  router.delete("/grades/:id", (req, res) => {
    const idx = state.grades.findIndex((g) => g._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Grade not found" });
    state.grades.splice(idx, 1);
    return res.json({ message: "Grade deleted" });
  });

  // Fees
  router.get("/fees/export/csv", (_req, res) => {
    const csv = toCsv(state.fees, [
      { key: "invoiceNumber", label: "Invoice #" },
      { key: "student", label: "Student", value: (f) => f.student?.name || "" },
      { key: "title", label: "Title" },
      { key: "amount", label: "Amount" },
      { key: "paidAmount", label: "Paid" },
      { key: "status", label: "Status" },
    ]);
    sendCsvResponse(res, "fees-report.csv", csv);
  });

  router.get("/fees", (req, res) => {
    let list = [...state.fees];
    if (req.query.status && req.query.status !== "All") list = list.filter((f) => f.status === req.query.status);
    if (req.query.category && req.query.category !== "All") list = list.filter((f) => f.category === req.query.category);
    const totalBilled = list.reduce((s, f) => s + f.amount, 0);
    const totalCollected = list.reduce((s, f) => s + f.paidAmount, 0);
    const overdueCount = list.filter((f) => f.status === "Overdue").length;
    res.json({
      count: list.length,
      summary: { totalBilled, totalCollected, totalPending: Math.max(0, totalBilled - totalCollected), overdueCount },
      fees: list,
    });
  });

  router.post("/fees", (req, res) => {
    const stu = state.students.find((s) => s._id === req.body.studentId);
    if (!stu) return res.status(400).json({ message: "Select a valid student" });
    const amount = Number(req.body.amount);
    const initPay = Number(req.body.initialPayment || 0);
    const fee = {
      _id: makeId("fee"),
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      student: { _id: stu._id, name: stu.name, rollNumber: stu.rollNumber },
      title: req.body.title || "Semester Fee",
      category: req.body.category || "Tuition",
      amount,
      paidAmount: initPay,
      dueDate: new Date(req.body.dueDate || Date.now() + 14 * 86400000).toISOString(),
      status: initPay >= amount ? "Paid" : initPay > 0 ? "Partial" : "Pending",
      payments: initPay > 0 ? [{ amount: initPay, method: req.body.paymentMethod || "UPI", paidAt: new Date().toISOString() }] : [],
    };
    state.fees.unshift(fee);
    addLog("CREATE", "Fee", `Created invoice ${fee.invoiceNumber} for ${stu.rollNumber}`);
    return res.status(201).json(fee);
  });

  router.post("/fees/:id/payments", (req, res) => {
    const fee = state.fees.find((f) => f._id === req.params.id);
    if (!fee) return res.status(404).json({ message: "Invoice not found" });
    const amt = Number(req.body.amount);
    fee.paidAmount = Math.min(fee.amount, fee.paidAmount + amt);
    fee.payments.push({ amount: amt, method: req.body.method || "UPI", reference: req.body.reference || "", paidAt: new Date().toISOString() });
    fee.status = fee.paidAmount >= fee.amount ? "Paid" : "Partial";
    addLog("PAYMENT", "Fee", `Recorded payment of ${amt} on ${fee.invoiceNumber}`);
    return res.json(fee);
  });

  router.delete("/fees/:id", (req, res) => {
    const idx = state.fees.findIndex((f) => f._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Invoice not found" });
    state.fees.splice(idx, 1);
    return res.json({ message: "Invoice deleted" });
  });

  // Announcements
  router.get("/announcements", (req, res) => {
    let list = [...state.announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    if (req.query.category && req.query.category !== "All") list = list.filter((a) => a.category === req.query.category);
    if (req.query.priority && req.query.priority !== "All") list = list.filter((a) => a.priority === req.query.priority);
    if (req.query.search && req.query.search.trim()) {
      const q = req.query.search.trim().toLowerCase();
      list = list.filter((a) => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
    }
    res.json({ count: list.length, announcements: list });
  });

  router.post("/announcements", (req, res) => {
    const ann = { _id: makeId("ann"), ...req.body, publishedAt: new Date().toISOString(), pinned: Boolean(req.body.pinned) };
    state.announcements.unshift(ann);
    addLog("CREATE", "Announcement", `Published: ${ann.title}`);
    res.status(201).json(ann);
  });

  router.put("/announcements/:id", (req, res) => {
    const idx = state.announcements.findIndex((a) => a._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Announcement not found" });
    state.announcements[idx] = { ...state.announcements[idx], ...req.body, _id: req.params.id };
    return res.json(state.announcements[idx]);
  });

  router.patch("/announcements/:id/pin", (req, res) => {
    const ann = state.announcements.find((a) => a._id === req.params.id);
    if (!ann) return res.status(404).json({ message: "Announcement not found" });
    ann.pinned = !ann.pinned;
    return res.json(ann);
  });

  router.delete("/announcements/:id", (req, res) => {
    const idx = state.announcements.findIndex((a) => a._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Announcement not found" });
    state.announcements.splice(idx, 1);
    return res.json({ message: "Announcement deleted" });
  });

  // Audit logs
  router.get("/audit-logs", (req, res) => {
    let list = [...state.auditLogs];
    if (req.query.entity && req.query.entity !== "All") list = list.filter((l) => l.entity === req.query.entity);
    if (req.query.action && req.query.action !== "All") list = list.filter((l) => l.action === req.query.action);
    const { page, limit, skip } = parsePagination(req.query, { limit: 20 });
    res.json({
      count: list.slice(skip, skip + limit).length,
      entities: [...new Set(state.auditLogs.map((l) => l.entity))].sort(),
      pagination: buildPaginationMeta(list.length, page, limit),
      logs: list.slice(skip, skip + limit),
    });
  });

  return router;
}

module.exports = { createDemoRouter };
