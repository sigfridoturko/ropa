import { Shirt, MapPin, Droplets, Layers, SlidersHorizontal, Plus } from "lucide-react";

export type AppSection = "inventory" | "places" | "laundry" | "outfits" | "settings";

interface HeaderProps {
  section: AppSection;
  onSectionChange: (s: AppSection) => void;
  onAddGarment: () => void;
  laundryCount: number;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string; mobileLabel: string; icon: typeof Shirt }> = [
  { id: "inventory", label: "Armario", mobileLabel: "Armario", icon: Shirt },
  { id: "places", label: "Lugares", mobileLabel: "Lugares", icon: MapPin },
  { id: "laundry", label: "Lavandería", mobileLabel: "Lavar", icon: Droplets },
  { id: "outfits", label: "Conjuntos", mobileLabel: "Looks", icon: Layers },
  { id: "settings", label: "Ajustes", mobileLabel: "Ajustes", icon: SlidersHorizontal },
];

export function Header({ section, onSectionChange, onAddGarment, laundryCount }: HeaderProps) {
  return (
    <>
      {/* Desktop & Mobile Top Bar: Strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B0D11]/90">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onSectionChange("inventory")}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:text-slate-100"
          >
            Ropa
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = item.id === section;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSectionChange(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    active
                      ? "text-slate-950 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === "laundry" && laundryCount > 0 ? (
                    <span className="ml-1.5 font-mono-nums text-xs text-amber-600 dark:text-amber-400">
                      ({laundryCount})
                    </span>
                  ) : null}
                  {active ? (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onAddGarment}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 active:scale-[0.99] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Nueva prenda</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (<= 15% mobile viewport height) */}
      <nav
        aria-label="Secciones móviles"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-[#13161C]/95"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ id, mobileLabel, icon: Icon }) => {
            const active = id === section;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSectionChange(id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{mobileLabel}</span>
                {id === "laundry" && laundryCount > 0 ? (
                  <span className="absolute top-1.5 right-3 font-mono-nums text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                    {laundryCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
