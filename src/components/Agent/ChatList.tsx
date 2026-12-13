"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { useCart } from "@/context/CartContext";
import { CarouselCardItem } from "./ChatCarousel";

interface ChatListProps {
  items: CarouselCardItem[];
  onAskDetails?: (title: string) => void;
}

export default function ChatList({ items, onAskDetails }: ChatListProps) {
  const { addItem } = useCart();
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  if (!items || items.length === 0) return null;

  const handleAdd = async (item: CarouselCardItem) => {
    setAddingId(item.id);
    const ok = await addItem({
      reference_id: item.id,
      item_type: item.item_type,
      title: item.title,
      unit_price: item.price,
      quantity: 1,
    });
    setAddingId(null);
    if (ok) {
      setAddedIds((prev) => ({ ...prev, [item.id]: true }));
    }
  };

  return (
    <div className="mt-3 divide-y divide-[#27272A] rounded-2xl border border-[#27272A] bg-[#111114] overflow-hidden">
      {items.map((item) => {
        const isAdding = addingId === item.id;
        const isAdded = addedIds[item.id];

        return (
          <div
            key={item.id}
            className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-[#18181B]/70 transition-colors"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {item.image && (
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover shrink-0 border border-[#27272A]"
                />
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-[#A1A1AA]">
                  <span className="truncate">{item.subtitle || "Experience"}</span>
                  {item.rating && (
                    <span className="text-[#E4E4E7] flex items-center gap-0.5 shrink-0">
                      · <Icon icon="lucide:star" className="w-3 h-3 text-[#FF85B3]" /> {item.rating}
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-semibold text-white truncate mt-0.5">{item.title}</h4>
                <div className="flex items-center gap-2 text-xs text-[#A1A1AA] mt-0.5">
                  <span className="text-white font-semibold">
                    ₹{(item.price || 0).toLocaleString("en-IN")}
                  </span>
                  {item.meta && <span className="truncate text-[#71717A]">· {item.meta}</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0 pl-17 sm:pl-0">
              {onAskDetails && (
                <button
                  type="button"
                  onClick={() => onAskDetails(`Tell me more about ${item.title}`)}
                  className="px-3 py-1.5 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#D4D4D8] border border-[#27272A] text-xs cursor-pointer"
                >
                  Details
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAdd(item)}
                disabled={isAdding}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  isAdded
                    ? "bg-[#27272A] text-[#FBCFE8]"
                    : "bg-white hover:bg-[#FBCFE8] text-black"
                }`}
              >
                {isAdding ? "..." : isAdded ? "Added" : "+ Add"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
