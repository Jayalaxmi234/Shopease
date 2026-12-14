import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Heart, Minus, Plus, Scale, ShoppingCart, Star, Truck } from "lucide-react";
import { useStore } from "../store";
import { calcDiscount, deliveryDateText, FALLBACK_IMG, formatCount, money } from "../utils";

export default function ProductCard({ product }) {
  const {
    cart,
    addToCart,
    changeQuantity,
    isWishlisted,
    toggleWishlist,
    compareList,
    toggleCompare,
  } = useStore();

  const wishlisted = isWishlisted(product._id);
  const compared = compareList.some((c) => c._id === product._id);
  const discount = calcDiscount(product.price, product.mrp);
  const cartItem = cart.find((c) => c._id === product._id && !c.variant);

  return (
    <article className="amz-card">
      <div className="amz-card-media">
        <Link to={`/product/${product._id}`} className="amz-card-img-link">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMG;
            }}
          />
        </Link>

        {product.isDealOfDay && <span className="badge-deal">Deal of the Day</span>}
        {!product.isDealOfDay && discount >= 25 && (
          <span className="badge-off">{discount}% OFF</span>
        )}

        <button
          type="button"
          className={`wish-btn ${wishlisted ? "is-wished" : ""}`}
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart size={17} fill={wishlisted ? "currentColor" : "none"} />
        </button>

        <button
          type="button"
          className={`compare-btn ${compared ? "is-compared" : ""}`}
          onClick={() => toggleCompare(product)}
          aria-label="Compare product"
          title="Compare product"
        >
          <Scale size={14} />
        </button>
      </div>

      <div className="amz-card-body">
        <div className="card-brand-row">
          <span className="card-brand">{product.brand || product.category}</span>
          {product.assured !== false && (
            <span className="assured-pill">
              <CheckCircle2 size={12} /> Assured
            </span>
          )}
        </div>

        <Link to={`/product/${product._id}`} className="card-title">
          {product.name}
        </Link>

        <div className="card-rating-row">
          <span className="rating-pill">
            {Number(product.rating || 4.2).toFixed(1)} <Star size={11} fill="currentColor" />
          </span>
          <span className="rating-count">
            ({product.numReviews || Math.max(12, Math.floor((product.soldCount || 80) / 10))})
          </span>
          {product.soldCount > 100 && (
            <span className="sold-note">{formatCount(product.soldCount)} bought</span>
          )}
        </div>

        <div className="card-price-row">
          <strong className="card-price">{money(product.price)}</strong>
          {product.mrp > product.price && (
            <>
              <span className="mrp-strike">{money(product.mrp)}</span>
              <span className="discount-text">{discount}% off</span>
            </>
          )}
        </div>

        <div className="card-delivery">
          {product.stock > 0 ? (
            <>
              <Truck size={13} /> Free delivery{" "}
              <b>{deliveryDateText(product.deliveryDays || 2)}</b>
              {product.stock <= 5 && (
                <span className="low-stock"> · Only {product.stock} left!</span>
              )}
            </>
          ) : (
            <span className="out-stock">Currently out of stock</span>
          )}
        </div>

        <div className="card-cta-row">
          {cartItem ? (
            <div className="inline-qty-bar">
              <button
                type="button"
                onClick={() => changeQuantity(product._id, cartItem.quantity - 1, "")}
              >
                <Minus size={14} />
              </button>
              <span>{cartItem.quantity} in cart</span>
              <button
                type="button"
                disabled={cartItem.quantity >= product.stock}
                onClick={() => changeQuantity(product._id, cartItem.quantity + 1, "")}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-add-cart"
              disabled={!product.stock}
              onClick={() => addToCart(product, 1, "")}
            >
              <ShoppingCart size={15} />
              {product.stock ? "Add to Cart" : "Out of Stock"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
