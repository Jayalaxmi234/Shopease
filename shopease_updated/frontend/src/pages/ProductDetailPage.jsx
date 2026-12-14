import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  HelpCircle,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  ThumbsUp,
  Truck,
  Zap,
} from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import ProductCard from "../components/ProductCard";
import { calcDiscount, deliveryDateText, FALLBACK_IMG, formatCount, money } from "../utils";

export default function ProductDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const {
    user,
    pincode,
    addToCart,
    isWishlisted,
    toggleWishlist,
    trackView,
    notify,
  } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviewsData, setReviewsData] = useState({
    rating: 4.2,
    numReviews: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: [],
  });
  const [questions, setQuestions] = useState([]);
  const [activeImg, setActiveImg] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revBusy, setRevBusy] = useState(false);

  // Question / Answer forms
  const [qText, setQText] = useState("");
  const [qBusy, setQBusy] = useState(false);
  const [ansTarget, setAnsTarget] = useState(null);
  const [ansText, setAnsText] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setLoading(true);
    setError("");
    Promise.all([
      api.get(`/products/${id}`),
      api.get(`/products/${id}/related`),
      api.get(`/products/${id}/reviews`),
      api.get(`/products/${id}/questions`),
      api.get("/coupons"),
    ])
      .then(([pRes, relRes, revRes, qRes, cRes]) => {
        const p = pRes.data;
        setProduct(p);
        setActiveImg(p.images?.[0] || p.image);
        setSelectedColor(p.variants?.colors?.[0] || "");
        setSelectedSize(p.variants?.sizes?.[0] || "");
        setRelated(relRes.data || []);
        setReviewsData(revRes.data);
        setQuestions(qRes.data || []);
        setCoupons(cRes.data || []);
        trackView(p);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Product not found");
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="container-xl page-pad">
        <div className="empty-box">Loading product details…</div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="container-xl page-pad">
        <div className="empty-box">
          <h2>{error || "Product not found"}</h2>
          <Link to="/" className="btn-primary-link">
            Back to Storefront
          </Link>
        </div>
      </main>
    );
  }

  const gallery =
    product.images?.length > 0 ? product.images : [product.image];
  const discount = calcDiscount(product.price, product.mrp);
  const variantLabel = [selectedColor, selectedSize].filter(Boolean).join(" / ");
  const wished = isWishlisted(product._id);

  async function submitReview(e) {
    e.preventDefault();
    if (!user) return nav("/login");
    setRevBusy(true);
    try {
      await api.post(`/products/${id}/reviews`, {
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      const { data } = await api.get(`/products/${id}/reviews`);
      setReviewsData(data);
      setRevTitle("");
      setRevComment("");
      notify("Thank you! Your review has been saved to MongoDB.", "success");
    } catch (err) {
      notify(err.response?.data?.message || "Could not submit review", "error");
    } finally {
      setRevBusy(false);
    }
  }

  async function toggleHelpful(reviewId) {
    if (!user) return nav("/login");
    try {
      await api.post(`/products/${id}/reviews/${reviewId}/helpful`);
      const { data } = await api.get(`/products/${id}/reviews`);
      setReviewsData(data);
    } catch {
      /* ignore */
    }
  }

  async function submitQuestion(e) {
    e.preventDefault();
    if (!user) return nav("/login");
    setQBusy(true);
    try {
      const { data } = await api.post(`/products/${id}/questions`, {
        question: qText,
      });
      setQuestions((old) => [data, ...old]);
      setQText("");
      notify("Question posted!", "success");
    } catch (err) {
      notify(err.response?.data?.message || "Could not post question", "error");
    } finally {
      setQBusy(false);
    }
  }

  async function submitAnswer(questionId) {
    if (!user) return nav("/login");
    if (!ansText.trim()) return;
    try {
      const { data } = await api.post(
        `/products/${id}/questions/${questionId}/answers`,
        { answer: ansText }
      );
      setQuestions((old) => old.map((q) => (q._id === questionId ? data : q)));
      setAnsTarget(null);
      setAnsText("");
      notify("Answer posted!", "success");
    } catch (err) {
      notify(err.response?.data?.message || "Could not post answer", "error");
    }
  }

  const totalRev = reviewsData.numReviews || 0;

  return (
    <main className="container-xl page-pad">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <Link to={`/?category=${encodeURIComponent(product.category)}`}>
          {product.category}
        </Link>
        <ChevronRight size={14} />
        <span>{product.name}</span>
      </nav>

      <section className="pdp-grid">
        {/* LEFT: GALLERY + PRIMARY ACTIONS */}
        <div className="pdp-gallery-col">
          <div className="pdp-gallery">
            {gallery.length > 1 && (
              <div className="pdp-thumbs">
                {gallery.map((src, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`pdp-thumb ${activeImg === src ? "active" : ""}`}
                    onClick={() => setActiveImg(src)}
                  >
                    <img
                      src={src}
                      alt={`${product.name} ${i + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="pdp-main-img-wrap">
              <img
                src={activeImg || product.image}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_IMG;
                }}
              />
              <button
                type="button"
                className={`wish-btn pdp-wish ${wished ? "is-wished" : ""}`}
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
              >
                <Heart size={20} fill={wished ? "currentColor" : "none"} />
              </button>
            </div>
          </div>

          <div className="pdp-cta-pair">
            <button
              type="button"
              className="btn-pdp-cart"
              disabled={!product.stock}
              onClick={() => addToCart(product, qty, variantLabel)}
            >
              <ShoppingCart size={18} />
              {product.stock ? "ADD TO CART" : "OUT OF STOCK"}
            </button>
            <button
              type="button"
              className="btn-pdp-buy"
              disabled={!product.stock}
              onClick={async () => {
                await addToCart(product, qty, variantLabel);
                nav("/cart");
              }}
            >
              <Zap size={18} /> BUY NOW
            </button>
          </div>
        </div>

        {/* RIGHT: DETAILS, OFFERS, VARIANTS, SPECS */}
        <div className="pdp-info-col">
          <div className="pdp-brand-line">
            <span className="pdp-brand">{product.brand || "ShopEase"}</span>
            {product.assured !== false && (
              <span className="assured-pill">
                <CheckCircle2 size={13} /> ShopEase Assured
              </span>
            )}
          </div>

          <h1 className="pdp-title">{product.name}</h1>

          <div className="pdp-rating-line">
            <span className="rating-pill lg">
              {Number(reviewsData.rating || product.rating || 4.2).toFixed(1)}{" "}
              <Star size={13} fill="currentColor" />
            </span>
            <a href="#reviews-section" className="muted-link">
              {totalRev} Ratings &amp; Reviews
            </a>
            {product.soldCount > 0 && (
              <span className="sold-pill">
                {formatCount(product.soldCount)} bought recently
              </span>
            )}
          </div>

          <div className="pdp-price-card">
            {product.isDealOfDay && (
              <span className="deal-banner-tag">⚡ Deal of the Day</span>
            )}
            <div className="pdp-price-row">
              <strong className="pdp-price">{money(product.price)}</strong>
              {product.mrp > product.price && (
                <>
                  <span className="mrp-strike lg">{money(product.mrp)}</span>
                  <span className="pdp-discount">{discount}% off</span>
                </>
              )}
            </div>
            <p className="tax-note">Inclusive of all taxes · Free Express Delivery</p>
          </div>

          {coupons.length > 0 && (
            <div className="pdp-offers-box">
              <h4>
                <Tag size={15} /> Available Offers
              </h4>
              <ul>
                {coupons.slice(0, 3).map((c) => (
                  <li key={c._id}>
                    <b>{c.code}</b> — {c.description}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* VARIANTS */}
          {product.variants?.colors?.length > 0 && (
            <div className="variant-block">
              <span>
                Color: <b>{selectedColor}</b>
              </span>
              <div className="variant-pills">
                {product.variants.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={selectedColor === c ? "active" : ""}
                    onClick={() => setSelectedColor(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.variants?.sizes?.length > 0 && (
            <div className="variant-block">
              <span>
                Size / Option: <b>{selectedSize}</b>
              </span>
              <div className="variant-pills">
                {product.variants.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={selectedSize === s ? "active" : ""}
                    onClick={() => setSelectedSize(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* QUANTITY & DELIVERY */}
          <div className="pdp-delivery-box">
            <div className="pdp-qty-select">
              <label htmlFor="pdp-qty">Qty:</label>
              <select
                id="pdp-qty"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                disabled={!product.stock}
              >
                {Array.from({ length: Math.min(product.stock || 1, 10) }).map(
                  (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  )
                )}
              </select>
              <span className="stock-status">
                {product.stock > 0
                  ? product.stock <= 5
                    ? `Hurry, only ${product.stock} left!`
                    : `In stock (${product.stock} available)`
                  : "Currently out of stock"}
              </span>
            </div>

            <div className="trust-icons-row">
              <div>
                <Truck size={18} />
                <span>
                  Free delivery to <b>{pincode}</b> by{" "}
                  <b>{deliveryDateText(product.deliveryDays || 2)}</b>
                </span>
              </div>
              <div>
                <RotateCcw size={18} />
                <span>7-Day Easy Replacement</span>
              </div>
              <div>
                <ShieldCheck size={18} />
                <span>100% Secure Payment &amp; COD Available</span>
              </div>
            </div>
          </div>

          <div className="pdp-desc-block">
            <h3>Product Description</h3>
            <p>{product.description}</p>
          </div>

          {product.highlights?.length > 0 && (
            <div className="pdp-highlights">
              <h3>Key Highlights</h3>
              <ul>
                {product.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          )}

          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="pdp-specs">
              <h3>Specifications</h3>
              <table>
                <tbody>
                  {Object.entries(product.specs).map(([k, v]) => (
                    <tr key={k}>
                      <th>{k}</th>
                      <td>{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* REVIEWS & RATINGS */}
      <section id="reviews-section" className="pdp-community-card">
        <h2>Customer Ratings &amp; Reviews</h2>
        <div className="reviews-layout">
          <div className="reviews-summary">
            <div className="big-score">
              <strong>
                {Number(reviewsData.rating || product.rating || 4.2).toFixed(1)} ★
              </strong>
              <span>{totalRev} Verified Ratings</span>
            </div>
            <div className="rating-bars">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviewsData.breakdown?.[star] || 0;
                const pct = totalRev > 0 ? Math.round((count / totalRev) * 100) : 0;
                return (
                  <div className="rating-bar-row" key={star}>
                    <span>{star} ★</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <small>{count}</small>
                  </div>
                );
              })}
            </div>

            <form className="write-review-form" onSubmit={submitReview}>
              <h4>Write a Customer Review</h4>
              <div className="star-picker">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={s <= revRating ? "on" : ""}
                    onClick={() => setRevRating(s)}
                  >
                    ★
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Review headline (e.g. Great sound quality!)"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                maxLength={120}
              />
              <textarea
                rows={3}
                required
                minLength={4}
                placeholder="Share your experience with this product..."
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
              />
              <button type="submit" disabled={revBusy}>
                {revBusy ? "Submitting..." : user ? "Submit Review" : "Login to Review"}
              </button>
            </form>
          </div>

          <div className="reviews-list">
            {reviewsData.reviews.length === 0 ? (
              <p className="muted">
                No reviews yet. Be the first customer to review this product!
              </p>
            ) : (
              reviewsData.reviews.map((r) => (
                <article className="review-item" key={r._id}>
                  <div className="review-head">
                    <span className="rating-pill sm">
                      {r.rating} <Star size={10} fill="currentColor" />
                    </span>
                    <strong>{r.title || "Customer Review"}</strong>
                    {r.verifiedPurchase && (
                      <span className="verified-badge">
                        <CheckCircle2 size={12} /> Verified Purchase
                      </span>
                    )}
                  </div>
                  <p className="review-body">{r.comment}</p>
                  <div className="review-foot">
                    <span>
                      {r.userName} ·{" "}
                      {new Date(r.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <button
                      type="button"
                      className="helpful-btn"
                      onClick={() => toggleHelpful(r._id)}
                    >
                      <ThumbsUp size={13} /> Helpful ({r.helpfulCount || 0})
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* QUESTIONS & ANSWERS */}
      <section className="pdp-community-card">
        <div className="qa-head">
          <h2>
            <HelpCircle size={20} /> Customer Questions &amp; Answers
          </h2>
          <form className="qa-ask-form" onSubmit={submitQuestion}>
            <input
              type="text"
              required
              minLength={5}
              placeholder="Have a question? Ask sellers & verified buyers..."
              value={qText}
              onChange={(e) => setQText(e.target.value)}
            />
            <button type="submit" disabled={qBusy}>
              {user ? "Ask Question" : "Login to Ask"}
            </button>
          </form>
        </div>

        <div className="qa-list">
          {questions.length === 0 ? (
            <p className="muted">No questions asked yet.</p>
          ) : (
            questions.map((q) => (
              <div className="qa-item" key={q._id}>
                <div className="qa-q">
                  <b>Q:</b> {q.question}{" "}
                  <small className="muted">— {q.userName}</small>
                </div>
                {q.answers?.map((a, idx) => (
                  <div className="qa-a" key={idx}>
                    <b>A:</b> {a.answer}{" "}
                    <small className="muted">
                      — {a.userName}
                      {a.role === "admin" && (
                        <span className="seller-tag">Official Seller</span>
                      )}
                    </small>
                  </div>
                ))}
                {ansTarget === q._id ? (
                  <div className="ans-inline">
                    <input
                      type="text"
                      placeholder="Write your answer..."
                      value={ansText}
                      onChange={(e) => setAnsText(e.target.value)}
                    />
                    <button type="button" onClick={() => submitAnswer(q._id)}>
                      Post
                    </button>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setAnsTarget(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="ans-link-btn"
                    onClick={() => setAnsTarget(q._id)}
                  >
                    <MessageSquare size={13} /> Answer this question
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="related-section">
          <h2>Similar Products in {product.category}</h2>
          <div className="amz-product-grid">
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
