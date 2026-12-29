const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [4, "Title must be at least 4 characters"],
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
      minlength: [10, "Content must be at least 10 characters"],
    },
    category: {
      type: String,
      enum: ["Academic", "Exam", "Event", "Notice", "Holiday"],
      default: "Notice",
    },
    priority: {
      type: String,
      enum: ["Low", "Normal", "High", "Urgent"],
      default: "Normal",
    },
    audience: {
      type: String,
      enum: ["All", "Students", "Faculty", "CSE-23", "B.Tech CSE"],
      default: "All",
    },
    author: {
      type: String,
      trim: true,
      default: "Admin",
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

announcementSchema.index({ pinned: -1, publishedAt: -1 });
announcementSchema.index({ category: 1, priority: 1 });

module.exports = mongoose.model("Announcement", announcementSchema);
