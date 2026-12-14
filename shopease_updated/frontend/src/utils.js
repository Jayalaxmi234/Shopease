export const FALLBACK_IMG =
  "https://placehold.co/900x700/f1f5f9/475569?text=ShopEase+Product";

export const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export function calcDiscount(price, mrp) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function deliveryDateText(days = 2) {
  const d = new Date();
  d.setDate(d.getDate() + (days || 2));
  if (days <= 1) return "Tomorrow";
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatCount(n = 0) {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K+`;
  return String(n);
}
