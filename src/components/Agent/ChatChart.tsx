"use client";

import React from "react";

export interface ChartData {
  title: string;
  unit?: string;
  items: {
    label: string;
    full_label?: string;
    value: number;
  }[];
}

export default function ChatChart({ chart }: { chart: ChartData }) {
  if (!chart || !chart.items || chart.items.length === 0) return null;

  const maxVal = Math.max(...chart.items.map((i) => i.value), 1);

  return (
    <div className="mt-3 p-4 rounded-2xl bg-[#111114] border border-[#27272A] space-y-3">
      <div className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA] font-medium">
        {chart.title}
      </div>

      <div className="space-y-2.5">
        {chart.items.map((item, idx) => {
          const pct = Math.max(8, Math.round((item.value / maxVal) * 100));
          const isTop = idx === 0;
          const formattedVal =
            chart.unit === "₹"
              ? `₹${item.value.toLocaleString("en-IN")}`
              : `${item.value}${chart.unit ? ` ${chart.unit}` : ""}`;

          return (
            <div key={idx} className="space-y-1" title={item.full_label || item.label}>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#D4D4D8] font-medium truncate max-w-[65%]">
                  {item.full_label || item.label}
                </span>
                <span className={`font-semibold tabular-nums ${isTop ? "text-[#FBCFE8]" : "text-[#E4E4E7]"}`}>
                  {formattedVal}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#1E1E22] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isTop
                      ? "bg-gradient-to-r from-[#FF2D75] to-[#FBCFE8]"
                      : "bg-[#52525B]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
