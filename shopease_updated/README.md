# ShopEase — Full-Stack MERN E-Commerce Marketplace

**ShopEase** is a full-stack e-commerce web application built with the **MERN stack (MongoDB, Express.js, React.js, Node.js)**. Inspired by modern marketplaces like Amazon and Flipkart, it solves the problem of managing an end-to-end online retail experience—connecting customers to a searchable, filterable product catalog with persistent carts, wishlists, promo coupons, customer reviews, Q&A, and order tracking, while giving store administrators a real-time Seller Hub for inventory, analytics, coupons, and order fulfillment.

---

## Problem Solved & Core User Workflows

Small and mid-sized online stores often struggle with fragmented tools for product discovery, cart persistence across devices, stock-safe checkout, and order tracking. ShopEase unifies these into two seamless workflows backed by MongoDB:

1. **Customer Shopping Workflow**:
   - Browse the storefront by department, search with live autocomplete, filter by price/brand/rating/stock, and compare up to 3 products side by side.
   - Open dedicated product detail pages with image galleries, color/size variants, coupon offers, verified-purchase customer reviews, and Q&A.
   - Sync cart, wishlist, saved addresses, and recently viewed items directly with MongoDB upon login.
   - Apply promo coupons at checkout, select saved delivery addresses and payment methods (`UPI`, `CARD`, `NETBANKING`, `COD`), place stock-safe orders, track delivery stages, download invoices, or cancel eligible orders (restoring stock).
2. **Admin / Seller Hub Workflow**:
   - Monitor real-time MongoDB analytics (total revenue, active orders, customer count, top sellers, low-stock alerts, and category stats).
   - Create, edit, and delete products with MRP, discounts, highlights, and Deal-of-the-Day flags.
   - Update customer order fulfillment statuses (`Placed → Processing → Shipped → Delivered / Cancelled`) with tracking logs.
   - Create and manage promotional discount coupons.

---

## Features & Functionality

### Storefront & Product Discovery
- **53-Product MongoDB Catalog** across 10 categories (`Mobiles & Tablets`, `Electronics`, `Fashion`, `Footwear`, `Home & Kitchen`, `Appliances`, `Beauty`, `Sports`, `Stationery`, `Accessories`).
- **Auto-Playing Hero Carousel**, category quick-tiles, and **Deals of the Day** strip with a live countdown timer.
- **Mega Search Bar** with category selector and live autocomplete dropdown.
- **Multi-Faceted Filtering & Sorting**: Filter by category, price range buckets, brand checkboxes, customer rating (`4.5★+`, `4★+`, `3★+`), in-stock availability, and deals; sort by Featured, Best Sellers, Price, Rating, or Newest.
- **Product Comparison Modal**: Compare up to 3 products side by side.
- **Recently Viewed Strip**: Tracks viewed items in MongoDB for signed-in users.

### Product Details, Reviews & Q&A
- Multi-image gallery with hover zoom, color/size variant pills, and delivery estimate by PIN code.
- **Customer Ratings & Reviews**: 5★–1★ rating distribution bars, verified-purchase detection against `orders`, helpful upvotes, and automatic rating recalculation on `Product`.
- **Customer Q&A**: Ask product questions and post customer/seller answers stored in MongoDB.

### Cart, Wishlist, Checkout & Orders
- **Slide-Over Cart Drawer** & inline `− qty +` steppers on product cards.
- **MongoDB-Persisted Cart & Wishlist** (guest `localStorage` automatically merges into MongoDB on login).
- **Promo Coupons** (`WELCOME10`, `MEGA20`, `SAVE250`, `FESTIVE500`) validated server-side.
- **Saved Address Book** & multi-step checkout with `UPI`, `CARD`, `NETBANKING`, and `COD`.
- **Visual Order Tracking**: 4-step progress bar, timestamped tracking history, printable tax invoice modal, and customer order cancellation that restores product stock.

### Security & Admin Seller Hub
- `bcryptjs` password hashing (cost 12), JWT authentication (`30m` expiry), role-based `admin` middleware, `helmet` security headers, CORS, `express-rate-limit`, and `express-validator` input validation.
- **Admin Seller Hub**: MongoDB aggregation KPIs, low-stock alerts, product CRUD, order status management, and coupon management.

---

## Technologies Used

- **Database**: MongoDB + Mongoose (`^8.9.5`)
- **Backend**: Node.js (`v22`), Express.js (`^4.21.2`), `bcryptjs`, `jsonwebtoken`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `dotenv`
- **Frontend**: React (`^18.3.1`), React Router (`^6.28.1`), Vite (`^6.0.7`), Axios (`^1.7.9`), Lucide React (`^0.468.0`), Custom CSS
- **Testing**: Node built-in test runner (`node --test`), Supertest (`^7.0.0`), `mongodb-memory-server` (`^10.1.3`)

---

## Application Architecture

```text
ShopEase-Enhanced-Complete/shopease_updated/
├── backend/
│   ├── server.js                  # Entry point: env checks, MongoDB connect, Express listen
│   ├── seed.js                    # Idempotent seeder (53 products, 4 coupons, reviews, Q&A, users)
│   ├── .env.example               # Environment configuration template
│   ├── src/
│   │   ├── app.js                 # Express app, Helmet, CORS, rate limiters, route mounting, error handler
│   │   ├── models.js              # Mongoose schemas: User, Product, Review, Question, Coupon, Order
│   │   ├── middleware.js          # protect (JWT), admin (RBAC), validate (express-validator)
│   │   └── routes/
│   │       ├── auth.js            # Register, login, profile, saved addresses CRUD
│   │       ├── products.js        # Catalog search/filter/meta, CRUD, reviews, Q&A
│   │       ├── userData.js        # MongoDB cart, wishlist, recently-viewed sync
│   │       ├── coupons.js         # Offer listing, validation, admin coupon CRUD
│   │       └── orders.js          # Atomic stock checkout, cancel, status tracking, admin analytics
│   └── tests/
│       └── api.test.js            # 17 automated API & database integration tests
├── frontend/
│   ├── index.html
│   ├── vite.config.js             # Proxies /api -> http://127.0.0.1:5000
│   └── src/
│       ├── api.js                 # Axios instance with JWT Bearer interceptor
│       ├── store.jsx              # Global React context (auth, cart/wishlist MongoDB sync, toasts)
│       ├── utils.js               # Currency, discount, delivery date helpers
│       ├── style.css              # Responsive Amazon/Flipkart-inspired styling
│       ├── components/            # Header, CartDrawer, ProductCard, CompareModal
│       └── pages/                 # HomePage, ProductDetailPage, CartPage, OrdersPage, AccountPages, AdminPage
└── docs/
    ├── CODE0_ACTIVITY_LOG.md      # Code0 VS Code Extension activity worksheet
    ├── DATABASE_CHECK.md          # MongoDB Compass persistence verification checklist
    └── VERIFICATION.md            # Automated & local verification log
```

```mermaid
flowchart LR
    React["React + Vite Frontend (:5173)"] -->|"Axios /api/* (Vite Proxy + JWT)"| Express["Express API (:5000)"]
    Express -->|"Mongoose ODM"| MongoDB[("MongoDB: shopease")]
    MongoDB --- Collections["users | products | reviews | questions | coupons | orders"]
```

---

## Setup & Installation Instructions

### Prerequisites
- **Node.js** v20 LTS or newer (verified on v22.14.0)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Configure Environment Variables
```powershell
cd backend
copy .env.example .env
```
Edit `backend/.env` and ensure `MONGO_URI`, a 32+ character `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (12+ chars) are set.

### 2. Install Dependencies & Seed MongoDB
```powershell
# Backend
cd backend
npm install
npm run seed

# Frontend (in another terminal)
cd frontend
npm install
```

---

## Instructions to Run the Application

Run both servers in separate terminals:

```powershell
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Storefront (http://localhost:5173)
cd frontend
npm run dev
```

- **Storefront**: http://localhost:5173
- **API Health**: http://localhost:5000/api/health
- **Database Health**: http://localhost:5000/api/health/db (`{"status":"ok","database":"connected"}`)

### Seeded Demo Accounts
- **Customer**: `customer@shopease.local` / `Customer123!` (or register a new account on `/register`)
- **Admin**: `admin@shopease.local` / `ChangeThisAdminPassword123!` (configured via `backend/.env`)

---

## Testing, Debugging & Known Limitations

### Automated Verification
- **Backend Integration Tests**: `cd backend && npm test` — **17 / 17 tests passing** using Node's test runner, Supertest, and `mongodb-memory-server` (covers auth validation, RBAC, catalog CRUD, atomic stock checkout/conflicts, MongoDB cart & wishlist persistence, review rating aggregation, Q&A, coupon discounts, order cancellation stock restoration, saved addresses, and admin analytics).
- **Frontend Production Build**: `cd frontend && npm run build` — Vite builds cleanly with zero errors.
- **Live Database & Image Check**: Verified `53` products, `4` coupons, `16` reviews, `8` questions, `3` users in local MongoDB `shopease`, and verified all `61` product image URLs return HTTP `200`.

### Known Limitations
- **Simulated Payments**: Checkout records `paymentMethod` (`UPI`, `CARD`, `NETBANKING`, `COD`) and `paymentStatus` in MongoDB without integrating a live payment gateway (Razorpay/Stripe).
- **Stock Concurrency**: Stock updates use conditional atomic `findOneAndUpdate` (`stock >= quantity`) with rollback compensation instead of multi-document replica-set transactions.
- **Client Auth Storage**: JWT is stored in `localStorage` for educational simplicity; production deployments should use `HttpOnly`, `Secure`, `SameSite` cookies.
- **No Email/File Upload Service**: Product images use external URLs rather than S3/Cloudinary uploads, and there is no SMTP password-reset email flow.

---

## Screenshots / Demonstration

> **Note for submission**: Capture and link screenshots of your running local app before submitting (e.g., `docs/screenshots/home.png`, `product-detail.png`, `checkout.png`, `orders-tracking.png`, `admin-hub.png`) or add a short screen-recording link here:
- Storefront & Filters: *(Add screenshot)*
- Product Detail Page (Reviews & Q&A): *(Add screenshot)*
- Cart, Coupons & Checkout: *(Add screenshot)*
- Order Tracking & Admin Seller Hub: *(Add screenshot)*
- MongoDB Compass (`shopease` collections): *(Add screenshot)*

---

## AI Development Experience (Code0 VS Code Extension)

This project includes a structured Code0 activity worksheet in [`docs/CODE0_ACTIVITY_LOG.md`](docs/CODE0_ACTIVITY_LOG.md) for the **Code0 VS Code Extension** (`https://marketplace.visualstudio.com/items?itemName=frigga.code0`).

Complete the 5 documented tasks directly inside VS Code with Code0 and record your actual outputs and independent verification results in [`docs/CODE0_ACTIVITY_LOG.md`](docs/CODE0_ACTIVITY_LOG.md) and summarize them below:

1. **Application Understanding**: Inspecting the React-to-Express data flow (`api.js` → Express routes → Mongoose models).
2. **React Component Development**: Reviewing interactive UI components (`AdminPage.jsx`, `ProductDetailPage.jsx`, `CartPage.jsx`) for validation, loading, and error states.
3. **API & Database Integration**: Auditing atomic stock reservation, coupon calculation, and order cancellation in `backend/src/routes/orders.js` and `userData.js`.
4. **Debugging & Refactoring**: Reviewing JWT authentication, role-based access control (`protect` / `admin`), and image URL validation.
5. **Automated Testing**: Expanding and running `backend/tests/api.test.js` (`npm test`) and verifying MongoDB persistence in Compass.
