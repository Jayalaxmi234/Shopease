import { Router } from "express";
import { body, param } from "express-validator";
import { Coupon } from "../models.js";
import { admin, protect, validate } from "../middleware.js";

const r = Router();

export function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return 0;
  if (subtotal < (coupon.minOrderAmount || 0)) return 0;

  let discount = 0;
  if (coupon.discountType === "percent") {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.min(discount, subtotal);
}

r.get("/", async (req, res, next) => {
  try {
    const now = new Date();
    const list = await Coupon.find({
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    }).sort({ discountValue: -1 });
    res.json(list);
  } catch (e) {
    next(e);
  }
});

r.post(
  "/validate",
  [
    body("code").trim().notEmpty(),
    body("subtotal").isFloat({ min: 0 }).toFloat(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const code = req.body.code.toUpperCase();
      const subtotal = req.body.subtotal;
      const coupon = await Coupon.findOne({ code, isActive: true });
      if (!coupon) {
        return res.status(404).json({ message: "Invalid or inactive coupon code" });
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        return res.status(400).json({ message: "This coupon has expired" });
      }
      if (subtotal < (coupon.minOrderAmount || 0)) {
        return res.status(400).json({
          message: `Minimum order of ₹${coupon.minOrderAmount} required for ${coupon.code}`,
        });
      }
      const discount = calculateCouponDiscount(coupon, subtotal);
      res.json({
        code: coupon.code,
        description: coupon.description,
        discount,
      });
    } catch (e) {
      next(e);
    }
  }
);

r.post(
  "/",
  protect,
  admin,
  [
    body("code").trim().isLength({ min: 3, max: 24 }),
    body("description").trim().isLength({ min: 3, max: 200 }),
    body("discountType").isIn(["percent", "flat"]),
    body("discountValue").isFloat({ min: 1 }).toFloat(),
    body("minOrderAmount").optional().isFloat({ min: 0 }).toFloat(),
    body("maxDiscount").optional().isFloat({ min: 0 }).toFloat(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const created = await Coupon.create({
        code: req.body.code.toUpperCase(),
        description: req.body.description,
        discountType: req.body.discountType,
        discountValue: req.body.discountValue,
        minOrderAmount: req.body.minOrderAmount || 0,
        maxDiscount: req.body.maxDiscount || 0,
      });
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  }
);

r.delete("/:id", protect, admin, param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const deleted = await Coupon.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Coupon not found" });
    res.json({ message: "Coupon deleted" });
  } catch (e) {
    next(e);
  }
});

export default r;
