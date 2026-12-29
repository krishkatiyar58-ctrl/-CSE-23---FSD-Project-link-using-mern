const express = require("express");
const studentRoutes = require("./studentRoutes");
const courseRoutes = require("./courseRoutes");
const facultyRoutes = require("./facultyRoutes");
const attendanceRoutes = require("./attendanceRoutes");
const gradeRoutes = require("./gradeRoutes");
const feeRoutes = require("./feeRoutes");
const announcementRoutes = require("./announcementRoutes");
const analyticsRoutes = require("./analyticsRoutes");
const authRoutes = require("./authRoutes");
const auditRoutes = require("./auditRoutes");
const { requireDatabase } = require("../middleware/logger");

const router = express.Router();

router.use(requireDatabase);

router.use("/auth", authRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/students", studentRoutes);
router.use("/courses", courseRoutes);
router.use("/faculty", facultyRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/grades", gradeRoutes);
router.use("/fees", feeRoutes);
router.use("/announcements", announcementRoutes);
router.use("/audit-logs", auditRoutes);

module.exports = router;
