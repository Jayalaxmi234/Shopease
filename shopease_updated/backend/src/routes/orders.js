import { Router } from "express";
import { body, param } from "express-validator";
import mongoose from "mongoose";
import { Coupon, Order, Product, User } from "../models.js";
import { admin, protect, validate } from "../middleware.js";
import { calculateCouponDiscount } from "./coupons.js";

const r = Router();

r.post("/", protect, async (req, res, next) => {
  const { items, shippingAddress, couponCode, paymentMethod = "COD", clearCart = false } =
    req.body;

  if (!Array.isArray(items) || !items.length || items.length > 30) {
    return res.status(400).json({ message: "Cart must contain 1–30 items" });
  }
  if (
    typeof shippingAddress !== "string" ||
    shippingAddress.trim().length < 8 ||
    shippingAddress.length > 500
  ) {
    return res.status(400).json({ message: "Enter a valid delivery address" });
  }

  const allowedPayments = ["COD", "UPI", "CARD", "NETBANKING"];
  const chosenPayment = allowedPayments.includes(paymentMethod) ? paymentMethod : "COD";

  try {
    const verified = [];
    let subtotal = 0;
    let maxDeliveryDays = 2;

    for (const item of items) {
      if (
        !mongoose.isValidObjectId(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 50
      ) {
        return res.status(400).json({ message: "Invalid cart item" });
      }
      const p = await Product.findById(item.productId);
      if (!p) return res.status(404).json({ message: "Product no longer exists" });

      maxDeliveryDays = Math.max(maxDeliveryDays, p.deliveryDays || 2);
      verified.push({
        productId: p._id,
        name: p.name,
        price: p.price,
        image: p.image,
        variant: typeof item.variant === "string" ? item.variant.slice(0, 60) : "",
        quantity: item.quantity,
      });
      subtotal += p.price * item.quantity;
    }

    let discount = 0;
    let appliedCode = "";
    if (typeof couponCode === "string" && couponCode.trim()) {
      const coupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        isActive: true,
      });
      if (!coupon) {
        return res.status(400).json({ message: "Invalid or inactive coupon code" });
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        return res.status(400).json({ message: "Coupon has expired" });
      }
      if (subtotal < (coupon.minOrderAmount || 0)) {
        return res.status(400).json({
          message: `Minimum order of ₹${coupon.minOrderAmount} required for ${coupon.code}`,
        });
      }
      discount = calculateCouponDiscount(coupon, subtotal);
      appliedCode = coupon.code;
    }

    const deliveryFee = 0;
    const total = Math.max(0, subtotal - discount + deliveryFee);

    const reserved = [];
    for (const i of verified) {
      const p = await Product.findOneAndUpdate(
        { _id: i.productId, stock: { $gte: i.quantity } },
        { $inc: { stock: -i.quantity, soldCount: i.quantity } },
        { new: true }
      );
      if (!p) {
        for (const x of reserved) {
          await Product.updateOne(
            { _id: x.productId },
            { $inc: { stock: x.quantity, soldCount: -x.quantity } }
          );
        }
        return res.status(409).json({ message: `Insufficient stock for ${i.name}` });
      }
      reserved.push(i);
    }

    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + maxDeliveryDays);

    try {
      const order = await Order.create({
        user: req.user._id,
        items: verified.map((i) => ({
          product: i.productId,
          name: i.name,
          price: i.price,
          image: i.image,
          variant: i.variant,
          quantity: i.quantity,
        })),
        subtotal,
        discount,
        deliveryFee,
        couponCode: appliedCode,
        total,
        shippingAddress: shippingAddress.trim(),
        paymentMethod: chosenPayment,
        paymentStatus: chosenPayment === "COD" ? "Pending" : "Paid",
        trackingHistory: [
          {
            status: "Placed",
            note: `Order placed via ${chosenPayment}${appliedCode ? ` (Coupon ${appliedCode} applied)` : ""}`,
            timestamp: new Date(),
          },
        ],
        estimatedDelivery,
      });

      if (clearCart) {
        await User.findByIdAndUpdate(req.user._id, { $set: { cart: [] } });
      }

      res.status(201).json(order);
    } catch (e) {
      for (const x of reserved) {
        await Product.updateOne(
          { _id: x.productId },
          { $inc: { stock: x.quantity, soldCount: -x.quantity } }
        );
      }
      throw e;
    }
  } catch (e) {
    next(e);
  }
});

r.get("/my", protect, async (req, res, next) => {
  try {
    res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
  } catch (e) {
    next(e);
  }
});

r.get("/admin/analytics", protect, admin, async (req, res, next) => {
  try {
    const [
      revenueAgg,
      statusAgg,
      totalUsers,
      totalProducts,
      lowStockProducts,
      topProducts,
      categoryRevenue,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" },
            totalOrders: { $sum: 1 },
            avgOrderValue: { $avg: "$total" },
          },
        },
      ]),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      User.countDocuments({ role: "customer" }),
      Product.countDocuments(),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8),
      Product.find().sort({ soldCount: -1 }).limit(6),
      Product.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            totalStock: { $sum: "$stock" },
            soldUnits: { $sum: "$soldCount" },
          },
        },
        { $sort: { soldUnits: -1 } },
      ]),
    ]);

    const statusCounts = {};
    for (const s of statusAgg) statusCounts[s._id] = s.count;

    res.json({
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      activeOrders: revenueAgg[0]?.totalOrders || 0,
      avgOrderValue: Math.round(revenueAgg[0]?.avgOrderValue || 0),
      totalUsers,
      totalProducts,
      statusCounts,
      lowStockProducts,
      topProducts,
      categoryStats: categoryRevenue,
    });
  } catch (e) {
    next(e);
  }
});

r.get("/", protect, admin, async (req, res, next) => {
  try {
    res.json(
      await Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(200)
    );
  } catch (e) {
    next(e);
  }
});

r.get("/:id", protect, param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (
      String(order.user?._id || order.user) !== String(req.user._id) &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(order);
  } catch (e) {
    next(e);
  }
});

r.patch(
  "/:id/cancel",
  protect,
  param("id").isMongoId(),
  body("reason").optional().isString().isLength({ max: 300 }),
  validate,
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ message: "Order not found" });
      if (String(order.user) !== String(req.user._id) && req.user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }
      if (!["Placed", "Processing"].includes(order.status)) {
        return res
          .status(400)
          .json({ message: `Cannot cancel order already in ${order.status} status` });
      }

      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity, soldCount: -item.quantity } }
        );
      }

      order.status = "Cancelled";
      order.cancelReason = req.body.reason || "Cancelled by customer";
      if (order.paymentStatus === "Paid") {
        order.paymentStatus = "Refunded";
      }
      order.trackingHistory.push({
        status: "Cancelled",
        note: order.cancelReason,
        timestamp: new Date(),
      });
      await order.save();
      res.json(order);
    } catch (e) {
      next(e);
    }
  }
);

r.patch(
  "/:id/status",
  protect,
  admin,
  param("id").isMongoId(),
  body("status").isIn(["Placed", "Processing", "Shipped", "Delivered", "Cancelled"]),
  validate,
  async (req, res, next) => {
    try {
      const existing = await Order.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: "Order not found" });

      const newStatus = req.body.status;
      if (newStatus === "Cancelled" && existing.status !== "Cancelled") {
        for (const item of existing.items) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity, soldCount: -item.quantity } }
          );
        }
        if (existing.paymentStatus === "Paid") {
          existing.paymentStatus = "Refunded";
        }
      }

      if (newStatus === "Delivered" && existing.paymentMethod === "COD") {
        existing.paymentStatus = "Paid";
      }

      existing.status = newStatus;
      existing.trackingHistory.push({
        status: newStatus,
        note: req.body.note || `Order status updated to ${newStatus}`,
        timestamp: new Date(),
      });
      await existing.save();
      res.json(existing);
    } catch (e) {
      next(e);
    }
  }
);

export default r;
