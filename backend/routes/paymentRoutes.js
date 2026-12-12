const express = require("express");
const router = express.Router();
const Payment = require("../models/Payment");
const Property = require("../models/Property");
const User = require("../models/User");
const { protect } = require("../middleware/authMiddleware");

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(403).json({ message: "Admin access required" });
};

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
    tenantEmail: obj.tenantEmail || obj.tenant?.email || "",
  };
}

// GET /api/payments/my — Logged-in tenant's rent invoices + remaining balance
router.get("/my", protect, async (req, res) => {
  try {
    const payments = await Payment.find({ tenant: req.user._id })
      .populate("property", "title city address rentAmount imageUrl")
      .sort({ createdAt: -1 });

    const formatted = payments.map(formatInvoice);
    const totalRemaining = formatted.reduce(
      (sum, item) => sum + item.remainingAmount,
      0
    );

    res.json({
      invoices: formatted,
      totalRemaining,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to fetch payments" });
  }
});

// GET /api/payments — Admin & Owner get all user payments/invoices; Tenant gets own
router.get("/", protect, async (req, res) => {
  try {
    const filter =
      req.user.role === "admin" || req.user.role === "owner"
        ? {}
        : { tenant: req.user._id };

    const payments = await Payment.find(filter)
      .populate("tenant", "name email")
      .populate("property", "title city rentAmount ownerId")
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
    res
      .status(500)
      .json({ message: err.message || "Failed to fetch payments" });
  }
});

// POST /api/payments — Tenant books & pays (or Admin creates an invoice)
router.post("/", protect, async (req, res) => {
  try {
    const {
      tenantId,
      tenantEmail,
      propertyId,
      month,
      amount,
      paidAmount,
      paymentMethod,
      dueDate,
      status: requestedStatus,
    } = req.body;

    if (!propertyId) {
      return res.status(400).json({ message: "propertyId is required" });
    }

    const prop = await Property.findById(propertyId);
    if (!prop) {
      return res.status(404).json({ message: "Property not found" });
    }

    const billed = Number(amount ?? prop.rentAmount ?? 0);
    if (billed <= 0) {
      return res
        .status(400)
        .json({ message: "Billed rent amount must be greater than 0" });
    }

    const rawPaid =
      paidAmount !== undefined
        ? Number(paidAmount)
        : requestedStatus === "Paid"
        ? billed
        : 0;
    const initialPaid = Math.max(0, Math.min(rawPaid, billed));

    let status = "Pending";
    if (initialPaid >= billed) status = "Paid";
    else if (initialPaid > 0) status = "Partial";

    const invoice = await Payment.create({
      tenant: tenantId || req.user._id,
      tenantEmail: (tenantEmail || req.user?.email || "").trim().toLowerCase(),
      ownerId: prop.ownerId,
      property: prop._id,
      month:
        month ||
        new Date().toLocaleString("en-IN", { month: "long", year: "numeric" }),
      amount: billed,
      paidAmount: initialPaid,
      paymentMethod: paymentMethod || "UPI",
      transactionId:
        initialPaid > 0 ? `TXN${Date.now().toString().slice(-8)}` : undefined,
      dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status,
      paidAt: initialPaid >= billed ? new Date() : undefined,
    });

    const populated = await Payment.findById(invoice._id)
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.status(201).json(formatInvoice(populated || invoice));
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to create rent invoice" });
  }
});

// POST /api/payments/assign-invoice — Owner assigns tenant email and sends invoice
router.post("/assign-invoice", protect, async (req, res) => {
  try {
    const { propertyId, tenantEmail, month, amount } = req.body;
    if (!propertyId || !tenantEmail) {
      return res
        .status(400)
        .json({ message: "propertyId and tenantEmail are required" });
    }

    const prop = await Property.findById(propertyId);
    if (!prop) {
      return res.status(404).json({ message: "Property not found" });
    }

    const normalizedEmail = tenantEmail.trim().toLowerCase();
    const tenantUser = await User.findOne({ email: normalizedEmail });

    const billed = Number(amount ?? prop.rentAmount ?? 0);
    const invoice = await Payment.create({
      tenant: tenantUser ? tenantUser._id : req.user._id,
      tenantEmail: normalizedEmail,
      ownerId: prop.ownerId,
      property: prop._id,
      month:
        month ||
        new Date().toLocaleString("en-IN", { month: "long", year: "numeric" }),
      amount: billed,
      paidAmount: 0,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "Pending",
    });

    if (tenantUser) {
      prop.tenantId = tenantUser._id;
      prop.status = "Rented";
      await prop.save();
    }

    const populated = await Payment.findById(invoice._id)
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.status(201).json({ invoice: formatInvoice(populated || invoice) });
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to assign tenant and invoice" });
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

    const nextBilled =
      amount !== undefined ? Number(amount) : Number(payment.amount || 0);
    if (nextBilled <= 0) {
      return res
        .status(400)
        .json({ message: "Billed amount must be greater than 0" });
    }

    const currentPaid = Number(
      payment.paidAmount || (payment.status === "Paid" ? payment.amount : 0)
    );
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

    const populated = await Payment.findById(payment._id)
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.json(formatInvoice(populated || payment));
  } catch (err) {
    res
      .status(500)
      .json({ message: err.message || "Failed to update billing details" });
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
    if (
      String(payment.tenant) !== String(req.user._id) &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to pay this invoice" });
    }

    const billed = Number(payment.amount || 0);
    const alreadyPaid = Number(
      payment.paidAmount || (payment.status === "Paid" ? billed : 0)
    );
    const remainingBefore = Math.max(0, billed - alreadyPaid);

    if (remainingBefore <= 0) {
      return res
        .status(400)
        .json({ message: "This invoice is already paid in full" });
    }

    const paymentNow =
      payAmount !== undefined ? Number(payAmount) : remainingBefore;

    if (Number.isNaN(paymentNow) || paymentNow <= 0) {
      return res
        .status(400)
        .json({ message: "Payment amount must be greater than 0" });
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

    const populated = await Payment.findById(payment._id)
      .populate("tenant", "name email")
      .populate("property", "title city address rentAmount");

    res.json({
      ...formatInvoice(populated || payment),
      paidNow: paymentNow,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Payment processing failed" });
  }
});

module.exports = router;