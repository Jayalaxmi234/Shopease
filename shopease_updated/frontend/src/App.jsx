import React from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { CheckCircle2, Info, ShoppingBag, XCircle } from "lucide-react";
import { useStore } from "./store";
import Header from "./components/Header";
import CartDrawer from "./components/CartDrawer";
import HomePage from "./pages/HomePage";
import ProductDetailPage from "./pages/ProductDetailPage";
import CartPage from "./pages/CartPage";
import OrdersPage from "./pages/OrdersPage";
import { AuthPage, ProfilePage, WishlistPage } from "./pages/AccountPages";
import AdminPage from "./pages/AdminPage";

function AdminGate() {
  const { user } = useStore();
  return user?.role === "admin" ? <AdminPage /> : <Navigate to="/login" replace />;
}

function CustomerGate({ children }) {
  const { user } = useStore();
  return user ? children : <Navigate to="/login" replace />;
}

function ToastContainer() {
  const { toasts } = useStore();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item toast-${t.type}`}>
          {t.type === "success" ? (
            <CheckCircle2 size={17} />
          ) : t.type === "error" ? (
            <XCircle size={17} />
          ) : (
            <Info size={17} />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="amz-footer">
      <div className="footer-top">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          Back to top
        </a>
      </div>
      <div className="footer-grid">
        <div>
          <div className="footer-brand">
            <ShoppingBag size={20} /> ShopEase
          </div>
          <p>
            Your one-stop online marketplace for electronics, fashion, home essentials,
            and more — powered by MongoDB &amp; React.
          </p>
        </div>
        <div>
          <h4>SHOP BY CATEGORY</h4>
          <Link to="/?category=Mobiles%20%26%20Tablets">Mobiles &amp; Tablets</Link>
          <Link to="/?category=Electronics">Electronics &amp; Audio</Link>
          <Link to="/?category=Fashion">Fashion &amp; Apparel</Link>
          <Link to="/?category=Home%20%26%20Kitchen">Home &amp; Kitchen</Link>
        </div>
        <div>
          <h4>YOUR ACCOUNT</h4>
          <Link to="/profile">My Profile &amp; Addresses</Link>
          <Link to="/orders">Track Orders</Link>
          <Link to="/wishlist">Saved Wishlist</Link>
          <Link to="/cart">Shopping Cart</Link>
        </div>
        <div>
          <h4>PROMISES</h4>
          <span>100% Authentic Products</span>
          <span>Free Express Delivery</span>
          <span>7-Day Easy Replacement</span>
          <span>Cash on Delivery &amp; UPI</span>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} ShopEase Marketplace · MERN Stack + MongoDB
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <CartDrawer />
      <ToastContainer />
      <div className="app-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route
            path="/orders"
            element={
              <CustomerGate>
                <OrdersPage />
              </CustomerGate>
            }
          />
          <Route
            path="/profile"
            element={
              <CustomerGate>
                <ProfilePage />
              </CustomerGate>
            }
          />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage register />} />
          <Route path="/admin" element={<AdminGate />} />
          <Route
            path="*"
            element={
              <main className="container-xl page-pad">
                <div className="empty-box">
                  <h1>Page not found</h1>
                  <Link to="/" className="btn-primary-link">
                    Return Home
                  </Link>
                </div>
              </main>
            }
          />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
