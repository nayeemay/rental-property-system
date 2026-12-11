const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
    month: {
      type: String,
      required: true, // e.g. "December 2026"
      default: () =>
        new Date().toLocaleString("en-IN", { month: "long", year: "numeric" }),
    },
    amount: {
      type: Number,
      required: true, // Total rent billed by admin
    },
    paidAmount: {
      type: Number,
      default: 0, // Amount paid so far
    },
    remainingAmount: {
      type: Number,
      default: function () {
        return this.amount;
      },
    },
    dueDate: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    status: {
      type: String,
      enum: ["Pending", "Partial", "Paid"],
      default: "Pending",
    },
    paymentMethod: {
      type: String,
      default: "", // "UPI" | "Card" | "NetBanking"
    },
    transactionId: {
      type: String,
      default: "",
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Automatically sync remainingAmount and status before saving
paymentSchema.pre("save", function (next) {
  const billed = Number(this.amount || 0);
  const paid = Math.max(0, Number(this.paidAmount || 0));

  this.remainingAmount = Math.max(0, billed - paid);

  if (paid >= billed && billed > 0) {
    this.status = "Paid";
  } else if (paid > 0) {
    this.status = "Partial";
  } else {
    this.status = "Pending";
  }

  next();
});

module.exports = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);