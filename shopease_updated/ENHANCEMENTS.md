# ShopEase enhancements

- Expanded the sample catalog to 40 products with individual Unsplash image URLs.
- Replaced the unreliable coffee mug image with a different coffee-themed image URL.
- Made seeding non-destructive: upserts sample products by name and does not clear products, users, or orders.
- Added live text search across product name, description and category.
- Added category filters, price/name sorting and in-stock-only filter.
- Added a persistent wishlist saved in browser localStorage.
- Added product detail modal, stock display, lazy-loaded product images and image fallback.
- Preserved the existing MongoDB URI, backend API structure, authentication, order flow and admin features.

## Apply the updated catalog

From the `backend` folder, run `npm run seed` once. Keep your existing `backend/.env` unchanged. This adds/updates the 40 catalog entries without wiping unrelated data. Restart the backend and refresh the frontend.
