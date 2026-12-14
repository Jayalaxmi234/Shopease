# Code0 AI Development Activity Log

This is an evidence worksheet. Open this repository in VS Code, run the **Code0 VS Code Extension** (`https://marketplace.visualstudio.com/items?itemName=frigga.code0`) for each task below, and fill in your actual dates, Code0 outputs, and verification notes.

## 1. Understand the Application
- **Prompt**: `"Inspect this MERN project. Explain the React-to-Express request flow from frontend/src/api.js and frontend/src/store.jsx to backend/src/routes/products.js, userData.js, and Mongoose models. Identify any architecture risks without editing files."`
- **Date**: TODO
- **How Code0 helped (actual output)**: TODO
- **Independent verification**: Trace `GET /api/products` and `PUT /api/user/cart/sync` from `frontend/src/store.jsx` to `backend/src/routes/` and inspect the `products` and `users` collections in MongoDB Compass.
- **Outcome/evidence**: TODO

## 2. React Component Development
- **Prompt**: `"Review AdminPage.jsx and ProductDetailPage.jsx in frontend/src/pages/. Suggest improvements for form validation, accessibility, loading states, and error handling."`
- **Date**: TODO
- **How Code0 helped**: TODO
- **Independent verification**: Create/edit a product in Seller Hub (`/admin`) and submit a review/question on `/product/:id`, then reload the page and confirm persistence in MongoDB.
- **Outcome/evidence**: TODO

## 3. API & Database Integration
- **Prompt**: `"Review order creation, coupon validation, stock reservation, and order cancellation in backend/src/routes/orders.js. Find edge cases around concurrent checkout and stock restoration."`
- **Date**: TODO
- **How Code0 helped**: TODO
- **Independent verification**: Run `npm test` in `backend/`; verify stock decrements on checkout, stays unchanged on `409` stock conflict, and restores on `PATCH /api/orders/:id/cancel`.
- **Outcome/evidence**: TODO

## 4. Debugging & Refactoring
- **Prompt**: `"Review authentication, JWT middleware, and role-based admin authorization in backend/src/middleware.js and routes/auth.js. Check for any security weaknesses or unhandled edge cases."`
- **Date**: TODO
- **How Code0 helped**: TODO
- **Independent verification**: Test missing/invalid token (`401`), customer accessing `/api/orders/admin/analytics` (`403`), and verified image URLs loading across the catalog.
- **Outcome/evidence**: TODO

## 5. Automated Testing
- **Prompt**: `"Review backend/tests/api.test.js. Verify coverage across auth, product CRUD, MongoDB cart/wishlist sync, reviews, Q&A, coupon checkout, order cancellation, and admin analytics."`
- **Date**: TODO
- **How Code0 helped**: TODO
- **Independent verification**: Run `npm test` (`17/17` tests passing) and perform a full end-to-end checkout in the browser.
- **Outcome/evidence**: TODO

## Reflection
Complete after using Code0: Explain which Code0 suggestions you accepted or rejected, what bugs you fixed, and what you independently verified (`TODO`).
