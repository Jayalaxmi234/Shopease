import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import { FALLBACK_IMG, money } from "../utils";

const QUICK_CATS = [
  "All",
  "Mobiles & Tablets",
  "Electronics",
  "Fashion",
  "Footwear",
  "Home & Kitchen",
  "Appliances",
  "Beauty",
  "Sports",
  "Stationery",
  "Accessories",
];

export default function Header() {
  const {
    user,
    logout,
    cartCount,
    wishlist,
    pincode,
    setPincode,
    setCartDrawerOpen,
  } = useStore();
  const nav = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState("");
  const [searchCat, setSearchCat] = useState("All");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pinModal, setPinModal] = useState(false);
  const [pinInput, setPinInput] = useState(pincode);

  const searchRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const s = params.get("search") || "";
    const c = params.get("category") || "All";
    if (location.pathname === "/") {
      setQuery(s);
      setSearchCat(c);
    }
  }, [location.search, location.pathname]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ search: trimmed, limit: "6" });
        if (searchCat !== "All") params.set("category", searchCat);
        const { data } = await api.get(`/products?${params.toString()}`);
        setSuggestions(Array.isArray(data) ? data.slice(0, 6) : []);
      } catch {
        setSuggestions([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query, searchCat]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    if (searchCat !== "All") params.set("category", searchCat);
    nav(`/${params.toString() ? `?${params.toString()}` : ""}`);
  }

  function selectDepartment(cat, dealsOnly = false) {
    const params = new URLSearchParams();
    if (cat && cat !== "All") params.set("category", cat);
    if (dealsOnly) params.set("deal", "true");
    nav(`/${params.toString() ? `?${params.toString()}` : ""}`);
  }

  function savePincode(e) {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (/^\d{4,10}$/.test(cleaned)) {
      setPincode(cleaned);
      setPinModal(false);
    }
  }

  return (
    <>
      <header className="amz-header">
        <div className="amz-header-main">
          <Link to="/" className="amz-brand" onClick={() => setQuery("")}>
            <div className="amz-brand-icon">
              <ShoppingBag size={22} />
            </div>
            <div>
              <span className="amz-brand-name">ShopEase</span>
              <span className="amz-brand-sub">
                Explore <b>Plus</b> <Sparkles size={11} />
              </span>
            </div>
          </Link>

          <button
            type="button"
            className="amz-location-btn"
            onClick={() => {
              setPinInput(pincode);
              setPinModal(true);
            }}
          >
            <MapPin size={16} />
            <div>
              <span className="loc-label">
                {user ? `Deliver to ${user.name.split(" ")[0]}` : "Deliver to"}
              </span>
              <strong className="loc-pin">PIN {pincode}</strong>
            </div>
          </button>

          <div className="amz-search-wrap" ref={searchRef}>
            <form className="amz-search-bar" onSubmit={handleSearchSubmit}>
              <select
                aria-label="Search category"
                value={searchCat}
                onChange={(e) => setSearchCat(e.target.value)}
              >
                {QUICK_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Search for products, brands and more..."
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
              />
              <button type="submit" aria-label="Search">
                <Search size={19} />
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="search-dropdown">
                {suggestions.map((item) => (
                  <Link
                    key={item._id}
                    to={`/product/${item._id}`}
                    className="search-suggestion"
                    onClick={() => setShowSuggestions(false)}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                    <div className="sug-meta">
                      <strong>{item.name}</strong>
                      <span>
                        {item.brand} · {item.category}
                      </span>
                    </div>
                    <b className="sug-price">{money(item.price)}</b>
                  </Link>
                ))}
                <button
                  type="button"
                  className="search-view-all"
                  onClick={handleSearchSubmit}
                >
                  See all results for "{query}"
                </button>
              </div>
            )}
          </div>

          <div className="amz-nav-actions">
            <div className="account-menu-wrap" ref={menuRef}>
              {user ? (
                <button
                  type="button"
                  className="amz-account-btn"
                  onClick={() => setMenuOpen((o) => !o)}
                >
                  <User size={18} />
                  <div className="acc-text">
                    <span>Hello, {user.name.split(" ")[0]}</span>
                    <strong>
                      Account &amp; Lists <ChevronDown size={13} />
                    </strong>
                  </div>
                </button>
              ) : (
                <Link to="/login" className="amz-login-pill">
                  <User size={16} /> Login
                </Link>
              )}

              {user && menuOpen && (
                <div className="account-dropdown" onClick={() => setMenuOpen(false)}>
                  <div className="acc-dd-head">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link to="/profile">
                    <User size={15} /> My Profile &amp; Addresses
                  </Link>
                  <Link to="/orders">
                    <Package size={15} /> My Orders
                  </Link>
                  <Link to="/wishlist">
                    <Heart size={15} /> Wishlist ({wishlist.length})
                  </Link>
                  {user.role === "admin" && (
                    <Link to="/admin" className="acc-dd-admin">
                      <LayoutDashboard size={15} /> Admin Seller Hub
                    </Link>
                  )}
                  <button
                    type="button"
                    className="acc-dd-logout"
                    onClick={() => {
                      logout();
                      nav("/");
                    }}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>

            {user && (
              <NavLink to="/orders" className="amz-nav-link hide-sm">
                <Package size={17} />
                <span>Orders</span>
              </NavLink>
            )}

            <NavLink to="/wishlist" className="amz-nav-link hide-sm">
              <Heart size={17} />
              <span>Wishlist</span>
              {wishlist.length > 0 && <b className="nav-badge">{wishlist.length}</b>}
            </NavLink>

            {user?.role === "admin" && (
              <NavLink to="/admin" className="amz-nav-link admin-pill">
                <LayoutDashboard size={17} />
                <span>Seller Hub</span>
              </NavLink>
            )}

            <button
              type="button"
              className="amz-cart-btn"
              onClick={() => setCartDrawerOpen(true)}
            >
              <div className="cart-icon-wrap">
                <ShoppingCart size={20} />
                <span className="cart-count-badge">{cartCount}</span>
              </div>
              <span className="cart-label">Cart</span>
            </button>
          </div>
        </div>

        <nav className="amz-subnav" aria-label="Departments">
          <div className="amz-subnav-inner">
            <button
              type="button"
              className="subnav-deal-btn"
              onClick={() => selectDepartment("All", true)}
            >
              <Zap size={14} /> Today's Deals
            </button>
            {QUICK_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                className="subnav-link"
                onClick={() => selectDepartment(cat)}
              >
                {cat === "All" ? "All Products" : cat}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {pinModal && (
        <div className="modal-backdrop" onClick={() => setPinModal(false)}>
          <div className="pin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Choose your delivery location</h3>
            <p className="muted">
              Delivery options and express speeds vary by PIN code.
            </p>
            {user?.addresses?.length > 0 && (
              <div className="saved-pin-list">
                {user.addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    className={`saved-pin-item ${pincode === addr.pincode ? "active" : ""}`}
                    onClick={() => {
                      setPincode(addr.pincode);
                      setPinModal(false);
                    }}
                  >
                    <strong>
                      {addr.label} · {addr.fullName}
                    </strong>
                    <span>
                      {addr.street}, {addr.city} - {addr.pincode}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={savePincode} className="pin-form">
              <input
                type="text"
                placeholder="Enter 6-digit PIN code"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                maxLength={10}
                required
              />
              <button type="submit">Apply</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
