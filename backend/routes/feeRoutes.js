const express = require("express");
const {
  getFees,
  createFee,
  recordPayment,
  deleteFee,
  exportFeesCsv,
} = require("../controllers/feeController");

const router = express.Router();

router.get("/export/csv", exportFeesCsv);
router.get("/", getFees);
router.post("/", createFee);
router.post("/:id/payments", recordPayment);
router.delete("/:id", deleteFee);

module.exports = router;
