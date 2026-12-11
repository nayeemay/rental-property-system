const express = require("express");
const router = express.Router();
const Contact = require("../models/Contact");

// POST /api/contact — Save a new inquiry
router.post("/", async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ message: "Name, email, and message are required." });
    }

    const inquiry = await Contact.create({ name, email, phone, message });
    res.status(201).json(inquiry);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to submit inquiry." });
  }
});

// GET /api/contact — Fetch all inquiries for Admin inbox
router.get("/", async (req, res) => {
  try {
    const inquiries = await Contact.find().sort({ createdAt: -1 });
    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to fetch inquiries." });
  }
});

// DELETE /api/contact/:id — Remove an inquiry from Admin inbox
router.delete("/:id", async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ message: "Inquiry deleted." });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to delete inquiry." });
  }
});

module.exports = router;