import { Router } from "express";
import { body, param } from "express-validator";
import { Order, Product, Question, Review } from "../models.js";
import { admin, protect, validate } from "../middleware.js";

const r = Router();

const rules = [
  body("name").trim().isLength({ min: 2, max: 140 }),
  body("price").isFloat({ min: 0 }).toFloat(),
  body("stock").isInt({ min: 0 }).toInt(),
  body("mrp").optional({ values: "falsy" }).isFloat({ min: 0 }).toFloat(),
  body("brand").optional().trim().isLength({ max: 60 }),
  body("description").optional().isString().isLength({ max: 2500 }),
  body("image").optional({ values: "falsy" }).isURL(),
  body("images").optional().isArray(),
  body("category").optional().isString().trim(),
  body("subCategory").optional().isString().trim(),
  body("highlights").optional().isArray(),
  body("specs").optional().isObject(),
  body("variants").optional().isObject(),
  body("isFeatured").optional().isBoolean(),
  body("isDealOfDay").optional().isBoolean(),
  body("assured").optional().isBoolean(),
  body("deliveryDays").optional().isInt({ min: 1, max: 14 }).toInt(),
];

const SORT_MAP = {
  featured: { isFeatured: -1, soldCount: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  "price-low": { price: 1 },
  "price-high": { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  bestseller: { soldCount: -1, rating: -1 },
  name: { name: 1 },
};

async function recalculateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id: "$product",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);
  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      rating: Math.round(stats[0].avgRating * 10) / 10,
      numReviews: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, { rating: 4.2, numReviews: 0 });
  }
}

r.get("/meta", async (req, res, next) => {
  try {
    const [categories, brands, priceBounds, dealCount, totalProducts] = await Promise.all([
      Product.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 }, sampleImage: { $first: "$image" } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Product.aggregate([
        { $match: { brand: { $nin: [null, ""] } } },
        { $group: { _id: "$brand", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Product.aggregate([
        { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } },
      ]),
      Product.countDocuments({ isDealOfDay: true }),
      Product.countDocuments(),
    ]);

    res.json({
      totalProducts,
      dealCount,
      categories: categories.map((c) => ({
        name: c._id,
        count: c.count,
        image: c.sampleImage,
      })),
      brands: brands.map((b) => ({ name: b._id, count: b.count })),
      priceRange: priceBounds[0]
        ? { min: priceBounds[0].min, max: priceBounds[0].max }
        : { min: 0, max: 10000 },
    });
  } catch (e) {
    next(e);
  }
});

r.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== "All") {
      filter.category = req.query.category;
    }
    if (req.query.subCategory) {
      filter.subCategory = req.query.subCategory;
    }
    if (req.query.brand) {
      const brands = String(req.query.brand)
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean);
      if (brands.length) filter.brand = { $in: brands };
    }
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
    }
    if (req.query.minRating) {
      filter.rating = { $gte: Number(req.query.minRating) };
    }
    if (req.query.inStock === "true") {
      filter.stock = { $gt: 0 };
    }
    if (req.query.deal === "true") {
      filter.isDealOfDay = true;
    }
    if (req.query.featured === "true") {
      filter.isFeatured = true;
    }
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = { $regex: escaped, $options: "i" };
      filter.$or = [
        { name: regex },
        { brand: regex },
        { category: regex },
        { subCategory: regex },
        { description: regex },
      ];
    }

    const sortKey = req.query.sort || "newest";
    const sort = SORT_MAP[sortKey] || SORT_MAP.newest;
    const limit = Math.min(Number(req.query.limit) || 120, 200);

    const list = await Product.find(filter).sort(sort).limit(limit);
    res.json(list);
  } catch (e) {
    next(e);
  }
});

r.get("/:id", param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: "Product not found" });
    res.json(p);
  } catch (e) {
    next(e);
  }
});

r.get("/:id/related", param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: "Product not found" });
    const related = await Product.find({
      _id: { $ne: p._id },
      category: p.category,
    })
      .sort({ rating: -1, soldCount: -1 })
      .limit(8);
    res.json(related);
  } catch (e) {
    next(e);
  }
});

r.get("/:id/reviews", param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: "Product not found" });

    const [reviews, breakdownAgg] = await Promise.all([
      Review.find({ product: p._id }).sort({ helpfulCount: -1, createdAt: -1 }).limit(50),
      Review.aggregate([
        { $match: { product: p._id } },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
      ]),
    ]);

    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of breakdownAgg) {
      breakdown[row._id] = row.count;
    }

    res.json({
      rating: p.rating,
      numReviews: p.numReviews,
      breakdown,
      reviews,
    });
  } catch (e) {
    next(e);
  }
});

r.post(
  "/:id/reviews",
  protect,
  param("id").isMongoId(),
  [
    body("rating").isInt({ min: 1, max: 5 }).toInt(),
    body("title").optional().trim().isLength({ max: 120 }),
    body("comment").trim().isLength({ min: 4, max: 1500 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ message: "Product not found" });

      const hasPurchased = await Order.exists({
        user: req.user._id,
        status: { $ne: "Cancelled" },
        "items.product": product._id,
      });

      const review = await Review.findOneAndUpdate(
        { product: product._id, user: req.user._id },
        {
          product: product._id,
          user: req.user._id,
          userName: req.user.name,
          rating: req.body.rating,
          title: req.body.title || "",
          comment: req.body.comment,
          verifiedPurchase: Boolean(hasPurchased),
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      await recalculateProductRating(product._id);
      const updated = await Product.findById(product._id);
      res.status(201).json({
        review,
        rating: updated.rating,
        numReviews: updated.numReviews,
      });
    } catch (e) {
      next(e);
    }
  }
);

r.post(
  "/:id/reviews/:reviewId/helpful",
  protect,
  [param("id").isMongoId(), param("reviewId").isMongoId()],
  validate,
  async (req, res, next) => {
    try {
      const rev = await Review.findOne({
        _id: req.params.reviewId,
        product: req.params.id,
      });
      if (!rev) return res.status(404).json({ message: "Review not found" });

      const idx = rev.helpfulBy.findIndex((u) => String(u) === String(req.user._id));
      if (idx >= 0) {
        rev.helpfulBy.splice(idx, 1);
      } else {
        rev.helpfulBy.push(req.user._id);
      }
      rev.helpfulCount = rev.helpfulBy.length;
      await rev.save();
      res.json(rev);
    } catch (e) {
      next(e);
    }
  }
);

r.get("/:id/questions", param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const questions = await Question.find({ product: req.params.id })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json(questions);
  } catch (e) {
    next(e);
  }
});

r.post(
  "/:id/questions",
  protect,
  param("id").isMongoId(),
  body("question").trim().isLength({ min: 5, max: 500 }),
  validate,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ message: "Product not found" });
      const q = await Question.create({
        product: product._id,
        user: req.user._id,
        userName: req.user.name,
        question: req.body.question,
      });
      res.status(201).json(q);
    } catch (e) {
      next(e);
    }
  }
);

r.post(
  "/:id/questions/:questionId/answers",
  protect,
  [
    param("id").isMongoId(),
    param("questionId").isMongoId(),
    body("answer").trim().isLength({ min: 2, max: 1000 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const q = await Question.findOne({
        _id: req.params.questionId,
        product: req.params.id,
      });
      if (!q) return res.status(404).json({ message: "Question not found" });
      q.answers.push({
        user: req.user._id,
        userName: req.user.name,
        role: req.user.role,
        answer: req.body.answer,
      });
      await q.save();
      res.status(201).json(q);
    } catch (e) {
      next(e);
    }
  }
);

r.post("/", protect, admin, rules, validate, async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (!payload.mrp || payload.mrp < payload.price) {
      payload.mrp = Math.round(payload.price * 1.25);
    }
    if (!payload.images?.length && payload.image) {
      payload.images = [payload.image];
    }
    res.status(201).json(await Product.create(payload));
  } catch (e) {
    next(e);
  }
});

r.put(
  "/:id",
  protect,
  admin,
  param("id").isMongoId(),
  rules,
  validate,
  async (req, res, next) => {
    try {
      const p = await Product.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!p) return res.status(404).json({ message: "Product not found" });
      res.json(p);
    } catch (e) {
      next(e);
    }
  }
);

r.delete("/:id", protect, admin, param("id").isMongoId(), validate, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ message: "Product not found" });
    await Promise.all([
      Review.deleteMany({ product: p._id }),
      Question.deleteMany({ product: p._id }),
    ]);
    res.json({ message: "Product deleted" });
  } catch (e) {
    next(e);
  }
});

export default r;
