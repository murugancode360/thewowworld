"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { useCart } from "@/context/CartContext";
import { CarouselCardItem } from "./ChatCarousel";

export default function ChatDetailCard({ item }: { item: CarouselCardItem }) {
  const { addItem } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  if (!item) return null;

  const handleAdd = async () => {
    setIsAdding(true);
    const ok = await addItem({
      reference_id: item.id,
      item_type: item.item_type,
      title: item.title,
      unit_price: item.price,
      quantity: 1,
    });
    setIsAdding(false);
    if (ok) setIsAdded(true);
  };

  return (
    <div className="mt-3 rounded-2xl border border-[#27272A] bg-[#111114] overflow-hidden">
      {item.image && (
        <div className="relative w-full h-48 bg-[#18181B]">
          <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-black/25 to-transparent" />
          {item.rating && (
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-xs text-white font-medium flex items-center gap-1 border border-white/10">
              <Icon icon="lucide:star" className="w-3 h-3 text-[#FF85B3]" />
              {item.rating}
            </div>
          )}
        </div>
      )}

      <div className="p-4 md:p-5 space-y-3">
        <div>
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#FF85B3] font-medium">
            {item.subtitle || (item.item_type === "package" ? "Tour Package" : "Destination")}
          </span>
          <h4 className="text-lg font-semibold text-white mt-0.5">{item.title}</h4>
          {item.meta && <p className="text-xs text-[#A1A1AA] mt-0.5">{item.meta}</p>}
        </div>

        {item.description && (
          <p className="text-xs text-[#D4D4D8] leading-relaxed">{item.description}</p>
        )}

        {item.highlights && item.highlights.length > 0 && (
          <ul className="space-y-1 pt-1">
            {item.highlights.map((h, i) => (
              <li key={i} className="text-xs text-[#A1A1AA] flex items-start gap-2">
                <Icon icon="lucide:check" className="w-3.5 h-3.5 text-[#FF85B3] shrink-0 mt-0.5" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-3 border-t border-[#27272A] flex items-center justify-between">
          <div>
            <span className="block text-[10px] uppercase tracking-widest text-[#71717A]">Price</span>
            <span className="text-lg font-bold text-white">
              ₹{(item.price || 0).toLocaleString("en-IN")}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isAdding}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              isAdded
                ? "bg-[#27272A] text-[#FBCFE8] border border-[#3F3F46]"
                : "bg-[#FF2D75] hover:bg-[#FC0780] text-white"
            }`}
          >
            <Icon icon={isAdded ? "lucide:check" : "lucide:plus"} className="w-3.5 h-3.5" />
            <span>{isAdding ? "Adding..." : isAdded ? "Added to Cart" : "Add to Cart"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
