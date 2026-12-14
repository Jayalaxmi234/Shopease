import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Box,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import { FALLBACK_IMG, money } from "../utils";

const BLANK_PRODUCT = {
  name: "",
  brand: "",
  description: "",
  price: "",
  mrp: "",
  category: "Electronics",
  stock: "10",
  image: "https://placehold.co/600x400?text=Product",
  highlightsText: "",
  isFeatured: false,
  isDealOfDay: false,
};

export default function AdminPage() {
  const { notify } = useStore();
  const [tab, setTab] = useState("analytics");
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [prodSearch, setProdSearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(BLANK_PRODUCT);
  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discountType: "percent",
    discountValue: "10",
    minOrderAmount: "499",
    maxDiscount: "500",
  });
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      const [aRes, pRes, oRes, cRes] = await Promise.all([
        api.get("/orders/admin/analytics"),
        api.get("/products?limit=200"),
        api.get("/orders"),
        api.get("/coupons"),
      ]);
      setAnalytics(aRes.data);
      setProducts(pRes.data);
      setOrders(oRes.data);
      setCoupons(cRes.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin data");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveProduct(e) {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        brand: form.brand || "ShopEase",
        description: form.description,
        price: Number(form.price),
        mrp: form.mrp ? Number(form.mrp) : Math.round(Number(form.price) * 1.25),
        stock: Number(form.stock),
        category: form.category,
        image: form.image,
        images: [form.image],
        highlights: form.highlightsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        isFeatured: Boolean(form.isFeatured),
        isDealOfDay: Boolean(form.isDealOfDay),
      };

      if (editId) {
        await api.put(`/products/${editId}`, payload);
        notify("Product updated in MongoDB", "success");
      } else {
        await api.post("/products", payload);
        notify("New product created in MongoDB", "success");
      }
      setEditId(null);
      setForm(BLANK_PRODUCT);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || "Could not save product", "error");
    }
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product permanently?")) return;
    try {
      await api.delete(`/products/${id}`);
      notify("Product deleted", "info");
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || "Delete failed", "error");
    }
  }

  async function updateOrderStatus(id, status) {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      notify(`Order updated to ${status}`, "success");
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || "Update failed", "error");
    }
  }

  async function createCoupon(e) {
    e.preventDefault();
    try {
      await api.post("/coupons", {
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount || 0),
        maxDiscount: Number(couponForm.maxDiscount || 0),
      });
      setCouponForm({
        code: "",
        description: "",
        discountType: "percent",
        discountValue: "10",
        minOrderAmount: "499",
        maxDiscount: "500",
      });
      notify("Coupon created in MongoDB", "success");
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || "Coupon creation failed", "error");
    }
  }

  async function deleteCoupon(id) {
    await api.delete(`/coupons/${id}`);
    notify("Coupon deleted", "info");
    loadAll();
  }

  const visibleProducts = products.filter((p) =>
    `${p.name} ${p.brand || ""} ${p.category}`
      .toLowerCase()
      .includes(prodSearch.toLowerCase())
  );

  return (
    <main className="container-xl page-pad">
      <div className="page-title-row">
        <div>
          <h1>ShopEase Seller &amp; Admin Hub</h1>
          <p className="muted">
            Real-time MongoDB analytics, catalog management, order fulfillment &amp;
            offers.
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="admin-tabs">
        <button
          type="button"
          className={tab === "analytics" ? "active" : ""}
          onClick={() => setTab("analytics")}
        >
          <BarChart3 size={16} /> Analytics
        </button>
        <button
          type="button"
          className={tab === "products" ? "active" : ""}
          onClick={() => setTab("products")}
        >
          <Box size={16} /> Products ({products.length})
        </button>
        <button
          type="button"
          className={tab === "orders" ? "active" : ""}
          onClick={() => setTab("orders")}
        >
          <Package size={16} /> Orders ({orders.length})
        </button>
        <button
          type="button"
          className={tab === "coupons" ? "active" : ""}
          onClick={() => setTab("coupons")}
        >
          <Tag size={16} /> Coupons ({coupons.length})
        </button>
      </div>

      {/* TAB 1: ANALYTICS */}
      {tab === "analytics" && analytics && (
        <div className="analytics-wrap">
          <div className="kpi-grid">
            <div className="kpi-card">
              <IndianRupee size={22} />
              <div>
                <span>Total Revenue</span>
                <strong>{money(analytics.totalRevenue)}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <ShoppingBag size={22} />
              <div>
                <span>Active Orders</span>
                <strong>{analytics.activeOrders}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <Box size={22} />
              <div>
                <span>Catalog Products</span>
                <strong>{analytics.totalProducts}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <Users size={22} />
              <div>
                <span>Registered Customers</span>
                <strong>{analytics.totalUsers}</strong>
              </div>
            </div>
          </div>

          <div className="analytics-two-col">
            <section className="panel-card">
              <h3>Top Selling Products</h3>
              <div className="mini-list">
                {analytics.topProducts?.map((p) => (
                  <div className="mini-list-row" key={p._id}>
                    <img
                      src={p.image}
                      alt={p.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                    <div>
                      <b>{p.name}</b>
                      <small>
                        {p.soldCount} sold · {money(p.price)}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel-card">
              <h3>
                <AlertTriangle size={17} color="#dc2626" /> Low Stock Alerts (≤5 units)
              </h3>
              {analytics.lowStockProducts?.length === 0 ? (
                <p className="muted">All products are well stocked!</p>
              ) : (
                <div className="mini-list">
                  {analytics.lowStockProducts?.map((p) => (
                    <div className="mini-list-row" key={p._id}>
                      <img
                        src={p.image}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                      <div>
                        <b>{p.name}</b>
                        <small className="low-stock">
                          Only {p.stock} left in stock
                        </small>
                      </div>
                      <button
                        type="button"
                        className="secondary-btn sm"
                        onClick={() => {
                          setTab("products");
                          setEditId(p._id);
                          setForm({
                            name: p.name,
                            brand: p.brand || "",
                            description: p.description || "",
                            price: String(p.price),
                            mrp: String(p.mrp || ""),
                            category: p.category,
                            stock: String(p.stock),
                            image: p.image,
                            highlightsText: (p.highlights || []).join("\n"),
                            isFeatured: Boolean(p.isFeatured),
                            isDealOfDay: Boolean(p.isDealOfDay),
                          });
                        }}
                      >
                        Restock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="panel-card">
            <h3>Inventory by Category</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Products</th>
                    <th>Units in Stock</th>
                    <th>Units Sold</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.categoryStats?.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <b>{c._id}</b>
                      </td>
                      <td>{c.count}</td>
                      <td>{c.totalStock}</td>
                      <td>{c.soldUnits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {tab === "products" && (
        <div className="admin-products-wrap">
          <section className="panel-card">
            <h2>{editId ? "Edit Product" : "Add New Product"}</h2>
            <form className="admin-prod-form" onSubmit={saveProduct}>
              <input
                required
                minLength={2}
                placeholder="Product Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                placeholder="Brand (e.g. SoundCraft)"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
              <input
                required
                type="number"
                min="0"
                step="0.01"
                placeholder="Selling Price (₹)"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="MRP (₹)"
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
              />
              <input
                required
                type="number"
                min="0"
                placeholder="Stock Quantity"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
              <input
                placeholder="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <input
                className="full"
                placeholder="Primary Image URL"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
              <textarea
                className="full"
                rows={2}
                placeholder="Product Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
              <textarea
                className="full"
                rows={2}
                placeholder="Highlights (one bullet per line)"
                value={form.highlightsText}
                onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
              />
              <div className="admin-check-row full">
                <label>
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />{" "}
                  Featured Product
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={form.isDealOfDay}
                    onChange={(e) =>
                      setForm({ ...form, isDealOfDay: e.target.checked })
                    }
                  />{" "}
                  Deal of the Day
                </label>
              </div>
              <div className="admin-form-btns full">
                <button type="submit" className="btn-pdp-buy">
                  <Plus size={16} /> {editId ? "Save Changes" : "Create Product"}
                </button>
                {editId && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setEditId(null);
                      setForm(BLANK_PRODUCT);
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="panel-card">
            <div className="admin-table-head">
              <h2>Catalog Inventory ({visibleProducts.length})</h2>
              <input
                type="search"
                placeholder="Search products..."
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
              />
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price / MRP</th>
                    <th>Stock</th>
                    <th>Sold</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div className="tbl-prod-cell">
                          <img
                            src={p.image}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_IMG;
                            }}
                          />
                          <div>
                            <b>{p.name}</b>
                            <small>{p.brand}</small>
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td>
                        <b>{money(p.price)}</b>
                        {p.mrp > p.price && (
                          <small className="mrp-strike"> {money(p.mrp)}</small>
                        )}
                      </td>
                      <td>{p.stock}</td>
                      <td>{p.soldCount || 0}</td>
                      <td>
                        <div className="tbl-actions">
                          <button
                            type="button"
                            className="secondary-btn sm"
                            onClick={() => {
                              setEditId(p._id);
                              setForm({
                                name: p.name,
                                brand: p.brand || "",
                                description: p.description || "",
                                price: String(p.price),
                                mrp: String(p.mrp || ""),
                                category: p.category,
                                stock: String(p.stock),
                                image: p.image,
                                highlightsText: (p.highlights || []).join("\n"),
                                isFeatured: Boolean(p.isFeatured),
                                isDealOfDay: Boolean(p.isDealOfDay),
                              });
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="danger-btn sm"
                            onClick={() => deleteProduct(p._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === "orders" && (
        <section className="panel-card">
          <h2>Customer Orders ({orders.length})</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td>
                      <b>#{o._id.slice(-7).toUpperCase()}</b>
                    </td>
                    <td>
                      <div>{o.user?.name || "Customer"}</div>
                      <small className="muted">{o.user?.email}</small>
                    </td>
                    <td>{o.items?.reduce((s, i) => s + i.quantity, 0)} items</td>
                    <td>
                      <b>{money(o.total)}</b>
                    </td>
                    <td>
                      {o.paymentMethod || "COD"} ({o.paymentStatus || "Pending"})
                    </td>
                    <td>
                      <select
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o._id, e.target.value)}
                      >
                        {[
                          "Placed",
                          "Processing",
                          "Shipped",
                          "Delivered",
                          "Cancelled",
                        ].map((st) => (
                          <option key={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: COUPONS */}
      {tab === "coupons" && (
        <div className="analytics-two-col">
          <section className="panel-card">
            <h2>Create Promo Coupon</h2>
            <form className="admin-prod-form" onSubmit={createCoupon}>
              <input
                required
                placeholder="Code (e.g. SUPER25)"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                }
              />
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountType: e.target.value })
                }
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
              <input
                required
                type="number"
                min="1"
                placeholder="Discount Value"
                value={couponForm.discountValue}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountValue: e.target.value })
                }
              />
              <input
                type="number"
                min="0"
                placeholder="Min Order Amount (₹)"
                value={couponForm.minOrderAmount}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, minOrderAmount: e.target.value })
                }
              />
              <input
                type="number"
                min="0"
                placeholder="Max Discount Cap (₹)"
                value={couponForm.maxDiscount}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, maxDiscount: e.target.value })
                }
              />
              <input
                required
                className="full"
                placeholder="Offer Description"
                value={couponForm.description}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, description: e.target.value })
                }
              />
              <button type="submit" className="btn-pdp-buy full">
                Create Coupon
              </button>
            </form>
          </section>

          <section className="panel-card">
            <h2>Active Coupons</h2>
            <div className="mini-list">
              {coupons.map((c) => (
                <div className="mini-list-row" key={c._id}>
                  <div style={{ flex: 1 }}>
                    <b>{c.code}</b>
                    <small>{c.description}</small>
                  </div>
                  <button
                    type="button"
                    className="danger-btn sm"
                    onClick={() => deleteCoupon(c._id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
