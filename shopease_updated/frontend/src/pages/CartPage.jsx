import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  CreditCard,
  Heart,
  Landmark,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  Truck,
  Wallet,
} from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import { deliveryDateText, FALLBACK_IMG, money } from "../utils";

export default function CartPage() {
  const {
    cart,
    changeQuantity,
    clearCart,
    total,
    mrpTotal,
    user,
    refreshUser,
    toggleWishlist,
    isWishlisted,
    notify,
  } = useStore();
  const nav = useNavigate();

  const [coupons, setCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");

  const [selectedAddrId, setSelectedAddrId] = useState("");
  const [customAddress, setCustomAddress] = useState("");
  const [showNewAddrForm, setShowNewAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: "Home",
    fullName: user?.name || "",
    phone: user?.phone || "",
    street: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [upiId, setUpiId] = useState("customer@upi");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    api
      .get("/coupons")
      .then((res) => setCoupons(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.addresses?.length) {
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      setSelectedAddrId(def._id);
    }
  }, [user]);

  async function applyCouponCode(codeToTry) {
    const code = (codeToTry || couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponError("");
    try {
      const { data } = await api.post("/coupons/validate", {
        code,
        subtotal: total,
      });
      setAppliedCoupon(data);
      setCouponInput(data.code);
      notify(`Coupon ${data.code} applied! Saved ${money(data.discount)}`, "success");
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || "Invalid coupon code");
    }
  }

  async function saveNewAddress(e) {
    e.preventDefault();
    try {
      const { data } = await api.post("/auth/addresses", {
        ...newAddr,
        isDefault: true,
      });
      await refreshUser();
      const created = data[data.length - 1];
      if (created?._id) setSelectedAddrId(created._id);
      setShowNewAddrForm(false);
      notify("Delivery address saved to your account", "success");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save address");
    }
  }

  async function saveForLater(item) {
    if (!isWishlisted(item._id)) {
      await toggleWishlist(item);
    }
    await changeQuantity(item._id, 0, item.variant || "");
  }

  async function checkout() {
    if (!user) return nav("/login");
    setError("");

    let shippingAddress = customAddress.trim();
    if (user.addresses?.length && selectedAddrId !== "custom") {
      const addr = user.addresses.find((a) => a._id === selectedAddrId);
      if (addr) {
        shippingAddress = `${addr.fullName} (${addr.phone}), ${addr.street}, ${addr.city}, ${addr.state} - ${addr.pincode}`;
      }
    }

    if (shippingAddress.length < 8) {
      return setError("Please select or enter a complete delivery address.");
    }

    setBusy(true);
    try {
      const { data } = await api.post("/orders", {
        shippingAddress,
        couponCode: appliedCoupon?.code || "",
        paymentMethod,
        clearCart: true,
        items: cart.map((p) => ({
          productId: p._id,
          quantity: p.quantity,
          variant: p.variant || "",
        })),
      });
      await clearCart();
      setPlacedOrder(data);
      notify("Order placed successfully!", "success");
    } catch (err) {
      setError(err.response?.data?.message || "Checkout failed");
    } finally {
      setBusy(false);
    }
  }

  if (placedOrder) {
    return (
      <main className="container-xl page-pad">
        <div className="order-success-card">
          <CheckCircle2 size={56} className="success-check" />
          <h1>Order Confirmed!</h1>
          <p className="muted">
            Order <b>#{placedOrder._id.slice(-8).toUpperCase()}</b> has been placed and
            saved to MongoDB.
          </p>
          <div className="order-success-meta">
            <div>
              <span>Amount Paid / Due</span>
              <strong>{money(placedOrder.total)}</strong>
            </div>
            <div>
              <span>Payment Mode</span>
              <strong>{placedOrder.paymentMethod}</strong>
            </div>
            <div>
              <span>Estimated Delivery</span>
              <strong>
                {new Date(placedOrder.estimatedDelivery || Date.now()).toLocaleDateString(
                  "en-IN",
                  { weekday: "short", day: "numeric", month: "short" }
                )}
              </strong>
            </div>
          </div>
          <div className="order-success-actions">
            <Link to="/orders" className="btn-pdp-buy">
              Track My Order
            </Link>
            <Link to="/" className="secondary-btn-link">
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const productSavings = Math.max(0, mrpTotal - total);
  const couponDiscount = appliedCoupon ? Math.min(appliedCoupon.discount, total) : 0;
  const finalTotal = Math.max(0, total - couponDiscount);
  const totalSavings = productSavings + couponDiscount;

  return (
    <main className="container-xl page-pad">
      <div className="page-title-row">
        <h1>Shopping Cart ({cart.reduce((s, i) => s + i.quantity, 0)} items)</h1>
        <Link to="/" className="muted-link">
          + Add more items
        </Link>
      </div>

      {!cart.length ? (
        <div className="empty-box">
          <ShoppingBag size={52} strokeWidth={1.3} />
          <h2>Your cart is empty</h2>
          <p className="muted">Explore deals on electronics, fashion, home &amp; more.</p>
          <Link to="/" className="btn-primary-link">
            Shop Today's Deals
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="checkout-left">
            {/* CART ITEMS */}
            <section className="panel-card">
              {cart.map((item) => (
                <div className="cart-row" key={`${item._id}-${item.variant || ""}`}>
                  <Link to={`/product/${item._id}`}>
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                  </Link>
                  <div className="cart-row-info">
                    <div className="cart-row-top">
                      <div>
                        <span className="card-brand">{item.brand || item.category}</span>
                        <Link to={`/product/${item._id}`} className="cart-row-title">
                          {item.name}
                        </Link>
                        {item.variant && <span className="variant-chip">{item.variant}</span>}
                      </div>
                      <div className="cart-row-price">
                        <strong>{money(item.price * item.quantity)}</strong>
                        {item.mrp > item.price && (
                          <span className="mrp-strike">
                            {money(item.mrp * item.quantity)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="cart-delivery-note">
                      <Truck size={13} /> Free delivery by{" "}
                      <b>{deliveryDateText(item.deliveryDays || 2)}</b>
                    </div>

                    <div className="cart-row-actions">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() =>
                            changeQuantity(item._id, item.quantity - 1, item.variant || "")
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stock}
                          onClick={() =>
                            changeQuantity(item._id, item.quantity + 1, item.variant || "")
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="text-action-btn"
                        onClick={() => saveForLater(item)}
                      >
                        <Heart size={14} /> Save for later
                      </button>

                      <button
                        type="button"
                        className="text-action-btn danger"
                        onClick={() => changeQuantity(item._id, 0, item.variant || "")}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* STEP 1: DELIVERY ADDRESS */}
            <section className="panel-card">
              <div className="step-head">
                <span className="step-num">1</span>
                <h2>Delivery Address</h2>
              </div>

              {!user ? (
                <div className="login-prompt-box">
                  <p>Sign in to access your saved addresses and complete checkout.</p>
                  <Link to="/login" className="btn-primary-link">
                    Login / Register to Checkout
                  </Link>
                </div>
              ) : (
                <>
                  {user.addresses?.length > 0 && (
                    <div className="addr-radio-list">
                      {user.addresses.map((addr) => (
                        <label
                          key={addr._id}
                          className={`addr-option ${
                            selectedAddrId === addr._id ? "selected" : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name="deliveryAddr"
                            checked={selectedAddrId === addr._id}
                            onChange={() => setSelectedAddrId(addr._id)}
                          />
                          <div>
                            <div className="addr-top">
                              <b>{addr.fullName}</b>
                              <span className="addr-tag">{addr.label}</span>
                              <span>{addr.phone}</span>
                            </div>
                            <p>
                              {addr.street}, {addr.city}, {addr.state} -{" "}
                              <b>{addr.pincode}</b>
                            </p>
                          </div>
                        </label>
                      ))}

                      <label
                        className={`addr-option ${
                          selectedAddrId === "custom" ? "selected" : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name="deliveryAddr"
                          checked={selectedAddrId === "custom"}
                          onChange={() => setSelectedAddrId("custom")}
                        />
                        <span>Enter a one-time delivery address</span>
                      </label>
                    </div>
                  )}

                  {(!user.addresses?.length || selectedAddrId === "custom") && (
                    <textarea
                      rows={3}
                      className="addr-textarea"
                      placeholder="House / Flat No., Street, Landmark, City, State, PIN Code"
                      value={customAddress}
                      onChange={(e) => setCustomAddress(e.target.value)}
                    />
                  )}

                  <button
                    type="button"
                    className="add-addr-toggle"
                    onClick={() => setShowNewAddrForm((v) => !v)}
                  >
                    <MapPin size={15} />{" "}
                    {showNewAddrForm ? "Cancel" : "+ Add & Save New Address"}
                  </button>

                  {showNewAddrForm && (
                    <form className="new-addr-form" onSubmit={saveNewAddress}>
                      <select
                        value={newAddr.label}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, label: e.target.value })
                        }
                      >
                        <option>Home</option>
                        <option>Work</option>
                        <option>Other</option>
                      </select>
                      <input
                        required
                        placeholder="Full Name"
                        value={newAddr.fullName}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, fullName: e.target.value })
                        }
                      />
                      <input
                        required
                        placeholder="Phone Number"
                        value={newAddr.phone}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, phone: e.target.value })
                        }
                      />
                      <input
                        required
                        placeholder="PIN Code"
                        value={newAddr.pincode}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, pincode: e.target.value })
                        }
                      />
                      <input
                        className="full"
                        required
                        placeholder="Street Address / Flat / Locality"
                        value={newAddr.street}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, street: e.target.value })
                        }
                      />
                      <input
                        required
                        placeholder="City"
                        value={newAddr.city}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, city: e.target.value })
                        }
                      />
                      <input
                        required
                        placeholder="State"
                        value={newAddr.state}
                        onChange={(e) =>
                          setNewAddr({ ...newAddr, state: e.target.value })
                        }
                      />
                      <button type="submit" className="full">
                        Save Address to Account
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>

            {/* STEP 2: PAYMENT METHOD */}
            <section className="panel-card">
              <div className="step-head">
                <span className="step-num">2</span>
                <h2>Payment Method</h2>
              </div>

              <div className="payment-methods">
                {[
                  { id: "UPI", label: "UPI (GPay / PhonePe / Paytm)", icon: Smartphone },
                  { id: "CARD", label: "Credit / Debit Card", icon: CreditCard },
                  { id: "NETBANKING", label: "Net Banking", icon: Landmark },
                  { id: "COD", label: "Cash on Delivery (Pay at Doorstep)", icon: Wallet },
                ].map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <label
                      key={pm.id}
                      className={`pm-option ${paymentMethod === pm.id ? "selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === pm.id}
                        onChange={() => setPaymentMethod(pm.id)}
                      />
                      <Icon size={18} />
                      <span>{pm.label}</span>
                    </label>
                  );
                })}
              </div>

              {paymentMethod === "UPI" && (
                <div className="pm-subbox">
                  <label>Enter UPI ID (Demo)</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                  />
                </div>
              )}
            </section>
          </div>

          {/* RIGHT SUMMARY + COUPONS */}
          <aside className="checkout-right">
            <div className="panel-card coupon-box">
              <h3>
                <Tag size={16} /> Apply Promo Coupon
              </h3>
              <div className="coupon-input-row">
                <input
                  type="text"
                  placeholder="Enter code (e.g. WELCOME10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                />
                <button type="button" onClick={() => applyCouponCode()}>
                  Apply
                </button>
              </div>
              {couponError && <p className="alert-text">{couponError}</p>}
              {appliedCoupon && (
                <div className="coupon-applied">
                  <span>
                    <b>{appliedCoupon.code}</b> applied (−{money(couponDiscount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}

              {coupons.length > 0 && (
                <div className="coupon-chips">
                  {coupons.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      className="coupon-pill"
                      onClick={() => applyCouponCode(c.code)}
                      title={c.description}
                    >
                      <b>{c.code}</b>
                      <small>{c.description}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="panel-card price-summary">
              <h3>PRICE DETAILS</h3>
              <div className="price-line">
                <span>MRP ({cart.reduce((s, x) => s + x.quantity, 0)} items)</span>
                <span>{money(mrpTotal)}</span>
              </div>
              {productSavings > 0 && (
                <div className="price-line green">
                  <span>Product Discount</span>
                  <span>−{money(productSavings)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="price-line green">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>−{money(couponDiscount)}</span>
                </div>
              )}
              <div className="price-line">
                <span>Delivery Charges</span>
                <span className="green">FREE</span>
              </div>

              <div className="price-total-line">
                <strong>Total Amount</strong>
                <strong>{money(finalTotal)}</strong>
              </div>

              {totalSavings > 0 && (
                <div className="savings-banner">
                  You will save <b>{money(totalSavings)}</b> on this order
                </div>
              )}

              {error && <p className="alert-text">{error}</p>}

              <button
                type="button"
                className="btn-pdp-buy wide"
                disabled={busy}
                onClick={checkout}
              >
                {busy
                  ? "Placing Order..."
                  : user
                  ? `Place Order · ${money(finalTotal)}`
                  : "Login to Place Order"}
              </button>

              <p className="trust-foot">
                <ShieldCheck size={15} /> Safe &amp; Secure Payments · Easy Returns
              </p>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
