import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "../store";
import { FALLBACK_IMG, money } from "../utils";

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    total,
    mrpTotal,
    changeQuantity,
    cartDrawerOpen,
    setCartDrawerOpen,
  } = useStore();
  const nav = useNavigate();

  if (!cartDrawerOpen) return null;

  const savings = Math.max(0, mrpTotal - total);

  return (
    <div className="drawer-backdrop" onClick={() => setCartDrawerOpen(false)}>
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div className="drawer-title">
            <ShoppingBag size={20} />
            <h3>My Cart ({cartCount})</h3>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {!cart.length ? (
          <div className="drawer-empty">
            <ShoppingBag size={52} strokeWidth={1.3} />
            <h4>Your ShopEase cart is empty</h4>
            <p className="muted">Add electronics, fashion, or daily essentials to get started.</p>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                nav("/");
              }}
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="drawer-items">
              {cart.map((item) => (
                <div className="drawer-item" key={`${item._id}-${item.variant || ""}`}>
                  <Link
                    to={`/product/${item._id}`}
                    onClick={() => setCartDrawerOpen(false)}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                  </Link>
                  <div className="drawer-item-info">
                    <Link
                      to={`/product/${item._id}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="drawer-item-name"
                    >
                      {item.name}
                    </Link>
                    {item.variant && <span className="variant-chip">{item.variant}</span>}
                    <div className="drawer-price-row">
                      <strong>{money(item.price)}</strong>
                      {item.mrp > item.price && (
                        <span className="mrp-strike">{money(item.mrp)}</span>
                      )}
                    </div>
                    <div className="drawer-qty-row">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() =>
                            changeQuantity(item._id, item.quantity - 1, item.variant || "")
                          }
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stock}
                          onClick={() =>
                            changeQuantity(item._id, item.quantity + 1, item.variant || "")
                          }
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="icon-trash"
                        onClick={() => changeQuantity(item._id, 0, item.variant || "")}
                        aria-label="Remove item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="drawer-foot">
              {savings > 0 && (
                <div className="drawer-savings">
                  You save <strong>{money(savings)}</strong> on this order!
                </div>
              )}
              <div className="drawer-subtotal">
                <span>Subtotal ({cartCount} items)</span>
                <strong>{money(total)}</strong>
              </div>
              <p className="drawer-trust">
                <ShieldCheck size={15} /> Free Express Delivery · 100% Authentic
              </p>
              <button
                type="button"
                className="btn-buy wide"
                onClick={() => {
                  setCartDrawerOpen(false);
                  nav("/cart");
                }}
              >
                Proceed to Checkout <ArrowRight size={17} />
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
