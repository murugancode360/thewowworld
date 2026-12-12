"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuthModal } from "@/context/AuthModalContext";

export interface CartItemType {
  id: string;
  session_id: string;
  item_type: "package" | "attraction";
  reference_id: string;
  title: string;
  unit_price: number;
  quantity: number;
  selected_date: string;
  time_slot?: string | null;
  image_url?: string | null;
  total_price: number;
  created_at?: string | null;
}

export interface CartSummary {
  session_id: string;
  items_count: number;
  total_travelers: number;
  subtotal: number;
  taxes_included: boolean;
  items: CartItemType[];
}

interface CartContextType {
  sessionId: string;
  cartCount: number;
  cartSummary: CartSummary | null;
  isLoading: boolean;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  refreshCart: () => Promise<void>;
  addItem: (item: {
    reference_id: string;
    item_type: "package" | "attraction";
    title?: string;
    unit_price?: number;
    quantity?: number;
    selected_date?: string;
  }) => Promise<boolean>;
  updateItemQuantity: (cartItemId: string, newQuantity: number) => Promise<boolean>;
  removeItem: (cartItemId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  checkoutCart: (customerName: string, customerEmail: string, customerPhone?: string) => Promise<any>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/wow";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, openAuthModal } = useAuthModal();
  const [sessionId, setSessionId] = useState<string>("default_traveler");
  const [cartSummary, setCartSummary] = useState<CartSummary | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [pendingAddItem, setPendingAddItem] = useState<{
    reference_id: string;
    item_type: "package" | "attraction";
    title?: string;
    unit_price?: number;
    quantity?: number;
    selected_date?: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      let savedSession = localStorage.getItem("wow_traveler_session");
      if (!savedSession) {
        savedSession = `traveler_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
        localStorage.setItem("wow_traveler_session", savedSession);
      }
      setSessionId(savedSession);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!sessionId || sessionId === "default_traveler") return;
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/cart/?session_id=${encodeURIComponent(sessionId)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data: CartSummary = await res.json();
        setCartSummary(data);
        setCartCount(data.items_count || 0);
      }
    } catch (err) {
      console.warn("Unable to fetch cart:", err);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId && sessionId !== "default_traveler") {
      refreshCart();
    }
  }, [sessionId, refreshCart]);

  const openCart = () => {
    setIsCartOpen(true);
    refreshCart();
  };

  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => {
    setIsCartOpen((prev) => {
      if (!prev) refreshCart();
      return !prev;
    });
  };

  const executeAddItem = useCallback(async (item: {
    reference_id: string;
    item_type: "package" | "attraction";
    title?: string;
    unit_price?: number;
    quantity?: number;
    selected_date?: string;
  }): Promise<boolean> => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/cart/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          reference_id: item.reference_id,
          item_type: item.item_type,
          title: item.title,
          unit_price: item.unit_price,
          quantity: item.quantity ?? 1,
          selected_date: item.selected_date ?? "2026-12-25",
        }),
      });
      if (res.ok) {
        await refreshCart();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, refreshCart]);

  const addItem = async (item: {
    reference_id: string;
    item_type: "package" | "attraction";
    title?: string;
    unit_price?: number;
    quantity?: number;
    selected_date?: string;
  }): Promise<boolean> => {
    if (!user) {
      setPendingAddItem(item);
      openAuthModal("signin");
      return false;
    }
    return executeAddItem(item);
  };

  // Automatically complete pending Add-to-Cart after user logs in
  useEffect(() => {
    if (user && pendingAddItem) {
      const queued = pendingAddItem;
      setPendingAddItem(null);
      executeAddItem(queued);
    }
  }, [user, pendingAddItem, executeAddItem]);

  const updateItemQuantity = async (cartItemId: string, newQuantity: number): Promise<boolean> => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/cart/update`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cart_item_id: cartItemId, quantity: newQuantity }),
      });
      if (res.ok) {
        await refreshCart();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const removeItem = async (cartItemId: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/cart/item/${encodeURIComponent(cartItemId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await refreshCart();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const clearCart = async (): Promise<boolean> => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/cart/clear?session_id=${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await refreshCart();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const checkoutCart = async (
    customerName: string,
    customerEmail: string,
    customerPhone?: string
  ): Promise<any> => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/cart/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Checkout failed");
      }
      await refreshCart();
      return data;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        sessionId,
        cartCount,
        cartSummary,
        isLoading,
        isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        refreshCart,
        addItem,
        updateItemQuantity,
        removeItem,
        clearCart,
        checkoutCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
