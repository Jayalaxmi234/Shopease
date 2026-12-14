import { Router } from "express";
import { body, param } from "express-validator";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models.js";
import { protect, validate } from "../middleware.js";

const r = Router();
const signToken = (u) =>
  jwt.sign({ id: u._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30m",
  });

const serializeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone || "",
  addresses: u.addresses || [],
});

r.post(
  "/register",
  [
    body("name").trim().escape().isLength({ min: 2, max: 80 }),
    body("email").isEmail().normalizeEmail(),
    body("password")
      .isLength({ min: 10, max: 128 })
      .matches(/[a-z]/)
      .withMessage("Password needs a lowercase letter")
      .matches(/[A-Z]/)
      .withMessage("Password needs an uppercase letter")
      .matches(/[0-9]/)
      .withMessage("Password needs a number")
      .matches(/[@$!%*?&]/)
      .withMessage("Password needs a special character"),
  ],
  validate,
  async (req, res, next) => {
    try {
      const email = req.body.email.toLowerCase();
      if (await User.exists({ email }))
        return res.status(409).json({ message: "Email already registered" });
      const u = await User.create({
        name: req.body.name,
        email,
        password: await bcrypt.hash(req.body.password, 12),
      });
      res.status(201).json({ token: signToken(u), user: serializeUser(u) });
    } catch (e) {
      next(e);
    }
  }
);

r.post(
  "/login",
  [body("email").isEmail(), body("password").isString().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const u = await User.findOne({ email: req.body.email.toLowerCase() });
      if (!u || !(await bcrypt.compare(req.body.password, u.password)))
        return res.status(401).json({ message: "Incorrect email or password" });
      res.json({ token: signToken(u), user: serializeUser(u) });
    } catch (e) {
      next(e);
    }
  }
);

r.get("/me", protect, async (req, res, next) => {
  try {
    const u = await User.findById(req.user._id).select("-password");
    if (!u) return res.status(404).json({ message: "Account not found" });
    res.json(serializeUser(u));
  } catch (e) {
    next(e);
  }
});

r.put(
  "/profile",
  protect,
  [
    body("name").optional().trim().isLength({ min: 2, max: 80 }),
    body("phone").optional().trim().isLength({ max: 20 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name) updates.name = req.body.name;
      if (req.body.phone !== undefined) updates.phone = req.body.phone;
      const u = await User.findByIdAndUpdate(req.user._id, updates, {
        new: true,
        runValidators: true,
      }).select("-password");
      res.json(serializeUser(u));
    } catch (e) {
      next(e);
    }
  }
);

const addressRules = [
  body("label").optional().isIn(["Home", "Work", "Other"]),
  body("fullName").trim().isLength({ min: 2, max: 80 }),
  body("phone").trim().isLength({ min: 6, max: 20 }),
  body("street").trim().isLength({ min: 5, max: 240 }),
  body("city").trim().isLength({ min: 2, max: 80 }),
  body("state").trim().isLength({ min: 2, max: 80 }),
  body("pincode").trim().isLength({ min: 4, max: 12 }),
];

r.post("/addresses", protect, addressRules, validate, async (req, res, next) => {
  try {
    const u = await User.findById(req.user._id);
    const isDefault = Boolean(req.body.isDefault) || u.addresses.length === 0;
    if (isDefault) {
      u.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    u.addresses.push({
      label: req.body.label || "Home",
      fullName: req.body.fullName,
      phone: req.body.phone,
      street: req.body.street,
      city: req.body.city,
      state: req.body.state,
      pincode: req.body.pincode,
      isDefault,
    });
    await u.save();
    res.status(201).json(u.addresses);
  } catch (e) {
    next(e);
  }
});

r.patch(
  "/addresses/:addressId/default",
  protect,
  param("addressId").isMongoId(),
  validate,
  async (req, res, next) => {
    try {
      const u = await User.findById(req.user._id);
      const target = u.addresses.id(req.params.addressId);
      if (!target) return res.status(404).json({ message: "Address not found" });
      u.addresses.forEach((a) => {
        a.isDefault = String(a._id) === req.params.addressId;
      });
      await u.save();
      res.json(u.addresses);
    } catch (e) {
      next(e);
    }
  }
);

r.delete(
  "/addresses/:addressId",
  protect,
  param("addressId").isMongoId(),
  validate,
  async (req, res, next) => {
    try {
      const u = await User.findById(req.user._id);
      const target = u.addresses.id(req.params.addressId);
      if (!target) return res.status(404).json({ message: "Address not found" });
      const wasDefault = target.isDefault;
      target.deleteOne();
      if (wasDefault && u.addresses.length > 0) {
        u.addresses[0].isDefault = true;
      }
      await u.save();
      res.json(u.addresses);
    } catch (e) {
      next(e);
    }
  }
);

export default r;
