const express = require("express");
const {
  getStudents,
  getStudentById,
  getStudentProfile,
  createStudent,
  updateStudent,
  deleteStudent,
  exportStudentsCsv,
  importStudentsCsv,
} = require("../controllers/studentController");

const router = express.Router();

router.get("/export/csv", exportStudentsCsv);
router.post("/import/csv", importStudentsCsv);
router.get("/", getStudents);
router.get("/:id/profile", getStudentProfile);
router.get("/:id", getStudentById);
router.post("/", createStudent);
router.put("/:id", updateStudent);
router.delete("/:id", deleteStudent);

module.exports = router;
