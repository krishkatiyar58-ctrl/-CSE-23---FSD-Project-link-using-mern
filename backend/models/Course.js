const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Course code is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    credits: {
      type: Number,
      required: true,
      min: [1, "Credits must be at least 1"],
      max: [10, "Credits cannot exceed 10"],
      default: 4,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      default: 3,
    },
    capacity: {
      type: Number,
      min: 5,
      max: 500,
      default: 60,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    syllabusTopics: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["Active", "Archived", "Upcoming"],
      default: "Active",
    },
  },
  { timestamps: true }
);

courseSchema.index({ department: 1, semester: 1 });

module.exports = mongoose.model("Course", courseSchema);
