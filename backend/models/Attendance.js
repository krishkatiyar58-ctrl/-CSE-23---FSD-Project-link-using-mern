const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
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
    date: {
      type: Date,
      required: [true, "Date is required"],
    },
    status: {
      type: String,
      enum: ["Present", "Absent", "Late", "Excused"],
      required: [true, "Attendance status is required"],
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
    markedBy: {
      type: String,
      trim: true,
      default: "Faculty",
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ student: 1, course: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: -1, course: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
