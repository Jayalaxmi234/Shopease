import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, MapPin, ShoppingBag, Trash2, User } from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import ProductCard from "../components/ProductCard";

export function AuthPage({ register = false }) {
  const { setUser, notify } = useStore();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(
        `/auth/${register ? "register" : "login"}`,
        form
      );
      localStorage.setItem("token", data.token);
      setUser(data.user);
      notify(`Welcome${data.user.name ? `, ${data.user.name}` : ""}!`, "success");
      nav(data.user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  function fillDemoCustomer() {
    setForm({
      name: "",
      email: "customer@shopease.local",
      password: "Customer123!",
    });
  }

  return (
    <main className="auth-screen">
      <div className="auth-split">
        <div className="auth-brand-panel">
          <div>
            <h2>{register ? "Looks like you're new here!" : "Welcome back to ShopEase"}</h2>
            <p>
              Sign in to sync your cart, wishlist, saved addresses, and track orders
              stored securely in MongoDB.
            </p>
          </div>
          <div className="auth-perks">
            <span>✓ Express Free Delivery</span>
            <span>✓ Saved Cart &amp; Wishlist across sessions</span>
            <span>✓ Verified Reviews &amp; Order Tracking</span>
          </div>
        </div>

        <form className="auth-form-panel" onSubmit={submit}>
          <h3>{register ? "Create Account" : "Sign In"}</h3>

          {register && (
            <label>
              Full Name
              <input
                required
                minLength={2}
                placeholder="e.g. Aarav Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
          )}

          <label>
            Email Address
            <input
              required
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>

          <label>
            Password
            <input
              required
              minLength={10}
              type="password"
              placeholder="10+ chars, upper/lower/number/symbol"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>

          {error && <p className="alert-text">{error}</p>}

          <button type="submit" className="btn-pdp-buy wide" disabled={busy}>
            {busy ? "Please wait..." : register ? "Create Account" : "Login"}
          </button>

          {!register && (
            <button
              type="button"
              className="secondary-btn wide"
              onClick={fillDemoCustomer}
            >
              Fill Demo Customer Credentials
            </button>
          )}

          <p className="auth-switch">
            {register ? "Already have an account?" : "New to ShopEase?"}{" "}
            <Link to={register ? "/login" : "/register"}>
              {register ? "Sign In" : "Create your account"}
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}

export function WishlistPage() {
  const { wishlist, notify, addToCart, toggleWishlist } = useStore();

  return (
    <main className="container-xl page-pad">
      <div className="page-title-row">
        <h1>
          <Heart size={24} className="heart-icon" /> My Wishlist ({wishlist.length})
        </h1>
      </div>

      {!wishlist.length ? (
        <div className="empty-box">
          <ShoppingBag size={48} strokeWidth={1.3} />
          <h3>Your wishlist is empty</h3>
          <p className="muted">Tap the heart icon on any product to save it here.</p>
          <Link to="/" className="btn-primary-link">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="amz-product-grid">
          {wishlist.map((p) => (
            <div key={p._id} className="wishlist-card-wrap">
              <ProductCard product={p} />
              <div className="wishlist-quick-bar">
                <button
                  type="button"
                  onClick={async () => {
                    await addToCart(p, 1, "");
                    await toggleWishlist(p);
                    notify("Moved to Cart", "success");
                  }}
                >
                  Move to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export function ProfilePage() {
  const { user, refreshUser, notify } = useStore();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [busy, setBusy] = useState(false);

  const [addr, setAddr] = useState({
    label: "Home",
    fullName: user?.name || "",
    phone: user?.phone || "",
    street: "",
    city: "",
    state: "",
    pincode: "",
  });

  if (!user) {
    return (
      <main className="container-xl page-pad">
        <div className="empty-box">
          <h2>Sign in to view your profile</h2>
          <Link to="/login" className="btn-primary-link">
            Login
          </Link>
        </div>
      </main>
    );
  }

  async function saveProfile(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put("/auth/profile", { name, phone });
      await refreshUser();
      notify("Profile updated in MongoDB", "success");
    } catch (err) {
      notify(err.response?.data?.message || "Update failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function addAddress(e) {
    e.preventDefault();
    try {
      await api.post("/auth/addresses", { ...addr, isDefault: !user.addresses?.length });
      await refreshUser();
      setAddr({
        label: "Home",
        fullName: user.name,
        phone: user.phone || "",
        street: "",
        city: "",
        state: "",
        pincode: "",
      });
      notify("Address saved", "success");
    } catch (err) {
      notify(err.response?.data?.message || "Could not add address", "error");
    }
  }

  async function makeDefault(id) {
    await api.patch(`/auth/addresses/${id}/default`);
    await refreshUser();
    notify("Default delivery address updated", "success");
  }

  async function deleteAddress(id) {
    await api.delete(`/auth/addresses/${id}`);
    await refreshUser();
    notify("Address removed", "info");
  }

  return (
    <main className="container-xl page-pad">
      <div className="page-title-row">
        <h1>
          <User size={24} /> My Account &amp; Saved Addresses
        </h1>
      </div>

      <div className="profile-grid">
        <section className="panel-card">
          <h2>Personal Information</h2>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>
              Full Name
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Email (Read-only)
              <input disabled value={user.email} />
            </label>
            <label>
              Mobile Number
              <input
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </section>

        <section className="panel-card">
          <h2>
            <MapPin size={18} /> Saved Delivery Addresses
          </h2>

          {user.addresses?.length ? (
            <div className="saved-addr-cards">
              {user.addresses.map((a) => (
                <div key={a._id} className="saved-addr-card">
                  <div className="addr-top">
                    <b>{a.fullName}</b>
                    <span className="addr-tag">{a.label}</span>
                    {a.isDefault && <span className="default-tag">Default</span>}
                  </div>
                  <p>
                    {a.street}, {a.city}, {a.state} - <b>{a.pincode}</b>
                  </p>
                  <p className="muted">Phone: {a.phone}</p>
                  <div className="addr-card-actions">
                    {!a.isDefault && (
                      <button
                        type="button"
                        className="secondary-btn sm"
                        onClick={() => makeDefault(a._id)}
                      >
                        Set as Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="danger-btn sm"
                      onClick={() => deleteAddress(a._id)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No saved addresses yet. Add one below.</p>
          )}

          <h3 className="sub-h3">Add New Address</h3>
          <form className="new-addr-form" onSubmit={addAddress}>
            <select
              value={addr.label}
              onChange={(e) => setAddr({ ...addr, label: e.target.value })}
            >
              <option>Home</option>
              <option>Work</option>
              <option>Other</option>
            </select>
            <input
              required
              placeholder="Full Name"
              value={addr.fullName}
              onChange={(e) => setAddr({ ...addr, fullName: e.target.value })}
            />
            <input
              required
              placeholder="Phone"
              value={addr.phone}
              onChange={(e) => setAddr({ ...addr, phone: e.target.value })}
            />
            <input
              required
              placeholder="PIN Code"
              value={addr.pincode}
              onChange={(e) => setAddr({ ...addr, pincode: e.target.value })}
            />
            <input
              className="full"
              required
              placeholder="Street / Flat / Landmark"
              value={addr.street}
              onChange={(e) => setAddr({ ...addr, street: e.target.value })}
            />
            <input
              required
              placeholder="City"
              value={addr.city}
              onChange={(e) => setAddr({ ...addr, city: e.target.value })}
            />
            <input
              required
              placeholder="State"
              value={addr.state}
              onChange={(e) => setAddr({ ...addr, state: e.target.value })}
            />
            <button type="submit" className="full">
              Save Address
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
