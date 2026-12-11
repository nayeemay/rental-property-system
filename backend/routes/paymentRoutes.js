const express = require("express");
const router = express.Router();
const Payment = require("../models/Payment");
const Property = require("../models/Property");
const { protect } = require("../middleware/authMiddleware");

// Helper: ensure user is admin
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(403).json({ message: "Admin access required" });
};

// Helper: attach computed remainingAmount & payment history summary
function formatInvoice(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const billed = Number(obj.amount || 0);
  const paid = Number(obj.paidAmount || (obj.status === "Paid" ? billed : 0));
  const remaining = Math.max(0, billed - paid);

  return {
    ...obj,
    billedAmount: billed,
    paidAmount: paid,
    remainingAmount: remaining,
  };
}

// GET /api/payments/my — Logged-in tenant's rent invoices + remaining balance
router.get("/my", protect, async (req, res) => {
  try {
    const payments = await Payment.find({ tenant: req.user._id })
      .populate("property", "title city address rentAmount imageUrl")
      .sort({ createdAt: -1 });

    const formatted = payments.map(formatInvoice);
    const totalRemaining = formatted.reduce((sum, item) => sum + item.remainingAmount, 0);

    res.json({
      invoices: formatted,
      totalRemaining,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to fetch payments" });
  }
});

// GET /api/payments — All invoices + total billed vs remaining (Admin view)
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("tenant", "name email")
      .populate("property", "title city rentAmount")
      .sort({ createdAt: -1 });

    const formatted = payments.map(formatInvoice);
    const summary = formatted.reduce(
      (acc, item) => {
        acc.totalBilled += item.billedAmount;
        acc.totalPaid += item.paidAmount;
        acc.totalRemaining += item.remainingAmount;
        return acc;
      },
      { totalBilled: 0, totalPaid: 0, totalRemaining: 0 }
    );

    res.json({
      invoices: formatted,
      summary,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to fetch all payments" });
  }
});

// POST /api/payments — Admin generates a rent invoice with billed amount & optional initial paidAmount
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { tenantId, propertyId, month, amount, paidAmount = 0, dueDate } = req.body;

    if (!propertyId) {
      return res.status(400).json({ message: "propertyId is required" });
    }

    const prop = await Property.findById(propertyId);
    if (!prop) {
      return res.status(404).json({ message: "Property not found" });
    }

    const billed = Number(amount ?? prop.rentAmount ?? 0);
    if (billed <= 0) {
      return res.status(400).json({ message: "Billed rent amount must be greater than 0" });
    }

    const initialPaid = Math.max(0, Math.min(Number(paidAmount || 0), billed));
    let status = "Pending";
    if (initialPaid >= billed) status = "Paid";
    else if (initialPaid > 0) status = "Partial";

    const invoice = await Payment.create({
      tenant: tenantId || req.user._id,
      property: prop._id,
      month:
        month ||
        new Date().toLocaleString("en-IN", { month: "long", year: "numeric" }),
      amount: billed,
      paidAmount: initialPaid,
      dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status,
      paidAt: initialPaid >= billed ? new Date() : undefined,
    });

    const populated = await invoice
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.status(201).json(formatInvoice(populated));
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to create rent invoice" });
  }
});

// PATCH /api/payments/:id/billing — Admin updates billed rent, paid amount, or due date
router.patch("/:id/billing", protect, adminOnly, async (req, res) => {
  try {
    const { amount, paidAmount, dueDate, month } = req.body;
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment invoice not found" });
    }

    const nextBilled = amount !== undefined ? Number(amount) : Number(payment.amount || 0);
    if (nextBilled <= 0) {
      return res.status(400).json({ message: "Billed amount must be greater than 0" });
    }

    const currentPaid = Number(payment.paidAmount || (payment.status === "Paid" ? payment.amount : 0));
    const nextPaid =
      paidAmount !== undefined
        ? Math.max(0, Math.min(Number(paidAmount), nextBilled))
        : Math.min(currentPaid, nextBilled);

    payment.amount = nextBilled;
    payment.paidAmount = nextPaid;
    if (dueDate) payment.dueDate = dueDate;
    if (month) payment.month = month;

    if (nextPaid >= nextBilled) {
      payment.status = "Paid";
      if (!payment.paidAt) payment.paidAt = new Date();
    } else if (nextPaid > 0) {
      payment.status = "Partial";
    } else {
      payment.status = "Pending";
    }

    await payment.save();

    const populated = await payment
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.json(formatInvoice(populated));
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to update billing details" });
  }
});

// PATCH /api/payments/:id/pay — Tenant pays full or partial remaining rent
router.patch("/:id/pay", protect, async (req, res) => {
  try {
    const { paymentMethod, payAmount } = req.body;
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment invoice not found" });
    }
    if (String(payment.tenant) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to pay this invoice" });
    }

    const billed = Number(payment.amount || 0);
    const alreadyPaid = Number(payment.paidAmount || (payment.status === "Paid" ? billed : 0));
    const remainingBefore = Math.max(0, billed - alreadyPaid);

    if (remainingBefore <= 0) {
      return res.status(400).json({ message: "This invoice is already paid in full" });
    }

    // If payAmount is omitted, pay the full remaining balance; otherwise pay specified amount
    const paymentNow =
      payAmount !== undefined ? Number(payAmount) : remainingBefore;

    if (Number.isNaN(paymentNow) || paymentNow <= 0) {
      return res.status(400).json({ message: "Payment amount must be greater than 0" });
    }
    if (paymentNow > remainingBefore) {
      return res.status(400).json({
        message: `Amount exceeds remaining rent (₹${remainingBefore})`,
      });
    }

    const updatedPaid = alreadyPaid + paymentNow;
    payment.paidAmount = updatedPaid;
    payment.paymentMethod = paymentMethod || "UPI";
    payment.transactionId = `TXN${Date.now().toString().slice(-8)}`;
    payment.paidAt = new Date();
    payment.status = updatedPaid >= billed ? "Paid" : "Partial";

    await payment.save();

    const populated = await payment
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.json({
      ...formatInvoice(populated),
      paidNow: paymentNow,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Payment processing failed" });
  }
});

module.exports = router;