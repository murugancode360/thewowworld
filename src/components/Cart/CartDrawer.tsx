"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { useCart } from "@/context/CartContext";
import { useAuthModal } from "@/context/AuthModalContext";
import { useAgentMode } from "@/context/AgentModeContext";

export default function CartDrawer() {
  const {
    isCartOpen,
    closeCart,
    cartSummary,
    cartCount,
    isLoading,
    updateItemQuantity,
    removeItem,
    clearCart,
    checkoutCart,
  } = useCart();
  const { user } = useAuthModal();
  const { enterAgentMode } = useAgentMode();

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState<any>(null);

  if (!isCartOpen) return null;

  const startCheckout = () => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
    }
    setIsCheckingOut(true);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError("");
    if (!customerName.trim() || !customerEmail.trim()) {
      setCheckoutError("Please provide your name and email.");
      return;
    }
    try {
      const res = await checkoutCart(customerName, customerEmail, customerPhone);
      setBookingSuccess(res);
      setIsCheckingOut(false);
    } catch (err: any) {
      setCheckoutError(err.message || "Checkout failed.");
    }
  };

  const resetAndClose = () => {
    setBookingSuccess(null);
    setIsCheckingOut(false);
    closeCart();
  };

  return (
    <div
      className="fixed inset-0 z-[9995] bg-black/55 backdrop-blur-xs flex justify-end"
      onClick={resetAndClose}
    >
      <div
        className="relative w-full max-w-[440px] h-full bg-white text-zinc-900 border-l border-zinc-200 shadow-2xl flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-100 bg-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center text-[#FF2D75]">
              <Icon icon="lucide:shopping-bag" className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                Travel Cart{cartCount > 0 ? ` (${cartCount})` : ""}
              </h2>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#FF2D75] font-medium">
                The Wow World Bookings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-8 h-8 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 cursor-pointer"
            aria-label="Close cart"
          >
            <Icon icon="lucide:x" className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-zinc-50/40">
          {bookingSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-pink-50 border border-pink-200 text-[#FF2D75] flex items-center justify-center mx-auto">
                <Icon icon="lucide:check-circle-2" className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Booking Confirmed!</h3>
              <div className="bg-white border border-zinc-200 rounded-xl p-4 text-left space-y-2 text-xs shadow-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Reference:</span>
                  <span className="font-mono font-bold text-[#FF2D75]">{bookingSuccess.booking_reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Traveler:</span>
                  <span className="text-zinc-900 font-medium">{bookingSuccess.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Email:</span>
                  <span className="text-zinc-900 font-medium">{bookingSuccess.customer_email}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-100 pt-2 font-bold text-sm">
                  <span className="text-zinc-900">Total Paid:</span>
                  <span className="text-[#FF2D75]">₹{Number(bookingSuccess.total_amount).toLocaleString("en-IN")}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                className="w-full bg-[#FF2D75] hover:bg-[#e62066] text-white font-semibold py-2.5 rounded-xl text-sm cursor-pointer shadow-sm"
              >
                Done
              </button>
            </div>
          ) : isCheckingOut ? (
            <form onSubmit={handleCheckoutSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => setIsCheckingOut(false)}
                className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 font-semibold cursor-pointer"
              >
                <Icon icon="lucide:arrow-left" className="w-3.5 h-3.5" /> Back to Cart
              </button>

              <h3 className="text-sm font-bold text-zinc-900">Traveler Details</h3>

              {checkoutError && (
                <div className="text-xs bg-red-50 text-red-600 p-2.5 rounded-lg border border-red-200">
                  {checkoutError}
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-zinc-600 font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-900 focus:outline-none focus:border-[#FF2D75]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-600 font-medium mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-900 focus:outline-none focus:border-[#FF2D75]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-600 font-medium mb-1">Phone (Optional)</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-900 focus:outline-none focus:border-[#FF2D75]"
                  />
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-3 flex justify-between text-sm font-bold">
                <span className="text-zinc-700">Grand Total</span>
                <span className="text-[#FF2D75]">₹{(cartSummary?.subtotal || 0).toLocaleString("en-IN")}</span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#FF2D75] hover:bg-[#e62066] text-white font-semibold py-3 rounded-xl text-sm cursor-pointer disabled:opacity-50 shadow-sm"
              >
                {isLoading ? "Confirming..." : "Confirm & Book Now"}
              </button>
            </form>
          ) : !cartSummary || cartSummary.items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-white border border-zinc-200 flex items-center justify-center mx-auto text-zinc-400 shadow-xs">
                <Icon icon="lucide:shopping-bag" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Your cart is empty</h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-[240px] mx-auto">
                  Ask The Wow Concierge to recommend and add experiences or tour packages for you.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  enterAgentMode();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FF2D75] hover:bg-[#e62066] text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                <Icon icon="lucide:sparkles" className="w-4 h-4" />
                Open Concierge
              </button>
            </div>
          ) : (
            cartSummary.items.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-white border border-zinc-200 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF2D75]">
                      {item.item_type === "package" ? "Tour Package" : "Attraction"}
                    </span>
                    <h4 className="font-semibold text-sm text-zinc-900 mt-0.5">{item.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-zinc-400 hover:text-red-500 p-1 cursor-pointer"
                    title="Remove item"
                  >
                    <Icon icon="lucide:trash-2" className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-zinc-500 flex items-center gap-2">
                  <Icon icon="lucide:calendar" className="w-3.5 h-3.5 text-[#FF2D75]" />
                  <span>{item.selected_date}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <div className="flex items-center border border-zinc-200 rounded-lg bg-zinc-50">
                    <button
                      type="button"
                      onClick={() => updateItemQuantity(item.id, Math.max(1, item.quantity - 1))}
                      disabled={item.quantity <= 1 || isLoading}
                      className="px-2.5 py-1 text-xs text-zinc-600 hover:text-zinc-900 disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-2.5 py-1 text-xs font-semibold text-zinc-900">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                      disabled={isLoading}
                      className="px-2.5 py-1 text-xs text-zinc-600 hover:text-zinc-900 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] text-zinc-400">
                      ₹{item.unit_price.toLocaleString("en-IN")} × {item.quantity}
                    </div>
                    <div className="text-sm font-bold text-zinc-900">
                      ₹{item.total_price.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {!bookingSuccess && !isCheckingOut && cartSummary && cartSummary.items.length > 0 && (
          <div className="p-6 border-t border-zinc-100 bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500 font-medium">
                Subtotal ({cartSummary.total_travelers} travelers)
              </span>
              <span className="text-lg font-bold text-zinc-900">
                ₹{cartSummary.subtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Taxes & fees included</span>
              <button
                type="button"
                onClick={clearCart}
                className="hover:text-red-500 underline cursor-pointer"
              >
                Clear Cart
              </button>
            </div>
            <button
              type="button"
              onClick={startCheckout}
              className="w-full bg-[#FF2D75] hover:bg-[#e62066] text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <span>Proceed to Checkout</span>
              <Icon icon="lucide:arrow-right" className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
