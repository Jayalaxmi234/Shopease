import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Flame,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Truck,
  X,
  Zap,
} from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import ProductCard from "../components/ProductCard";
import CompareModal from "../components/CompareModal";
import { calcDiscount, FALLBACK_IMG, money } from "../utils";

const HERO_SLIDES = [
  {
    badge: "MEGA ELECTRONICS FEST",
    title: "Next-Gen 5G Phones, Laptops & Studio Audio",
    subtitle: "Up to 45% OFF · Extra 20% off with code MEGA20",
    cta: "Shop Electronics",
    category: "Electronics",
    bg: "linear-gradient(120deg, #0f172a 0%, #1e3a8a 55%, #2563eb 100%)",
    img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
  },
  {
    badge: "FASHION & FOOTWEAR DROP",
    title: "Fresh Streetwear, Sneakers & Everyday Staples",
    subtitle: "Flat ₹250 OFF on orders above ₹1,499 with code SAVE250",
    cta: "Explore Fashion",
    category: "Fashion",
    bg: "linear-gradient(120deg, #3b0764 0%, #6d28d9 55%, #db2777 100%)",
    img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
  },
  {
    badge: "SMART HOME & KITCHEN",
    title: "Upgrade Your Kitchen & Living Space",
    subtitle: "Air Fryers, Espresso Makers, Decor & Free Express Delivery",
    cta: "Shop Home & Kitchen",
    category: "Home & Kitchen",
    bg: "linear-gradient(120deg, #064e3b 0%, #047857 55%, #0d9488 100%)",
    img: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=85",
  },
  {
    badge: "FITNESS & WELLNESS",
    title: "Build Your Home Gym & Daily Routine",
    subtitle: "Dumbbells, Yoga Mats, Insulated Bottles & Skincare Kits",
    cta: "Shop Sports",
    category: "Sports",
    bg: "linear-gradient(120deg, #7c2d12 0%, #c2410c 55%, #ea580c 100%)",
    img: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=85",
  },
];

const CATEGORY_TILES = [
  { name: "Mobiles & Tablets", emoji: "📱", color: "#eff6ff" },
  { name: "Electronics", emoji: "🎧", color: "#f0fdf4" },
  { name: "Fashion", emoji: "👕", color: "#fdf2f8" },
  { name: "Footwear", emoji: "👟", color: "#fff7ed" },
  { name: "Home & Kitchen", emoji: "🏠", color: "#ecfeff" },
  { name: "Appliances", emoji: "☕", color: "#fefce8" },
  { name: "Beauty", emoji: "✨", color: "#faf5ff" },
  { name: "Sports", emoji: "🏋️", color: "#f0fdfa" },
  { name: "Stationery", emoji: "📓", color: "#fef2f2" },
  { name: "Accessories", emoji: "⌚", color: "#f8fafc" },
];

const PRICE_BUCKETS = [
  { label: "All Prices", min: "", max: "" },
  { label: "Under ₹500", min: "", max: "500" },
  { label: "₹500 – ₹1,500", min: "500", max: "1500" },
  { label: "₹1,500 – ₹5,000", min: "1500", max: "5000" },
  { label: "Above ₹5,000", min: "5000", max: "" },
];

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { recentlyViewed, compareList } = useStore();

  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [slide, setSlide] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  // Filters synced with URL params where appropriate
  const urlCategory = searchParams.get("category") || "All";
  const urlSearch = searchParams.get("search") || "";
  const urlDeal = searchParams.get("deal") === "true";

  const [category, setCategory] = useState(urlCategory);
  const [search, setSearch] = useState(urlSearch);
  const [dealsOnly, setDealsOnly] = useState(urlDeal);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [priceBucket, setPriceBucket] = useState(0);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState("featured");

  // Countdown timer for Deal of the Day
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    setCategory(urlCategory);
    setSearch(urlSearch);
    setDealsOnly(urlDeal);
  }, [urlCategory, urlSearch, urlDeal]);

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/products?limit=200")
      .then((res) => {
        if (!active) return;
        setAllProducts(Array.isArray(res.data) ? res.data : []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not load products. Ensure the backend server is running."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const counts = {};
    allProducts.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  }, [allProducts]);

  const brands = useMemo(() => {
    const subset =
      category === "All"
        ? allProducts
        : allProducts.filter((p) => p.category === category);
    const counts = {};
    subset.forEach((p) => {
      if (p.brand) counts[p.brand] = (counts[p.brand] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([name, count]) => ({ name, count }));
  }, [allProducts, category]);

  const dealsOfTheDay = useMemo(
    () => allProducts.filter((p) => p.isDealOfDay).slice(0, 6),
    [allProducts]
  );

  const filteredProducts = useMemo(() => {
    let list = [...allProducts];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((p) =>
        `${p.name} ${p.brand || ""} ${p.category} ${p.subCategory || ""} ${p.description || ""}`
          .toLowerCase()
          .includes(q)
      );
    }
    if (category !== "All") {
      list = list.filter((p) => p.category === category);
    }
    if (dealsOnly) {
      list = list.filter((p) => p.isDealOfDay);
    }
    if (selectedBrands.length > 0) {
      list = list.filter((p) => selectedBrands.includes(p.brand));
    }
    const bucket = PRICE_BUCKETS[priceBucket];
    if (bucket.min) list = list.filter((p) => p.price >= Number(bucket.min));
    if (bucket.max) list = list.filter((p) => p.price <= Number(bucket.max));
    if (minRating > 0) {
      list = list.filter((p) => (p.rating || 4.2) >= minRating);
    }
    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }

    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    else if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    else if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    else if (sort === "bestseller")
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    else if (sort === "newest")
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else {
      list.sort(
        (a, b) =>
          Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
          (b.soldCount || 0) - (a.soldCount || 0)
      );
    }

    return list;
  }, [
    allProducts,
    search,
    category,
    dealsOnly,
    selectedBrands,
    priceBucket,
    minRating,
    inStockOnly,
    sort,
  ]);

  function selectCategory(cat) {
    setCategory(cat);
    setSelectedBrands([]);
    const next = new URLSearchParams(searchParams);
    if (cat === "All") next.delete("category");
    else next.set("category", cat);
    setSearchParams(next, { replace: true });
  }

  function clearAllFilters() {
    setCategory("All");
    setSearch("");
    setDealsOnly(false);
    setSelectedBrands([]);
    setPriceBucket(0);
    setMinRating(0);
    setInStockOnly(false);
    setSearchParams({}, { replace: true });
  }

  const hasActiveFilters =
    category !== "All" ||
    search.trim() !== "" ||
    dealsOnly ||
    selectedBrands.length > 0 ||
    priceBucket !== 0 ||
    minRating > 0 ||
    inStockOnly;

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const activeSlide = HERO_SLIDES[slide];

  return (
    <div className="home-wrap">
      {/* HERO CAROUSEL */}
      {!search.trim() && category === "All" && !dealsOnly && (
        <section className="hero-carousel" style={{ background: activeSlide.bg }}>
          <button
            type="button"
            className="hero-arrow left"
            onClick={() =>
              setSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
            }
            aria-label="Previous banner"
          >
            <ChevronLeft size={22} />
          </button>

          <div className="hero-inner">
            <div className="hero-copy">
              <span className="hero-badge">
                <Sparkles size={13} /> {activeSlide.badge}
              </span>
              <h1>{activeSlide.title}</h1>
              <p>{activeSlide.subtitle}</p>
              <div className="hero-cta-row">
                <button
                  type="button"
                  className="hero-cta-btn"
                  onClick={() => {
                    selectCategory(activeSlide.category);
                    document
                      .getElementById("catalog-section")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {activeSlide.cta} <ChevronRight size={17} />
                </button>
                <button
                  type="button"
                  className="hero-sec-btn"
                  onClick={() => {
                    setDealsOnly(true);
                    document
                      .getElementById("catalog-section")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Zap size={15} /> View Flash Deals
                </button>
              </div>
              <div className="hero-trust-strip">
                <span>
                  <Truck size={14} /> Free Express Delivery
                </span>
                <span>
                  <ShieldCheck size={14} /> 100% Genuine Brands
                </span>
                <span>
                  <Tag size={14} /> Coupons up to ₹1,500 OFF
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <img
                src={activeSlide.img}
                alt={activeSlide.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_IMG;
                }}
              />
            </div>
          </div>

          <button
            type="button"
            className="hero-arrow right"
            onClick={() => setSlide((s) => (s + 1) % HERO_SLIDES.length)}
            aria-label="Next banner"
          >
            <ChevronRight size={22} />
          </button>

          <div className="hero-dots">
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`hero-dot ${i === slide ? "active" : ""}`}
                onClick={() => setSlide(i)}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </section>
      )}

      <div className="container-xl">
        {/* CATEGORY ICON STRIP */}
        <section className="category-tiles">
          <button
            type="button"
            className={`cat-tile ${category === "All" && !dealsOnly ? "active" : ""}`}
            onClick={clearAllFilters}
          >
            <span className="cat-emoji" style={{ background: "#eff6ff" }}>
              🛍️
            </span>
            <span>All Items</span>
          </button>
          {CATEGORY_TILES.map((t) => (
            <button
              key={t.name}
              type="button"
              className={`cat-tile ${category === t.name ? "active" : ""}`}
              onClick={() => selectCategory(t.name)}
            >
              <span className="cat-emoji" style={{ background: t.color }}>
                {t.emoji}
              </span>
              <span>{t.name}</span>
            </button>
          ))}
        </section>

        {/* DEALS OF THE DAY STRIP */}
        {!search.trim() && category === "All" && !dealsOnly && dealsOfTheDay.length > 0 && (
          <section className="deals-showcase">
            <div className="deals-head">
              <div className="deals-title-group">
                <Flame size={22} className="deal-flame" />
                <h2>Deals of the Day</h2>
                <span className="countdown-pill">
                  <Clock size={14} /> Ends in {hh}:{mm}:{ss}
                </span>
              </div>
              <button
                type="button"
                className="view-all-link"
                onClick={() => setDealsOnly(true)}
              >
                View All Deals <ChevronRight size={16} />
              </button>
            </div>

            <div className="deals-strip">
              {dealsOfTheDay.map((p) => {
                const disc = calcDiscount(p.price, p.mrp);
                return (
                  <Link to={`/product/${p._id}`} className="deal-mini-card" key={p._id}>
                    <div className="deal-mini-img">
                      <img
                        src={p.image}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                      {disc > 0 && <span className="deal-mini-off">{disc}% off</span>}
                    </div>
                    <div className="deal-mini-meta">
                      <span className="deal-tag">Limited time deal</span>
                      <h4>{p.name}</h4>
                      <div className="deal-mini-price">
                        <strong>{money(p.price)}</strong>
                        {p.mrp > p.price && (
                          <span className="mrp-strike">{money(p.mrp)}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* MAIN CATALOG + SIDEBAR FILTERS */}
        <section id="catalog-section" className="marketplace-layout">
          <aside className={`filter-sidebar ${mobileFiltersOpen ? "open" : ""}`}>
            <div className="sidebar-head">
              <h3>
                <Filter size={16} /> Filters
              </h3>
              {hasActiveFilters && (
                <button type="button" className="clear-link" onClick={clearAllFilters}>
                  CLEAR ALL
                </button>
              )}
              <button
                type="button"
                className="sidebar-close-mobile"
                onClick={() => setMobileFiltersOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="filter-block">
              <h4>Category</h4>
              <div className="filter-list">
                <button
                  type="button"
                  className={`filter-cat-btn ${category === "All" ? "active" : ""}`}
                  onClick={() => selectCategory("All")}
                >
                  <span>All Departments</span>
                  <small>{allProducts.length}</small>
                </button>
                {categories.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={`filter-cat-btn ${category === c.name ? "active" : ""}`}
                    onClick={() => selectCategory(c.name)}
                  >
                    <span>{c.name}</span>
                    <small>{c.count}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-block">
              <h4>Price Range</h4>
              <div className="filter-list">
                {PRICE_BUCKETS.map((b, idx) => (
                  <label key={b.label} className="filter-radio">
                    <input
                      type="radio"
                      name="priceBucket"
                      checked={priceBucket === idx}
                      onChange={() => setPriceBucket(idx)}
                    />
                    <span>{b.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-block">
              <h4>Customer Rating</h4>
              <div className="filter-list">
                {[4.5, 4, 3, 0].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`rating-filter-btn ${minRating === r ? "active" : ""}`}
                    onClick={() => setMinRating(r)}
                  >
                    {r === 0 ? (
                      "All Ratings"
                    ) : (
                      <>
                        {r} <Star size={12} fill="#f59e0b" color="#f59e0b" /> &amp; up
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {brands.length > 0 && (
              <div className="filter-block">
                <h4>Brands</h4>
                <div className="filter-list brand-scroll">
                  {brands.map((b) => (
                    <label key={b.name} className="filter-check">
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(b.name)}
                        onChange={() =>
                          setSelectedBrands((old) =>
                            old.includes(b.name)
                              ? old.filter((x) => x !== b.name)
                              : [...old, b.name]
                          )
                        }
                      />
                      <span>{b.name}</span>
                      <small>({b.count})</small>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="filter-block">
              <h4>Availability &amp; Offers</h4>
              <label className="filter-check">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
                <span>Exclude Out of Stock</span>
              </label>
              <label className="filter-check">
                <input
                  type="checkbox"
                  checked={dealsOnly}
                  onChange={(e) => setDealsOnly(e.target.checked)}
                />
                <span>Deals of the Day Only</span>
              </label>
            </div>
          </aside>

          <div className="catalog-main">
            <div className="catalog-bar">
              <div className="catalog-bar-left">
                <button
                  type="button"
                  className="mobile-filter-trigger"
                  onClick={() => setMobileFiltersOpen(true)}
                >
                  <SlidersHorizontal size={16} /> Filters
                </button>
                <div>
                  <h2>
                    {dealsOnly
                      ? "Today's Top Deals"
                      : category === "All"
                      ? "All Products"
                      : category}
                  </h2>
                  <p className="muted">
                    Showing <b>{filteredProducts.length}</b> of {allProducts.length} products
                    {search.trim() ? ` for "${search.trim()}"` : ""}
                  </p>
                </div>
              </div>

              <div className="sort-control">
                <label htmlFor="sort-select">Sort by:</label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="featured">Relevance / Featured</option>
                  <option value="bestseller">Popularity (Best Sellers)</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Avg. Customer Review</option>
                  <option value="newest">Newest Arrivals</option>
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="active-chips">
                {category !== "All" && (
                  <button type="button" onClick={() => selectCategory("All")}>
                    {category} <X size={13} />
                  </button>
                )}
                {dealsOnly && (
                  <button type="button" onClick={() => setDealsOnly(false)}>
                    Deals Only <X size={13} />
                  </button>
                )}
                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      const next = new URLSearchParams(searchParams);
                      next.delete("search");
                      setSearchParams(next, { replace: true });
                    }}
                  >
                    Search: "{search}" <X size={13} />
                  </button>
                )}
                {selectedBrands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() =>
                      setSelectedBrands((old) => old.filter((x) => x !== b))
                    }
                  >
                    {b} <X size={13} />
                  </button>
                ))}
                {priceBucket !== 0 && (
                  <button type="button" onClick={() => setPriceBucket(0)}>
                    {PRICE_BUCKETS[priceBucket].label} <X size={13} />
                  </button>
                )}
                {minRating > 0 && (
                  <button type="button" onClick={() => setMinRating(0)}>
                    {minRating}★ &amp; up <X size={13} />
                  </button>
                )}
              </div>
            )}

            {error && <div className="alert-error">{error}</div>}

            {loading ? (
              <div className="skeleton-grid">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="skeleton-card" />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-box">
                <h3>No matching products found</h3>
                <p className="muted">
                  Try clearing some filters or searching for another keyword.
                </p>
                <button type="button" onClick={clearAllFilters}>
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="amz-product-grid">
                {filteredProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RECENTLY VIEWED */}
        {recentlyViewed.length > 0 && (
          <section className="recent-strip">
            <div className="deals-head">
              <h2>Your Recently Viewed Items</h2>
            </div>
            <div className="deals-strip">
              {recentlyViewed.map((p) => (
                <Link to={`/product/${p._id}`} className="deal-mini-card" key={p._id}>
                  <div className="deal-mini-img">
                    <img
                      src={p.image}
                      alt={p.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                  </div>
                  <div className="deal-mini-meta">
                    <h4>{p.name}</h4>
                    <div className="deal-mini-price">
                      <strong>{money(p.price)}</strong>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* FLOATING COMPARE BAR */}
      {compareList.length > 0 && (
        <div className="compare-float-bar">
          <div className="compare-float-items">
            <Scale size={18} />
            <span>
              <b>{compareList.length}</b> product{compareList.length > 1 ? "s" : ""} selected
              to compare
            </span>
          </div>
          <button type="button" onClick={() => setCompareOpen(true)}>
            Compare Now
          </button>
        </div>
      )}

      {compareOpen && <CompareModal onClose={() => setCompareOpen(false)} />}
    </div>
  );
}
