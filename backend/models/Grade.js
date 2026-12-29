const mongoose = require("mongoose");
const { computePercentage, getGradeFromPercentage } = require("../utils/gpa");

const gradeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
    },
    examType: {
      type: String,
      enum: ["Midterm", "Final", "Quiz", "Assignment", "Lab"],
      required: [true, "Exam type is required"],
    },
    score: {
      type: Number,
      required: [true, "Score is required"],
      min: [0, "Score cannot be negative"],
    },
    maxScore: {
      type: Number,
      required: true,
      min: [1, "maxScore must be positive"],
      default: 100,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    gradeLetter: {
      type: String,
      default: "F",
    },
    gradePoints: {
      type: Number,
      default: 0,
    },
    semester: {
      type: Number,
      min: 1,
      max: 10,
      default: 3,
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

gradeSchema.pre("save", function computeGradeMetrics(next) {
  this.percentage = computePercentage(this.score, this.maxScore);
  const band = getGradeFromPercentage(this.percentage);
  this.gradeLetter = band.letter;
  this.gradePoints = band.points;
  next();
});

gradeSchema.index({ student: 1, course: 1, examType: 1 });

module.exports = mongoose.model("Grade", gradeSchema);
