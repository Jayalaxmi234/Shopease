import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "./api";

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cart") || "[]");
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("wishlist_items") || "[]");
    } catch {
      return [];
    }
  });
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [pincode, setPincode] = useState(() => localStorage.getItem("pincode") || "560001");
  const [compareList, setCompareList] = useState([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("wishlist_items", JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem("pincode", pincode);
  }, [pincode]);

  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
    else localStorage.removeItem("user");
  }, [user]);

  const syncWithServer = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || !user) return;
    try {
      const localCart = JSON.parse(localStorage.getItem("cart") || "[]");
      const localWishlist = JSON.parse(localStorage.getItem("wishlist_items") || "[]");

      const [meRes, cartRes, wishRes, recentRes] = await Promise.all([
        api.get("/auth/me"),
        localCart.length
          ? api.put("/user/cart/sync", {
              items: localCart.map((c) => ({
                productId: c._id,
                quantity: c.quantity,
                variant: c.variant || "",
              })),
            })
          : api.get("/user/cart"),
        localWishlist.length
          ? api.put("/user/wishlist/sync", {
              productIds: localWishlist.map((w) => w._id || w),
            })
          : api.get("/user/wishlist"),
        api.get("/user/recently-viewed"),
      ]);

      setUser(meRes.data);
      setCart(cartRes.data);
      setWishlist(wishRes.data);
      setRecentlyViewed(recentRes.data);
      const defaultAddr = meRes.data.addresses?.find((a) => a.isDefault);
      if (defaultAddr?.pincode) setPincode(defaultAddr.pincode);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setUser(null);
      }
    }
  }, [user?.id]);

  useEffect(() => {
    if (user) {
      syncWithServer();
    } else {
      setRecentlyViewed([]);
    }
  }, [user?.id]);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem("token")) return;
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      /* handled on protected action */
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    setCart([]);
    setWishlist([]);
    setRecentlyViewed([]);
    notify("Signed out successfully");
  }, [notify]);

  const addToCart = useCallback(
    async (p, qty = 1, variant = "") => {
      if (!p.stock) {
        notify("This product is currently out of stock", "error");
        return;
      }

      let nextQty = qty;
      setCart((old) => {
        const idx = old.findIndex((x) => x._id === p._id && (x.variant || "") === variant);
        if (idx >= 0) {
          nextQty = Math.min(old[idx].quantity + qty, p.stock);
          return old.map((x, i) => (i === idx ? { ...x, quantity: nextQty } : x));
        }
        nextQty = Math.min(qty, p.stock);
        return [...old, { ...p, quantity: nextQty, variant }];
      });
      notify(`Added "${p.name}" to cart`, "success");

      if (user && localStorage.getItem("token")) {
        try {
          const { data } = await api.post("/user/cart", {
            productId: p._id,
            quantity: nextQty,
            variant,
          });
          setCart(data);
        } catch (err) {
          notify(err.response?.data?.message || "Could not sync cart", "error");
        }
      }
    },
    [user, notify]
  );

  const changeQuantity = useCallback(
    async (id, q, variant = "") => {
      setCart((old) =>
        q <= 0
          ? old.filter((x) => !(x._id === id && (x.variant || "") === variant))
          : old.map((x) =>
              x._id === id && (x.variant || "") === variant
                ? { ...x, quantity: Math.min(q, x.stock) }
                : x
            )
      );

      if (user && localStorage.getItem("token")) {
        try {
          const { data } = await api.post("/user/cart", {
            productId: id,
            quantity: Math.max(0, q),
            variant,
          });
          setCart(data);
        } catch {
          /* ignore */
        }
      }
    },
    [user]
  );

  const clearCart = useCallback(async () => {
    setCart([]);
    if (user && localStorage.getItem("token")) {
      try {
        await api.delete("/user/cart");
      } catch {
        /* ignore */
      }
    }
  }, [user]);

  const isWishlisted = useCallback(
    (id) => wishlist.some((w) => (w._id || w) === id),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      const id = product._id || product;
      const already = wishlist.some((w) => (w._id || w) === id);

      setWishlist((old) =>
        already ? old.filter((w) => (w._id || w) !== id) : [product, ...old]
      );
      notify(already ? "Removed from Wishlist" : "Saved to Wishlist", "info");

      if (user && localStorage.getItem("token")) {
        try {
          const { data } = await api.post(`/user/wishlist/${id}`);
          setWishlist(data);
        } catch {
          /* ignore */
        }
      }
    },
    [wishlist, user, notify]
  );

  const trackView = useCallback(
    async (product) => {
      if (!product?._id) return;
      setRecentlyViewed((old) =>
        [product, ...old.filter((x) => x._id !== product._id)].slice(0, 10)
      );
      if (user && localStorage.getItem("token")) {
        try {
          const { data } = await api.post(`/user/recently-viewed/${product._id}`);
          setRecentlyViewed(data);
        } catch {
          /* ignore */
        }
      }
    },
    [user]
  );

  const toggleCompare = useCallback(
    (product) => {
      setCompareList((old) => {
        if (old.some((p) => p._id === product._id)) {
          return old.filter((p) => p._id !== product._id);
        }
        if (old.length >= 3) {
          notify("You can compare up to 3 products at a time", "error");
          return old;
        }
        notify(`Added "${product.name}" to Compare`, "info");
        return [...old, product];
      });
    },
    [notify]
  );

  const cartCount = cart.reduce((s, x) => s + x.quantity, 0);
  const subtotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);
  const mrpTotal = cart.reduce((s, x) => s + (x.mrp || x.price) * x.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        cart,
        setCart,
        user,
        setUser,
        refreshUser,
        logout,
        addToCart,
        changeQuantity,
        clearCart,
        cartCount,
        total: subtotal,
        mrpTotal,
        wishlist,
        isWishlisted,
        toggleWishlist,
        recentlyViewed,
        trackView,
        pincode,
        setPincode,
        compareList,
        setCompareList,
        toggleCompare,
        cartDrawerOpen,
        setCartDrawerOpen,
        toasts,
        notify,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}
