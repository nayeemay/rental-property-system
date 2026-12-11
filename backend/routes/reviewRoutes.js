const express = require("express");
const Review = require("../models/Review");
const Visit = require("../models/VisitRequest");
const Property = require("../models/Property");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// POST /api/reviews — Tenant submits a review for an Approved visit
router.post("/", protect, authorizeRoles("tenant"), async (req, res) => {
  try {
    const { visitId, rating, comment } = req.body;
    const currentUserId = req.user._id || req.user.id;

    if (!visitId || !rating || !comment?.trim()) {
      return res
        .status(400)
        .json({ message: "Visit, rating, and review comment are required." });
    }

    const visit = await Visit.findById(visitId);
    if (!visit) {
      return res.status(404).json({ message: "Visit record not found." });
    }

    if (String(visit.tenantId) !== String(currentUserId)) {
      return res.status(403).json({ message: "You can only review your own visits." });
    }

    if (visit.status !== "Approved") {
      return res.status(400).json({
        message: "You can submit a review only after the owner approves your visit.",
      });
    }

    const property = await Property.findById(visit.propertyId);
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }

    const existing = await Review.findOne({ visitId });
    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this visit." });
    }

    const review = await Review.create({
      propertyId: property._id,
      ownerId: property.ownerId || null,
      tenantId: currentUserId,
      visitId: visit._id,
      rating: Number(rating),
      comment: comment.trim(),
    });

    const populated = await Review.findById(review._id)
      .populate("propertyId", "title city")
      .populate("tenantId", "name email");

    res.status(201).json(populated);
  } catch (err) {
    console.error("Review creation error:", err);
    res.status(500).json({ message: err.message || "Could not submit review." });
  }
});

// GET /api/reviews/owner — Owner sees all reviews on their properties
router.get("/owner", protect, authorizeRoles("owner"), async (req, res) => {
  try {
    const currentUserId = req.user._id || req.user.id;
    const ownedProps = await Property.find({ ownerId: currentUserId }).select("_id");
    const propIds = ownedProps.map((p) => p._id);

    const reviews = await Review.find({
      $or: [{ ownerId: currentUserId }, { propertyId: { $in: propIds } }],
    })
      .populate("propertyId", "title city")
      .populate("tenantId", "name email")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    console.error("Owner reviews error:", err);
    res.status(500).json({ message: err.message || "Could not load owner reviews." });
  }
});

// GET /api/reviews/my — Tenant sees reviews they have submitted
router.get("/my", protect, authorizeRoles("tenant"), async (req, res) => {
  try {
    const currentUserId = req.user._id || req.user.id;
    const reviews = await Review.find({ tenantId: currentUserId })
      .populate("propertyId", "title city")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    console.error("My reviews error:", err);
    res.status(500).json({ message: err.message || "Could not load your reviews." });
  }
});

// GET /api/reviews/property/:propertyId — Public reviews for PropertyDetails
router.get("/property/:propertyId", async (req, res) => {
  try {
    const reviews = await Review.find({ propertyId: req.params.propertyId })
      .populate("tenantId", "name")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    console.error("Property reviews error:", err);
    res.status(500).json({ message: err.message || "Could not load property reviews." });
  }
});

module.exports = router;