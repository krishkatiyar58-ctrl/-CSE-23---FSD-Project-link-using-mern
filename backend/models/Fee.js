const mongoose = require("mongoose");

const paymentEntrySchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    method: {
      type: String,
      enum: ["UPI", "Card", "Bank Transfer", "Cash", "Cheque"],
      default: "UPI",
    },
    reference: { type: String, trim: true, default: "" },
    paidAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: "" },
  },
  { _id: true }
);

const feeSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
    },
    title: {
      type: String,
      required: [true, "Fee title is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: ["Tuition", "Hostel", "Transport", "Exam", "Library", "Other"],
      default: "Tuition",
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [1, "Amount must be greater than zero"],
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    status: {
      type: String,
      enum: ["Pending", "Partial", "Paid", "Overdue"],
      default: "Pending",
    },
    semester: {
      type: Number,
      min: 1,
      max: 10,
      default: 3,
    },
    payments: {
      type: [paymentEntrySchema],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

feeSchema.methods.recalculateStatus = function recalculateStatus() {
  const paid = this.payments.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  this.paidAmount = Math.round(paid * 100) / 100;

  if (this.paidAmount >= this.amount) {
    this.status = "Paid";
  } else if (this.dueDate && new Date(this.dueDate) < new Date()) {
    this.status = "Overdue";
  } else if (this.paidAmount > 0) {
    this.status = "Partial";
  } else {
    this.status = "Pending";
  }
};

feeSchema.pre("save", function syncFeeStatus(next) {
  this.recalculateStatus();
  next();
});

feeSchema.index({ student: 1, status: 1 });
feeSchema.index({ dueDate: 1 });

module.exports = mongoose.model("Fee", feeSchema);
