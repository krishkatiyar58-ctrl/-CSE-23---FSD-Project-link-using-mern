const express = require("express");
const {
  getAttendance,
  markAttendance,
  bulkMarkAttendance,
  getAttendanceSummary,
  deleteAttendance,
  exportAttendanceCsv,
} = require("../controllers/attendanceController");

const router = express.Router();

router.get("/export/csv", exportAttendanceCsv);
router.get("/summary", getAttendanceSummary);
router.post("/bulk", bulkMarkAttendance);
router.get("/", getAttendance);
router.post("/", markAttendance);
router.delete("/:id", deleteAttendance);

module.exports = router;
