const Fee = require("../models/Fee");
const Student = require("../models/Student");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateFeePayload } = require("../utils/validators");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");
const { toCsv, sendCsvResponse } = require("../utils/csv");
const { logAudit } = require("../middleware/logger");

function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `INV-${year}-${suffix}`;
}

const getFees = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.studentId && isValidObjectId(req.query.studentId)) {
    filter.student = req.query.studentId;
  }
  if (req.query.status && req.query.status !== "All") {
    filter.status = req.query.status;
  }
  if (req.query.category && req.query.category !== "All") {
    filter.category = req.query.category;
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 40 });
  const [invoices, total, allInvoices] = await Promise.all([
    Fee.find(filter)
      .populate("student", "name rollNumber course section email")
      .sort({ dueDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Fee.countDocuments(filter),
    Fee.find(filter).select("amount paidAmount status"),
  ]);

  const summary = {
    totalBilled: 0,
    totalCollected: 0,
    totalPending: 0,
    overdueCount: 0,
    paidCount: 0,
  };

  for (const inv of allInvoices) {
    summary.totalBilled += Number(inv.amount || 0);
    summary.totalCollected += Number(inv.paidAmount || 0);
    if (inv.status === "Overdue") summary.overdueCount += 1;
    if (inv.status === "Paid") summary.paidCount += 1;
  }
  summary.totalPending = Math.max(0, summary.totalBilled - summary.totalCollected);

  res.status(200).json({
    count: invoices.length,
    summary,
    pagination: buildPaginationMeta(total, page, limit),
    fees: invoices,
  });
});

const createFee = asyncHandler(async (req, res) => {
  const check = validateFeePayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const student = await Student.findById(req.body.studentId);
  if (!student) throw new AppError("Student not found", 404, "STUDENT_NOT_FOUND");

  const fee = new Fee({
    invoiceNumber: req.body.invoiceNumber || generateInvoiceNumber(),
    student: req.body.studentId,
    title: req.body.title,
    category: req.body.category || "Tuition",
    amount: Number(req.body.amount),
    dueDate: req.body.dueDate ? new Date(req.body.dueDate) : new Date(Date.now() + 14 * 86400000),
    semester: Number(req.body.semester || student.semester || 3),
    notes: req.body.notes || "",
    payments: [],
  });

  if (Number(req.body.initialPayment) > 0) {
    fee.payments.push({
      amount: Number(req.body.initialPayment),
      method: req.body.paymentMethod || "UPI",
      reference: req.body.reference || "",
      note: "Initial payment",
    });
  }

  await fee.save();

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "Fee",
    entityId: fee._id,
    req,
    summary: `Created invoice ${fee.invoiceNumber} (${fee.amount}) for ${student.rollNumber}`,
  });

  const populated = await Fee.findById(fee._id).populate("student", "name rollNumber course section");
  res.status(201).json(populated);
});

const recordPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid fee ID: '${id}'`, 400, "INVALID_ID");
  }

  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Payment amount must be a positive number", 400, "INVALID_AMOUNT");
  }

  const fee = await Fee.findById(id).populate("student", "name rollNumber");
  if (!fee) throw new AppError("Invoice not found", 404, "NOT_FOUND");

  const remaining = Math.max(0, fee.amount - fee.paidAmount);
  if (remaining <= 0) {
    throw new AppError("Invoice is already paid in full", 400, "ALREADY_PAID");
  }
  if (amount > remaining) {
    throw new AppError(`Payment exceeds remaining balance (${remaining})`, 400, "OVERPAYMENT");
  }

  fee.payments.push({
    amount,
    method: req.body.method || "UPI",
    reference: req.body.reference || "",
    note: req.body.note || "",
    paidAt: new Date(),
  });
  await fee.save();

  await logAudit(AuditLog, {
    action: "PAYMENT",
    entity: "Fee",
    entityId: fee._id,
    req,
    summary: `Recorded payment of ${amount} on ${fee.invoiceNumber} (${fee.status})`,
  });

  const populated = await Fee.findById(fee._id).populate("student", "name rollNumber course section");
  res.status(200).json(populated);
});

const deleteFee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid fee ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Fee.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Invoice not found", 404, "NOT_FOUND");

  await logAudit(AuditLog, {
    action: "DELETE",
    entity: "Fee",
    entityId: deleted._id,
    req,
    summary: `Deleted invoice ${deleted.invoiceNumber}`,
  });

  res.status(200).json({ message: "Invoice deleted successfully" });
});

const exportFeesCsv = asyncHandler(async (req, res) => {
  const fees = await Fee.find()
    .populate("student", "name rollNumber")
    .sort({ dueDate: 1 });

  const csv = toCsv(fees, [
    { key: "invoiceNumber", label: "Invoice #" },
    { key: "rollNumber", label: "Roll Number", value: (f) => f.student?.rollNumber || "" },
    { key: "studentName", label: "Student", value: (f) => f.student?.name || "" },
    { key: "title", label: "Title" },
    { key: "category", label: "Category" },
    { key: "amount", label: "Amount" },
    { key: "paidAmount", label: "Paid" },
    { key: "balance", label: "Balance", value: (f) => Math.max(0, f.amount - f.paidAmount) },
    { key: "dueDate", label: "Due Date", value: (f) => new Date(f.dueDate).toISOString().slice(0, 10) },
    { key: "status", label: "Status" },
  ]);

  await logAudit(AuditLog, {
    action: "EXPORT",
    entity: "Fee",
    req,
    summary: `Exported ${fees.length} fee invoices to CSV`,
  });

  sendCsvResponse(res, "fees-report.csv", csv);
});

module.exports = {
  getFees,
  createFee,
  recordPayment,
  deleteFee,
  exportFeesCsv,
};
