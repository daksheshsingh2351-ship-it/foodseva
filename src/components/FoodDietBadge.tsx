import React from "react";
import type { FoodCategory } from "../types/secondserve";

interface FoodDietBadgeProps {
  category: FoodCategory;
  compact?: boolean;
}

export const FoodDietBadge: React.FC<FoodDietBadgeProps> = ({
  category,
  compact = false,
}) => {
  const isVeg = category === "veg";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-semibold whitespace-nowrap ${
        isVeg
          ? "border-emerald-700/30 bg-emerald-50 text-emerald-800"
          : "border-red-700/30 bg-red-50 text-red-800"
      }`}
    >
      <span
        aria-hidden="true"
        className={`w-3.5 h-3.5 rounded-[3px] border-[1.5px] inline-flex items-center justify-center shrink-0 ${
          isVeg ? "border-emerald-700" : "border-red-700"
        }`}
      >
        {isVeg ? (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
        ) : (
          <span className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-red-700" />
        )}
      </span>
      {!compact && <span>{isVeg ? "Veg" : "Non-Veg · Meat/Egg"}</span>}
    </span>
  );
};
