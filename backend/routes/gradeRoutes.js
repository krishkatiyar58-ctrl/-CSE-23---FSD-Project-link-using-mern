const express = require("express");
const {
  getGrades,
  getStudentTranscript,
  createGrade,
  updateGrade,
  deleteGrade,
  exportGradesCsv,
} = require("../controllers/gradeController");

const router = express.Router();

router.get("/export/csv", exportGradesCsv);
router.get("/transcript/:studentId", getStudentTranscript);
router.get("/", getGrades);
router.post("/", createGrade);
router.put("/:id", updateGrade);
router.delete("/:id", deleteGrade);

module.exports = router;
