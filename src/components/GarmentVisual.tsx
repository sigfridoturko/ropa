import { useState } from "react";
import type { GarmentCategory } from "../types";
import { CATEGORY_LABELS } from "../types";

interface GarmentVisualProps {
  src: string | null;
  alt: string;
  category: GarmentCategory;
  color?: string;
  className?: string;
}

export function GarmentVisual({ src, alt, category, color, className = "" }: GarmentVisualProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 p-4 text-slate-400 dark:bg-slate-800/60 dark:text-slate-500 ${className}`}
    >
      <CategoryGlyph category={category} />
      <span className="text-center text-xs font-medium text-slate-500 dark:text-slate-400">
        {CATEGORY_LABELS[category]}
      </span>
      {color ? (
        <span className="text-[11px] text-slate-400 dark:text-slate-500">{color}</span>
      ) : null}
    </div>
  );
}

function CategoryGlyph({ category }: { category: GarmentCategory }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-9 w-9",
    "aria-hidden": true,
  };

  switch (category) {
    case "top":
      return (
        <svg {...common}>
          <path d="M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3a4 4 0 0 1-8 0Z" />
        </svg>
      );
    case "bottom":
      return (
        <svg {...common}>
          <path d="M6 4h12l1 16h-4l-3-9-3 9H5L6 4Z" />
        </svg>
      );
    case "dress":
      return (
        <svg {...common}>
          <path d="M9 4h6l-1 5 4 11H6l4-11-1-5Z" />
        </svg>
      );
    case "outerwear":
      return (
        <svg {...common}>
          <path d="M9 4 4 7l-1 8 3 1v4h12v-4l3-1-1-8-5-3-3 3-3-3Z" />
          <path d="M12 7v13" />
        </svg>
      );
    case "shoes":
      return (
        <svg {...common}>
          <path d="M4 16c0-2 1-5 2-7l4 2c2 1 4 2 7 2 2 0 3 1 3 3v2H4v-2Z" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
  }
}
