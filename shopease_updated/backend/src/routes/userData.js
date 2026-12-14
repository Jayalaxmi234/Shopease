import { Router } from "express";
import { body, param } from "express-validator";
import mongoose from "mongoose";
import { Product, User } from "../models.js";
import { protect, validate } from "../middleware.js";

const r = Router();

function formatCart(user) {
  return (user.cart || [])
    .filter((item) => item.product)
    .map((item) => ({
      _id: item.product._id,
      name: item.product.name,
      brand: item.product.brand,
      price: item.product.price,
      mrp: item.product.mrp,
      image: item.product.image,
      category: item.product.category,
      stock: item.product.stock,
      deliveryDays: item.product.deliveryDays,
      assured: item.product.assured,
      quantity: Math.min(item.quantity, Math.max(item.product.stock, 1)),
      variant: item.variant || "",
    }));
}

r.get("/cart", protect, async (req, res, next) => {
  try {
    const u = await User.findById(req.user._id).populate("cart.product");
    res.json(formatCart(u));
  } catch (e) {
    next(e);
  }
});

r.post(
  "/cart",
  protect,
  [
    body("productId").isMongoId(),
    body("quantity").isInt({ min: 0, max: 50 }).toInt(),
    body("variant").optional().isString().isLength({ max: 60 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { productId, quantity, variant = "" } = req.body;
      const product = await Product.findById(productId);
      if (!product) return res.status(404).json({ message: "Product not found" });

      const u = await User.findById(req.user._id);
      const idx = u.cart.findIndex(
        (c) => String(c.product) === productId && (c.variant || "") === variant
      );

      if (quantity <= 0) {
        if (idx >= 0) u.cart.splice(idx, 1);
      } else {
        const clampedQty = Math.min(quantity, product.stock);
        if (clampedQty <= 0) {
          return res.status(409).json({ message: "Product is out of stock" });
        }
        if (idx >= 0) {
          u.cart[idx].quantity = clampedQty;
        } else {
          u.cart.push({ product: product._id, quantity: clampedQty, variant });
        }
      }
      await u.save();
      await u.populate("cart.product");
      res.json(formatCart(u));
    } catch (e) {
      next(e);
    }
  }
);

r.put("/cart/sync", protect, async (req, res, next) => {
  try {
    const incoming = Array.isArray(req.body.items) ? req.body.items : [];
    const u = await User.findById(req.user._id);

    for (const item of incoming) {
      if (!mongoose.isValidObjectId(item.productId)) continue;
      const qty = Number(item.quantity) || 1;
      const variant = typeof item.variant === "string" ? item.variant.slice(0, 60) : "";
      const prod = await Product.findById(item.productId);
      if (!prod || prod.stock <= 0) continue;

      const idx = u.cart.findIndex(
        (c) => String(c.product) === String(prod._id) && (c.variant || "") === variant
      );
      if (idx >= 0) {
        u.cart[idx].quantity = Math.min(Math.max(u.cart[idx].quantity, qty), prod.stock);
      } else {
        u.cart.push({ product: prod._id, quantity: Math.min(qty, prod.stock), variant });
      }
    }

    await u.save();
    await u.populate("cart.product");
    res.json(formatCart(u));
  } catch (e) {
    next(e);
  }
});

r.delete("/cart", protect, async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $set: { cart: [] } });
    res.json([]);
  } catch (e) {
    next(e);
  }
});

r.get("/wishlist", protect, async (req, res, next) => {
  try {
    const u = await User.findById(req.user._id).populate("wishlist");
    res.json((u.wishlist || []).filter(Boolean));
  } catch (e) {
    next(e);
  }
});

r.post(
  "/wishlist/:productId",
  protect,
  param("productId").isMongoId(),
  validate,
  async (req, res, next) => {
    try {
      const { productId } = req.params;
      const exists = await Product.exists({ _id: productId });
      if (!exists) return res.status(404).json({ message: "Product not found" });

      const u = await User.findById(req.user._id);
      const idx = u.wishlist.findIndex((id) => String(id) === productId);
      if (idx >= 0) {
        u.wishlist.splice(idx, 1);
      } else {
        u.wishlist.unshift(productId);
      }
      await u.save();
      await u.populate("wishlist");
      res.json((u.wishlist || []).filter(Boolean));
    } catch (e) {
      next(e);
    }
  }
);

r.put("/wishlist/sync", protect, async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body.productIds) ? req.body.productIds : [];
    const u = await User.findById(req.user._id);
    const existing = new Set(u.wishlist.map((id) => String(id)));
    for (const id of ids) {
      if (mongoose.isValidObjectId(id) && !existing.has(String(id))) {
        if (await Product.exists({ _id: id })) {
          u.wishlist.push(id);
          existing.add(String(id));
        }
      }
    }
    await u.save();
    await u.populate("wishlist");
    res.json((u.wishlist || []).filter(Boolean));
  } catch (e) {
    next(e);
  }
});

r.get("/recently-viewed", protect, async (req, res, next) => {
  try {
    const u = await User.findById(req.user._id).populate("recentlyViewed");
    res.json((u.recentlyViewed || []).filter(Boolean));
  } catch (e) {
    next(e);
  }
});

r.post(
  "/recently-viewed/:productId",
  protect,
  param("productId").isMongoId(),
  validate,
  async (req, res, next) => {
    try {
      const { productId } = req.params;
      if (!(await Product.exists({ _id: productId }))) {
        return res.status(404).json({ message: "Product not found" });
      }
      const u = await User.findById(req.user._id);
      u.recentlyViewed = [
        productId,
        ...u.recentlyViewed.filter((id) => String(id) !== productId),
      ].slice(0, 12);
      await u.save();
      await u.populate("recentlyViewed");
      res.json((u.recentlyViewed || []).filter(Boolean));
    } catch (e) {
      next(e);
    }
  }
);

export default r;
