const express = require("express");
const {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  togglePin,
  deleteAnnouncement,
} = require("../controllers/announcementController");

const router = express.Router();

router.get("/", getAnnouncements);
router.post("/", createAnnouncement);
router.put("/:id", updateAnnouncement);
router.patch("/:id/pin", togglePin);
router.delete("/:id", deleteAnnouncement);

module.exports = router;
