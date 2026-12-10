import { Check, CheckCircle2, Clock, Droplets, Heart, RotateCcw, Send } from "lucide-react";
import type { Garment, GarmentState, UserProfile } from "../types";
import { CATEGORY_LABELS, STATE_LABELS } from "../types";
import { GarmentVisual } from "./GarmentVisual";

interface GarmentCardProps {
  garment: Garment;
  users: UserProfile[];
  selectionMode: boolean;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onOpen: (garment: Garment) => void;
  onMarkWorn: (garment: Garment) => void;
  onToggleFavorite: (garment: Garment) => void;
}

export function GarmentCard({
  garment,
  users,
  selectionMode,
  selected,
  onToggleSelect,
  onOpen,
  onMarkWorn,
  onToggleFavorite,
}: GarmentCardProps) {
  const owner = garment.owner_id ? users.find((u) => u.id === garment.owner_id) : null;
  const stateInfo = getStateMeta(garment.state);

  return (
    <article
      className={`garment-card-visibility group relative flex flex-col overflow-hidden rounded-xl border bg-white transition-all duration-150 dark:bg-[#13161C] ${
        selected
          ? "border-blue-600 ring-2 ring-blue-600/20 dark:border-blue-400"
          : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
      }`}
    >
      {/* Portrait photo area */}
      <button
        type="button"
        onClick={() => (selectionMode ? onToggleSelect(garment.id) : onOpen(garment))}
        className="relative aspect-[3/4] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-2 focus-visible:outline-blue-600 dark:bg-slate-900"
      >
        <GarmentVisual
          src={garment.image_path}
          alt={garment.name}
          category={garment.category}
          color={garment.color}
          className="transition-transform duration-200 group-hover:scale-[1.02]"
        />

        {/* Selection checkbox overlay in batch mode */}
        {selectionMode ? (
          <span
            className={`absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded-md border text-white transition-colors ${
              selected
                ? "border-blue-600 bg-blue-600"
                : "border-white/90 bg-slate-900/45"
            }`}
            aria-hidden="true"
          >
            {selected ? <Check className="h-4 w-4" /> : null}
          </span>
        ) : null}
      </button>

      {/* Favorite button (top-right, accessible hitbox) */}
      {!selectionMode ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(garment);
          }}
          aria-label={garment.favorite ? "Quitar de favoritos" : "Marcar como favorita"}
          className={`absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg bg-white/85 backdrop-blur-sm transition-colors hover:bg-white dark:bg-slate-900/80 dark:hover:bg-slate-900 ${
            garment.favorite
              ? "text-rose-600 dark:text-rose-400"
              : "text-slate-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 dark:text-slate-400"
          }`}
        >
          <Heart className="h-4 w-4" fill={garment.favorite ? "currentColor" : "none"} />
        </button>
      ) : null}

      {/* Card body: Clean unboxed metadata, zero pill clutter */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
        <div>
          <button
            type="button"
            onClick={() => (selectionMode ? onToggleSelect(garment.id) : onOpen(garment))}
            className="w-full text-left focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <h3 className="truncate text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {garment.name}
            </h3>
          </button>

          {/* Unboxed metadata line with typographic separators */}
          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              {owner ? (
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-xs"
                  style={{ backgroundColor: owner.color }}
                  aria-hidden="true"
                />
              ) : null}
              <span className="truncate">{garment.owner_name ?? "Compartida"}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{CATEGORY_LABELS[garment.category]}</span>
          </p>

          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {garment.place_path || "Sin lugar"}
          </p>
        </div>

        {/* Bottom status + 1-click wear action */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800/80">
          <span className={`inline-flex items-center gap-1 text-xs font-medium ${stateInfo.textClass}`}>
            <stateInfo.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{STATE_LABELS[garment.state]}</span>
          </span>

          {!selectionMode ? (
            <button
              type="button"
              onClick={() => onMarkWorn(garment)}
              title="Registrar un uso"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 active:scale-[0.98] whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>La usé</span>
              <span className="font-mono-nums text-slate-400 dark:text-slate-500">
                {garment.wears_since_wash}
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function getStateMeta(state: GarmentState) {
  switch (state) {
    case "clean":
      return {
        icon: CheckCircle2,
        textClass: "text-emerald-700 dark:text-emerald-400",
      };
    case "probablyDirty":
      return {
        icon: Clock,
        textClass: "text-amber-700 dark:text-amber-400",
      };
    case "dirty":
      return {
        icon: Droplets,
        textClass: "text-rose-700 dark:text-rose-400",
      };
    case "washing":
      return {
        icon: RotateCcw,
        textClass: "text-blue-700 dark:text-blue-400",
      };
    case "dryCleaner":
      return {
        icon: Droplets,
        textClass: "text-violet-700 dark:text-violet-400",
      };
    case "lent":
      return {
        icon: Send,
        textClass: "text-slate-600 dark:text-slate-300",
      };
  }
}
