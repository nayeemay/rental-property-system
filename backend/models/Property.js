const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userName: { type: String, default: "Verified Tenant" },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

const propertySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ownerName: { type: String, trim: true, default: "Property Owner" },
    ownerEmail: { type: String, trim: true, default: "" },
    title: { type: String, required: true, trim: true },
    propertyType: { type: String, required: true, trim: true, default: "Apartment" },
    category: { type: String, trim: true, default: "Residential" },
    city: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    bedrooms: { type: Number, default: 1 },
    bathrooms: { type: Number, default: 1 },
    areaSqFt: { type: Number, default: 950 },
    rentAmount: { type: Number, required: true },
    depositAmount: { type: Number, default: 0 },
    amenities: { type: [String], default: [] },
    imageUrl: {
      type: String,
      default:
        "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80",
    },
    images: { type: [String], default: [] },
    description: { type: String, trim: true, default: "" },
    isAvailable: { type: Boolean, default: true },
    approvedByAdmin: { type: Boolean, default: true },
    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved_By_Admin", "Published", "Rejected"],
      default: "Published",
    },
    approvedAt: { type: Date },
    publishedAt: { type: Date },
    reviews: { type: [reviewSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Property", propertySchema);