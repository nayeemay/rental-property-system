const mongoose = require("mongoose");

const rentPaymentSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
    paymentDate: { type: Date, default: null },
    transactionRef: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RentPayment", rentPaymentSchema);