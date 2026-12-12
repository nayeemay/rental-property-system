const express = require("express");
const VisitRequest = require("../models/VisitRequest");
const Property = require("../models/Property");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

const getUserId = (req) => req.user?._id || req.user?.id;

// Admin or Owner gets ALL visit requests across the platform
router.get("/", protect, authorizeRoles("admin", "owner"), async (req, res) => {
  try {
    const visits = await VisitRequest.find({})
      .populate("propertyId", "title city locality address rentAmount")
      .populate("tenantId", "name email phone")
      .populate("ownerId", "name email phone")
      .sort({ createdAt: -1 });
    res.json(visits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Any logged-in user/tenant can create a visit request
router.post("/", protect, async (req, res) => {
  try {
    const { propertyId, preferredDate, timeSlot, note, notes, message } = req.body;
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    const visit = await VisitRequest.create({
      propertyId: property._id,
      tenantId: getUserId(req),
      ownerId: property.ownerId,
      preferredDate,
      timeSlot: timeSlot || "10:00 AM - 11:00 AM",
      note: note || notes || message || "",
      status: "Pending",
    });

    const populated = await VisitRequest.findById(visit._id)
      .populate("propertyId", "title city locality address rentAmount")
      .populate("tenantId", "name email phone");

    res.status(201).json(populated || visit);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get logged-in tenant's visit requests
router.get(["/my", "/my-visits", "/tenant"], protect, async (req, res) => {
  try {
    const visits = await VisitRequest.find({ tenantId: getUserId(req) })
      .populate("propertyId", "title city locality address rentAmount images imageUrl")
      .populate("ownerId", "name email phone")
      .sort({ createdAt: -1 });
    res.json(visits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Owner dashboard visit requests (returns all platform visits so none are missed)
router.get(["/owner-visits", "/owner"], protect, authorizeRoles("owner", "admin"), async (req, res) => {
  try {
    const visits = await VisitRequest.find({})
      .populate("propertyId", "title city locality address rentAmount")
      .populate("tenantId", "name email phone")
      .sort({ createdAt: -1 });

    res.json(visits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Owner or Admin approves/rejects a visit request
router.put("/:id/status", protect, authorizeRoles("owner", "admin"), async (req, res) => {
  try {
    const { status } = req.body;
    const visit = await VisitRequest.findById(req.params.id);
    if (!visit) {
      return res.status(404).json({ message: "Visit request not found" });
    }

    visit.status = status;
    await visit.save();
    res.json(visit);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;