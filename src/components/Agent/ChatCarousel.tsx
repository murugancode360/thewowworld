"use client";

import React, { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import { useCart } from "@/context/CartContext";

export interface CarouselCardItem {
  id: string;
  item_type: "package" | "attraction";
  title: string;
  subtitle?: string;
  meta?: string;
  rating?: number | string;
  price?: number;
  image?: string;
  highlights?: string[];
  description?: string;
}

interface ChatCarouselProps {
  cards: CarouselCardItem[];
  onAskDetails?: (title: string) => void;
}

export default function ChatCarousel({ cards, onAskDetails }: ChatCarouselProps) {
  const { addItem } = useCart();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (cards.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % cards.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [cards.length, isPaused]);

  if (!cards || cards.length === 0) return null;

  const handleAdd = async (card: CarouselCardItem) => {
    setAddingId(card.id);
    const ok = await addItem({
      reference_id: card.id,
      item_type: card.item_type,
      title: card.title,
      unit_price: card.price,
      quantity: 1,
    });
    setAddingId(null);
    if (ok) {
      setAddedIds((prev) => ({ ...prev, [card.id]: true }));
    }
  };

  return (
    <div
      className="mt-3 w-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="flex items-center justify-between mb-2 px-0.5">
        <span className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA] font-medium">
          Curated Selection · {activeIndex + 1} / {cards.length}
        </span>
        {cards.length > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + cards.length) % cards.length)}
              className="w-7 h-7 rounded-full bg-[#18181B] hover:bg-[#27272A] border border-[#27272A] text-[#D4D4D8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Previous"
            >
              <Icon icon="lucide:chevron-left" className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % cards.length)}
              className="w-7 h-7 rounded-full bg-[#18181B] hover:bg-[#27272A] border border-[#27272A] text-[#D4D4D8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Next"
            >
              <Icon icon="lucide:chevron-right" className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111114]">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {cards.map((card) => {
            const isAdding = addingId === card.id;
            const isAdded = addedIds[card.id];

            return (
              <div key={card.id} className="w-full shrink-0 flex flex-col">
                {card.image && (
                  <div className="relative w-full h-44 bg-[#18181B] overflow-hidden">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-black/25 to-transparent" />
                    {card.rating && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs text-xs text-white font-medium flex items-center gap-1 border border-white/10">
                        <Icon icon="lucide:star" className="w-3 h-3 text-[#FF85B3]" />
                        {card.rating}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4 md:p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#A1A1AA] font-medium block">
                      {card.subtitle || (card.item_type === "package" ? "Tour Package" : "Experience")}
                    </span>
                    <h4 className="text-base md:text-lg font-semibold text-white tracking-tight">
                      {card.title}
                    </h4>
                    {card.meta && <p className="text-xs text-[#A1A1AA]">{card.meta}</p>}
                  </div>

                  <div className="pt-3 border-t border-[#27272A] flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-[10px] uppercase tracking-widest text-[#71717A]">
                        From
                      </span>
                      <span className="text-lg font-bold text-white">
                        ₹{(card.price || 0).toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {onAskDetails && (
                        <button
                          type="button"
                          onClick={() => onAskDetails(`Tell me more about ${card.title}`)}
                          className="px-3 py-2 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-[#D4D4D8] hover:text-white border border-[#27272A] text-xs font-medium transition-colors cursor-pointer"
                        >
                          Details
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAdd(card)}
                        disabled={isAdding}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isAdded
                            ? "bg-[#27272A] text-[#FBCFE8] border border-[#3F3F46]"
                            : "bg-white hover:bg-[#FBCFE8] text-black"
                        }`}
                      >
                        <Icon icon={isAdded ? "lucide:check" : "lucide:plus"} className="w-3.5 h-3.5" />
                        <span>{isAdding ? "Adding..." : isAdded ? "Added" : "Add to Cart"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {cards.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {cards.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? "w-5 bg-[#FF2D75]" : "w-1.5 bg-[#27272A] hover:bg-[#52525B]"
              }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
