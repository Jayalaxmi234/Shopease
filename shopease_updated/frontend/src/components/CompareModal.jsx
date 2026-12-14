import React from "react";
import { Link } from "react-router-dom";
import { Star, X } from "lucide-react";
import { useStore } from "../store";
import { calcDiscount, deliveryDateText, FALLBACK_IMG, money } from "../utils";

export default function CompareModal({ onClose }) {
  const { compareList, toggleCompare, setCompareList, addToCart } = useStore();

  if (!compareList.length) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="compare-modal" onClick={(e) => e.stopPropagation()}>
        <div className="compare-modal-head">
          <h2>Compare Products ({compareList.length}/3)</h2>
          <div className="compare-modal-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setCompareList([]);
                onClose();
              }}
            >
              Clear All
            </button>
            <button type="button" className="drawer-close" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="compare-table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                {compareList.map((p) => (
                  <th key={p._id}>
                    <div className="compare-col-head">
                      <button
                        type="button"
                        className="compare-remove"
                        onClick={() => toggleCompare(p)}
                        title="Remove"
                      >
                        <X size={14} />
                      </button>
                      <img
                        src={p.image}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                      <Link to={`/product/${p._id}`} onClick={onClose}>
                        {p.name}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Price</td>
                {compareList.map((p) => (
                  <td key={p._id}>
                    <strong>{money(p.price)}</strong>{" "}
                    {p.mrp > p.price && (
                      <span className="discount-text">
                        ({calcDiscount(p.price, p.mrp)}% off)
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Brand</td>
                {compareList.map((p) => (
                  <td key={p._id}>{p.brand || "ShopEase"}</td>
                ))}
              </tr>
              <tr>
                <td>Category</td>
                {compareList.map((p) => (
                  <td key={p._id}>{p.category}</td>
                ))}
              </tr>
              <tr>
                <td>Customer Rating</td>
                {compareList.map((p) => (
                  <td key={p._id}>
                    <span className="rating-pill">
                      {Number(p.rating || 4.2).toFixed(1)}{" "}
                      <Star size={11} fill="currentColor" />
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td>Delivery</td>
                {compareList.map((p) => (
                  <td key={p._id}>
                    Free by {deliveryDateText(p.deliveryDays || 2)}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Availability</td>
                {compareList.map((p) => (
                  <td key={p._id}>
                    {p.stock > 0 ? (
                      <span className="in-stock-txt">{p.stock} in stock</span>
                    ) : (
                      <span className="out-stock">Out of stock</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Action</td>
                {compareList.map((p) => (
                  <td key={p._id}>
                    <button
                      type="button"
                      className="btn-add-cart"
                      disabled={!p.stock}
                      onClick={() => addToCart(p, 1, "")}
                    >
                      Add to Cart
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
