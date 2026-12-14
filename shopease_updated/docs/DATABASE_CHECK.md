# Verify MongoDB persistence

1. Start the backend using a valid `backend/.env`.
2. Open `GET http://localhost:5000/api/health/db`. It should return HTTP 200 and `{"status":"ok","database":"connected"}`.
3. Register a new customer through the frontend. In MongoDB Compass, open the database named in `MONGO_URI` and inspect `users`. The password field should be a bcrypt hash, never plaintext.
4. Sign in as the seeded admin, create a product, and inspect `products`.
5. Sign in as a customer, place a test order, and inspect `orders`. Confirm the order's user, item snapshots, total and shipping address are present. Confirm the relevant product stock decreased.
6. Refresh the frontend and reload the records in Compass to confirm they persist beyond the request/browser state.

Do not share `.env`, MongoDB credentials, JWT secrets, customer passwords, or real customer data in screenshots.
