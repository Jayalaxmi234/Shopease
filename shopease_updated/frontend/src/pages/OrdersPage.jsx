import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Package,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import api from "../api";
import { useStore } from "../store";
import { FALLBACK_IMG, money } from "../utils";

const STEPS = ["Placed", "Processing", "Shipped", "Delivered"];

export default function OrdersPage() {
  const { notify } = useStore();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [expandedId, setExpandedId] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    setLoading(true);
    try {
      const { data } = await api.get("/orders/my");
      setOrders(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function cancelOrder(id) {
    if (!window.confirm("Cancel this order? Stock will be restored immediately.")) {
      return;
    }
    try {
      const { data } = await api.patch(`/orders/${id}/cancel`, {
        reason: "Cancelled by customer",
      });
      setOrders((old) => old.map((o) => (o._id === id ? data : o)));
      notify("Order cancelled successfully", "info");
    } catch (err) {
      notify(err.response?.data?.message || "Could not cancel order", "error");
    }
  }

  const visibleOrders =
    statusFilter === "All"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <main className="container-xl page-pad">
      <div className="page-title-row">
        <h1>My Orders</h1>
        <span className="muted">{orders.length} total orders</span>
      </div>

      <div className="status-tabs">
        {["All", "Placed", "Processing", "Shipped", "Delivered", "Cancelled"].map(
          (st) => (
            <button
              key={st}
              type="button"
              className={statusFilter === st ? "active" : ""}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          )
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="empty-box">Loading your orders…</div>
      ) : visibleOrders.length === 0 ? (
        <div className="empty-box">
          <Package size={48} strokeWidth={1.3} />
          <h3>No orders found</h3>
          <p className="muted">
            {statusFilter === "All"
              ? "You haven't placed any orders yet."
              : `No orders in "${statusFilter}" status.`}
          </p>
          <Link to="/" className="btn-primary-link">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {visibleOrders.map((o) => {
            const isCancelled = o.status === "Cancelled";
            const currentStepIdx = STEPS.indexOf(o.status);
            const isOpen = expandedId === o._id;

            return (
              <article className="order-panel" key={o._id}>
                <div className="order-panel-head">
                  <div className="order-meta-grid">
                    <div>
                      <small>ORDER PLACED</small>
                      <span>
                        {new Date(o.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <div>
                      <small>TOTAL</small>
                      <strong>{money(o.total)}</strong>
                    </div>
                    <div>
                      <small>PAYMENT</small>
                      <span>
                        {o.paymentMethod || "COD"} ({o.paymentStatus || "Pending"})
                      </span>
                    </div>
                    <div>
                      <small>ORDER #</small>
                      <span>{o._id.slice(-8).toUpperCase()}</span>
                    </div>
                  </div>

                  <div className="order-head-right">
                    <span className={`status-pill status-${o.status.toLowerCase()}`}>
                      {o.status}
                    </span>
                    <button
                      type="button"
                      className="secondary-btn sm"
                      onClick={() => setInvoiceOrder(o)}
                    >
                      <FileText size={14} /> Invoice
                    </button>
                  </div>
                </div>

                {/* VISUAL TRACKING STEPPER */}
                {!isCancelled ? (
                  <div className="tracking-stepper">
                    {STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div
                          key={step}
                          className={`track-step ${done ? "done" : ""}`}
                        >
                          <div className="track-dot">
                            {done ? <CheckCircle2 size={16} /> : idx + 1}
                          </div>
                          <span>{step}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="cancelled-banner">
                    <XCircle size={16} /> Order Cancelled
                    {o.cancelReason ? ` — ${o.cancelReason}` : ""}
                  </div>
                )}

                <div className="order-items-list">
                  {o.items.map((item, idx) => (
                    <div className="order-item-row" key={idx}>
                      <img
                        src={item.image || FALLBACK_IMG}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                      />
                      <div className="order-item-meta">
                        <Link to={`/product/${item.product}`} className="order-item-name">
                          {item.name}
                        </Link>
                        {item.variant && (
                          <span className="variant-chip">{item.variant}</span>
                        )}
                        <span className="muted">
                          Qty: {item.quantity} × {money(item.price)}
                        </span>
                      </div>
                      <strong>{money(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>

                <div className="order-panel-foot">
                  <p className="muted">
                    <Truck size={14} /> Deliver to: {o.shippingAddress}
                  </p>
                  <div className="order-foot-btns">
                    {["Placed", "Processing"].includes(o.status) && (
                      <button
                        type="button"
                        className="danger-btn"
                        onClick={() => cancelOrder(o._id)}
                      >
                        Cancel Order
                      </button>
                    )}
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setExpandedId(isOpen ? null : o._id)}
                    >
                      {isOpen ? (
                        <>
                          Hide Timeline <ChevronUp size={15} />
                        </>
                      ) : (
                        <>
                          Tracking Updates <ChevronDown size={15} />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="tracking-timeline">
                    {(o.trackingHistory?.length
                      ? o.trackingHistory
                      : [{ status: o.status, note: "Order recorded", timestamp: o.createdAt }]
                    ).map((ev, i) => (
                      <div className="timeline-row" key={i}>
                        <b>{ev.status}</b>
                        <span>{ev.note}</span>
                        <small>
                          {new Date(ev.timestamp).toLocaleString("en-IN")}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {invoiceOrder && (
        <div className="modal-backdrop" onClick={() => setInvoiceOrder(null)}>
          <div className="invoice-modal" onClick={(e) => e.stopPropagation()}>
            <div className="invoice-head">
              <div>
                <h2>ShopEase Tax Invoice</h2>
                <p className="muted">
                  Order #{invoiceOrder._id.slice(-8).toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                className="drawer-close"
                onClick={() => setInvoiceOrder(null)}
              >
                <X size={20} />
              </button>
            </div>
            <p>
              <b>Date:</b>{" "}
              {new Date(invoiceOrder.createdAt).toLocaleString("en-IN")}
            </p>
            <p>
              <b>Ship To:</b> {invoiceOrder.shippingAddress}
            </p>
            <p>
              <b>Payment:</b> {invoiceOrder.paymentMethod || "COD"} (
              {invoiceOrder.paymentStatus || "Pending"})
            </p>
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((it, i) => (
                  <tr key={i}>
                    <td>{it.name}</td>
                    <td>{it.quantity}</td>
                    <td>{money(it.price)}</td>
                    <td>{money(it.price * it.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="invoice-totals">
              {invoiceOrder.discount > 0 && (
                <p className="green">
                  Coupon Discount ({invoiceOrder.couponCode}): −
                  {money(invoiceOrder.discount)}
                </p>
              )}
              <h3>Grand Total: {money(invoiceOrder.total)}</h3>
            </div>
            <button
              type="button"
              className="btn-pdp-buy wide"
              onClick={() => window.print()}
            >
              Print Invoice
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
