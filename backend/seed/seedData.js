const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Student = require("../models/Student");
const Course = require("../models/Course");
const Faculty = require("../models/Faculty");
const Attendance = require("../models/Attendance");
const Grade = require("../models/Grade");
const Fee = require("../models/Fee");
const Announcement = require("../models/Announcement");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { hashPassword } = require("../utils/crypto");

const SAMPLE_FACULTY = [
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
];

const SAMPLE_STUDENTS = [
  {
    rollNumber: "25CSE001",
    name: "Krish Katiyar",
    email: "krish.katiyar@campus.edu",
    phone: "+91-9876500001",
    gender: "Male",
    age: 20,
    course: "B.Tech CSE",
    department: "Computer Science",
    semester: 3,
    section: "CSE-23",
    status: "Active",
    address: { city: "Kanpur", state: "UP" },
  },
  {
    rollNumber: "25CSE002",
    name: "Ananya Sharma",
    email: "ananya.sharma@campus.edu",
    phone: "+91-9876500002",
    gender: "Female",
    age: 19,
    course: "B.Tech CSE",
    department: "Computer Science",
    semester: 3,
    section: "CSE-23",
    status: "Active",
    address: { city: "Noida", state: "UP" },
  },
  {
    rollNumber: "25CSE003",
    name: "Aarav Verma",
    email: "aarav.verma@campus.edu",
    phone: "+91-9876500003",
    gender: "Male",
    age: 20,
    course: "B.Tech CSE",
    department: "Computer Science",
    semester: 3,
    section: "CSE-23",
    status: "Active",
    address: { city: "Ghaziabad", state: "UP" },
  },
  {
    rollNumber: "25IT004",
    name: "Diya Patel",
    email: "diya.patel@campus.edu",
    phone: "+91-9876500004",
    gender: "Female",
    age: 21,
    course: "B.Tech IT",
    department: "Information Technology",
    semester: 5,
    section: "IT-11",
    status: "Active",
    address: { city: "Ahmedabad", state: "GJ" },
  },
  {
    rollNumber: "25AI005",
    name: "Kabir Singh",
    email: "kabir.singh@campus.edu",
    phone: "+91-9876500005",
    gender: "Male",
    age: 20,
    course: "B.Tech AI/ML",
    department: "AI & Data Science",
    semester: 3,
    section: "AI-02",
    status: "Active",
    address: { city: "Delhi", state: "DL" },
  },
  {
    rollNumber: "25BCA006",
    name: "Meera Joshi",
    email: "meera.joshi@campus.edu",
    phone: "+91-9876500006",
    gender: "Female",
    age: 20,
    course: "BCA",
    department: "Computer Applications",
    semester: 3,
    section: "BCA-01",
    status: "Active",
    address: { city: "Meerut", state: "UP" },
  },
  {
    rollNumber: "25CSE007",
    name: "Rohan Gupta",
    email: "rohan.gupta@campus.edu",
    phone: "+91-9876500007",
    gender: "Male",
    age: 22,
    course: "B.Tech CSE",
    department: "Computer Science",
    semester: 7,
    section: "CSE-12",
    status: "Graduated",
    address: { city: "Lucknow", state: "UP" },
  },
  {
    rollNumber: "25MCA008",
    name: "Priya Kapoor",
    email: "priya.kapoor@campus.edu",
    phone: "+91-9876500008",
    gender: "Female",
    age: 23,
    course: "MCA",
    department: "Computer Applications",
    semester: 2,
    section: "MCA-01",
    status: "Active",
    address: { city: "Jaipur", state: "RJ" },
  },
];

async function seed() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/studentDB";
  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB for seeding:", mongoUri);

  // Clear existing collections
  await Promise.all([
    Student.deleteMany({}),
    Course.deleteMany({}),
    Faculty.deleteMany({}),
    Attendance.deleteMany({}),
    Grade.deleteMany({}),
    Fee.deleteMany({}),
    Announcement.deleteMany({}),
    User.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  // Seed admin user
  await User.create({
    name: "Krish Katiyar",
    email: "admin@campus.edu",
    passwordHash: hashPassword("Admin@123"),
    role: "admin",
    department: "Computer Science",
  });

  // Seed faculty
  const facultyDocs = await Faculty.insertMany(SAMPLE_FACULTY);

  // Seed courses linked to faculty
  const courseDocs = await Course.insertMany([
    {
      code: "25VA351",
      title: "Full Stack Development Workshop-I",
      department: "Computer Science",
      credits: 4,
      semester: 3,
      capacity: 60,
      faculty: facultyDocs[1]._id,
      description: "Node.js, Express.js, GraphQL, MongoDB, and React deployment.",
      syllabusTopics: ["Event Loop & Events", "FS & HTTP", "Express & REST", "GraphQL", "MongoDB CRUD", "Docker & Render"],
    },
    {
      code: "25CS301",
      title: "Data Structures & Algorithms",
      department: "Computer Science",
      credits: 4,
      semester: 3,
      capacity: 60,
      faculty: facultyDocs[0]._id,
      description: "Arrays, linked lists, trees, graphs, sorting, and dynamic programming.",
      syllabusTopics: ["Asymptotic Analysis", "Trees & Heaps", "Graphs", "Greedy & DP"],
    },
    {
      code: "25IT302",
      title: "Database Management Systems",
      department: "Information Technology",
      credits: 4,
      semester: 3,
      capacity: 60,
      faculty: facultyDocs[3]._id,
      description: "Relational algebra, SQL, normalization, indexing, and NoSQL databases.",
      syllabusTopics: ["ER Modeling", "SQL", "Normalization", "Transactions", "MongoDB"],
    },
    {
      code: "25AI304",
      title: "Introduction to Machine Learning",
      department: "AI & Data Science",
      credits: 3,
      semester: 5,
      capacity: 50,
      faculty: facultyDocs[2]._id,
      description: "Supervised and unsupervised learning, model evaluation, and deployment.",
      syllabusTopics: ["Regression", "Classification", "Clustering", "Neural Networks"],
    },
  ]);

  // Spread enrollment dates over the past 6 months for chart visualization
  const now = new Date();
  const studentsWithDates = SAMPLE_STUDENTS.map((s, idx) => ({
    ...s,
    enrollmentDate: new Date(now.getFullYear(), now.getMonth() - (idx % 5), 5 + idx),
  }));
  const studentDocs = await Student.insertMany(studentsWithDates);

  // Seed attendance records (past 5 days for first 6 students)
  const statuses = ["Present", "Present", "Present", "Late", "Absent"];
  const attendanceBatch = [];
  for (let d = 0; d < 5; d += 1) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - d));
    for (let i = 0; i < 6; i += 1) {
      attendanceBatch.push({
        student: studentDocs[i]._id,
        course: courseDocs[i % 2]._id,
        date: day,
        status: statuses[(i + d) % statuses.length],
        markedBy: "Prof. Meenakshi Nair",
      });
    }
  }
  await Attendance.insertMany(attendanceBatch);

  // Seed grades
  const examTypes = ["Quiz", "Assignment", "Lab", "Midterm", "Final"];
  for (let i = 0; i < 6; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const score = 62 + ((i * 7 + j * 9) % 35);
      await Grade.create({
        student: studentDocs[i]._id,
        course: courseDocs[j % courseDocs.length]._id,
        examType: examTypes[(i + j) % examTypes.length],
        score,
        maxScore: 100,
        semester: studentDocs[i].semester,
      });
    }
  }

  // Seed fee invoices
  for (let i = 0; i < 6; i += 1) {
    const amount = i % 2 === 0 ? 45000 : 12000;
    const due = new Date(now.getTime() + (i === 4 ? -7 : 18) * 86400000);
    const fee = new Fee({
      invoiceNumber: `INV-${now.getFullYear()}-10${i + 1}`,
      student: studentDocs[i]._id,
      title: i % 2 === 0 ? "Semester III Tuition Fee" : "Lab & Exam Registration Fee",
      category: i % 2 === 0 ? "Tuition" : "Exam",
      amount,
      dueDate: due,
      semester: studentDocs[i].semester,
      payments:
        i < 2
          ? [{ amount, method: "UPI", reference: `UPI990${i}` }]
          : i === 2
            ? [{ amount: 20000, method: "Bank Transfer", reference: "NEFT2201" }]
            : [],
    });
    await fee.save();
  }

  // Seed announcements
  await Announcement.insertMany([
    {
      title: "FSD Workshop-I Practical Submission Deadline",
      content: "All B.Tech Semester III students (CSE-23) must submit their GitHub repository link with all 10 experiments, 5 assignments, and deployed MERN project URL.",
      category: "Academic",
      priority: "Urgent",
      audience: "CSE-23",
      author: "Prof. Meenakshi Nair",
      pinned: true,
    },
    {
      title: "Mid-Semester Practical Viva Schedule",
      content: "Viva examinations for 25VA351 will be conducted in Lab 204 starting next Monday. Bring your laptops with MongoDB and Postman ready.",
      category: "Exam",
      priority: "High",
      audience: "Students",
      author: "Dr. Arvind Kulkarni",
      pinned: true,
    },
    {
      title: "Cloud & Docker Hands-On Bootcamp",
      content: "Join the weekend hands-on session covering Dockerfile multi-stage builds, container registries, and deploying full-stack apps on Render.",
      category: "Event",
      priority: "Normal",
      audience: "All",
      author: "Student Dev Club",
      pinned: false,
    },
  ]);

  await AuditLog.create({
    action: "CREATE",
    entity: "System",
    actor: "seed-script",
    actorRole: "admin",
    summary: `Seeded ${studentDocs.length} students, ${courseDocs.length} courses, ${facultyDocs.length} faculty members, and sample records.`,
  });

  console.log("Seed complete!");
  console.log("Demo Admin Login -> admin@campus.edu / Admin@123");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
