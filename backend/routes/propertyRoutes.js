const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const Property = require("../models/Property");
const User = require("../models/User");

const attachUserIfPresent = (req, _res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    try {
      const token = header.split(" ")[1];
      req.user = jwt.verify(token, process.env.JWT_SECRET || "secret");
    } catch {
      // ignore invalid token
    }
  }
  next();
};

async function resolveOwnerId(req) {
  const candidate =
    req.user?._id || req.user?.id || req.body?.ownerId || req.body?.userId;
  if (candidate) return candidate;

  const adminUser = await User.findOne({ role: "admin" }).select("_id");
  if (adminUser) return adminUser._id;

  const anyUser = await User.findOne().select("_id");
  return anyUser ? anyUser._id : null;
}

function normalizeAmenities(amenities) {
  if (Array.isArray(amenities)) {
    return amenities.map((a) => String(a).trim()).filter(Boolean);
  }
  if (typeof amenities === "string" && amenities.trim()) {
    return amenities
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
  }
  return [];
}

// GET /api/properties/owner/my
router.get("/owner/my", attachUserIfPresent, async (req, res) => {
  try {
    const ownerId = req.user?._id || req.user?.id || req.query.ownerId;
    const ownerEmail = (req.user?.email || req.query.ownerEmail || "").trim();

    const orClauses = [];
    if (ownerId) orClauses.push({ ownerId });
    if (ownerEmail) orClauses.push({ ownerEmail });

    const filter = orClauses.length > 0 ? { $or: orClauses } : {};
    const properties = await Property.find(filter).sort({ createdAt: -1 });
    res.json(properties);
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to load owner properties" });
  }
});

// GET /api/properties/admin/all
router.get("/admin/all", attachUserIfPresent, async (_req, res) => {
  try {
    const properties = await Property.find({}).sort({ createdAt: -1 });
    res.json(properties);
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to load admin properties" });
  }
});

// GET /api/properties (Users see ONLY Published properties)
router.get("/", attachUserIfPresent, async (req, res) => {
  try {
    const { city, propertyType, maxRent, search, includePending } = req.query;
    const filter = {};

    if (includePending !== "true") {
      filter.approvedByAdmin = { $ne: false };
      filter.approvalStatus = {
        $nin: ["Pending", "Approved_By_Admin", "Rejected"],
      };
      filter.isAvailable = { $ne: false };
    }

    if (city && city !== "All" && city !== "All Cities") {
      filter.city = { $regex: new RegExp(`^${city.trim()}$`, "i") };
    }
    if (propertyType && propertyType !== "All") {
      filter.propertyType = {
        $regex: new RegExp(`^${propertyType.trim()}$`, "i"),
      };
    }
    if (maxRent) {
      filter.rentAmount = { $lte: Number(maxRent) };
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ title: regex }, { city: regex }, { address: regex }];
    }

    const properties = await Property.find(filter).sort({ createdAt: -1 });
    res.json(properties);
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to fetch properties" });
  }
});

// GET /api/properties/:id
router.get("/:id", async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ message: "Property not found" });
    res.json(property);
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Error loading property" });
  }
});

// POST /api/properties — ALWAYS enters Pending queue for Admin approval first
router.post("/", attachUserIfPresent, async (req, res) => {
  try {
    const ownerId = await resolveOwnerId(req);
    if (!ownerId) {
      return res
        .status(400)
        .json({ message: "No owner/admin user found in database." });
    }

    const {
      title,
      propertyType,
      category,
      city,
      address,
      bedrooms,
      bathrooms,
      areaSqFt,
      rentAmount,
      depositAmount,
      amenities,
      imageUrl,
      images,
      description,
      ownerName,
      ownerEmail,
    } = req.body;

    const property = await Property.create({
      ownerId,
      ownerName: ownerName || req.user?.name || "Property Owner",
      ownerEmail: ownerEmail || req.user?.email || "",
      title: (title || "").trim(),
      propertyType: (propertyType || "Apartment").trim(),
      category: (category || "Residential").trim(),
      city: (city || "").trim(),
      address: (address || "").trim(),
      bedrooms: Number(bedrooms) || 1,
      bathrooms: Number(bathrooms) || 1,
      areaSqFt: Number(areaSqFt) || 950,
      rentAmount: Number(rentAmount) || 0,
      depositAmount: Number(depositAmount) || 0,
      amenities: normalizeAmenities(amenities),
      imageUrl:
        imageUrl ||
        (Array.isArray(images) && images[0]) ||
        "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80",
      images: Array.isArray(images) ? images : imageUrl ? [imageUrl] : [],
      description: (description || "").trim(),
      isAvailable: false,
      approvedByAdmin: false,
      approvalStatus: "Pending",
    });

    res.status(201).json(property);
  } catch (err) {
    res
      .status(400)
      .json({ message: err.message || "Property validation failed" });
  }
});

// PUT /api/properties/:id/approve — Admin approves once so it can be published
router.put("/:id/approve", attachUserIfPresent, async (req, res) => {
  try {
    const updated = await Property.findByIdAndUpdate(
      req.params.id,
      {
        approvedByAdmin: true,
        approvalStatus: "Approved_By_Admin",
        isAvailable: false,
        approvedAt: new Date(),
      },
      { new: true, runValidators: true }
    );
    if (!updated)
      return res.status(404).json({ message: "Property not found" });
    res.json(updated);
  } catch (err) {
    res
      .status(400)
      .json({ message: err.message || "Failed to approve property" });
  }
});

// PUT /api/properties/:id/publish — Publish only AFTER Admin approval
router.put("/:id/publish", attachUserIfPresent, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ message: "Property not found" });

    if (!property.approvedByAdmin && property.approvalStatus === "Pending") {
      return res
        .status(403)
        .json({ message: "Admin must approve the property before publishing." });
    }

    property.approvalStatus = "Published";
    property.isAvailable = true;
    property.publishedAt = new Date();
    await property.save();

    res.json(property);
  } catch (err) {
    res
      .status(400)
      .json({ message: err.message || "Failed to publish property" });
  }
});

// PUT /api/properties/:id/reject
router.put("/:id/reject", attachUserIfPresent, async (req, res) => {
  try {
    const updated = await Property.findByIdAndUpdate(
      req.params.id,
      {
        approvedByAdmin: false,
        approvalStatus: "Rejected",
        isAvailable: false,
      },
      { new: true, runValidators: true }
    );
    if (!updated)
      return res.status(404).json({ message: "Property not found" });
    res.json(updated);
  } catch (err) {
    res
      .status(400)
      .json({ message: err.message || "Failed to reject property" });
  }
});

// PUT /api/properties/:id
router.put("/:id", attachUserIfPresent, async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.amenities !== undefined) {
      updates.amenities = normalizeAmenities(updates.amenities);
    }
    if (updates.rentAmount !== undefined)
      updates.rentAmount = Number(updates.rentAmount);
    if (updates.bedrooms !== undefined)
      updates.bedrooms = Number(updates.bedrooms);

    const updated = await Property.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated)
      return res.status(404).json({ message: "Property not found" });
    res.json(updated);
  } catch (err) {
    res
      .status(400)
      .json({ message: err.message || "Failed to update property" });
  }
});

// DELETE /api/properties/:id
router.delete("/:id", attachUserIfPresent, async (req, res) => {
  try {
    const deleted = await Property.findByIdAndDelete(req.params.id);
    if (!deleted)
      return res.status(404).json({ message: "Property not found" });
    res.json({ message: "Property deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to delete property" });
  }
});

// POST /api/properties/:id/reviews
router.post("/:id/reviews", attachUserIfPresent, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ message: "Property not found" });

    property.reviews.push({
      userId: req.user?._id || req.user?.id,
      userName: req.body.userName || req.user?.name || "Verified Tenant",
      rating: Number(req.body.rating) || 5,
      comment: req.body.comment || "",
    });

    await property.save();
    res.status(201).json(property);
  } catch (err) {
    res.status(400).json({ message: err.message || "Failed to add review" });
  }
});

module.exports = router;