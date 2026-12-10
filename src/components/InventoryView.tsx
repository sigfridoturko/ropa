import { useEffect, useMemo, useRef, useState } from "react";
import { CheckSquare, Plus, Search, Shirt, Sparkles, X } from "lucide-react";
import { normalizeText } from "../hooks/useWardrobe";
import type { Garment, GarmentCategory, GarmentState, Place, UserProfile } from "../types";
import { CATEGORY_LABELS } from "../types";
import { GarmentCard } from "./GarmentCard";

interface InventoryViewProps {
  garments: Garment[];
  places: Place[];
  users: UserProfile[];
  activeUserId: string;
  searchIndex: Map<string, string>;
  loading: boolean;
  error: string | null;
  onAddGarment: () => void;
  onOpenGarment: (g: Garment) => void;
  onMarkWorn: (g: Garment) => void;
  onToggleFavorite: (g: Garment) => void;
  onBatchUpdate: (
    ids: string[],
    patch: { state?: GarmentState; place_id?: string | null; owner_id?: string | null },
    feedback: string,
  ) => Promise<void>;
}

type StateFilter = "clean" | "laundry" | "favorites" | "all";
type GroupMode = "place" | "category" | "grid";

export function InventoryView({
  garments,
  places,
  users,
  activeUserId,
  searchIndex,
  loading,
  error,
  onAddGarment,
  onOpenGarment,
  onMarkWorn,
  onToggleFavorite,
  onBatchUpdate,
}: InventoryViewProps) {
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<StateFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<GarmentCategory | "all">("all");
  const [groupMode, setGroupMode] = useState<GroupMode>("place");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchPlaceId, setBatchPlaceId] = useState("");
  const [batchBusy, setBatchBusy] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scope garments to active user (or all)
  const scopedGarments = useMemo(() => {
    if (activeUserId === "all") return garments;
    return garments.filter((g) => g.owner_id === activeUserId || g.owner_id === null);
  }, [garments, activeUserId]);

  const metrics = useMemo(() => {
    let clean = 0;
    let laundry = 0;
    let favorites = 0;
    for (const g of scopedGarments) {
      if (g.state === "clean") clean++;
      if (["dirty", "probablyDirty", "washing", "dryCleaner"].includes(g.state)) laundry++;
      if (g.favorite) favorites++;
    }
    return {
      total: scopedGarments.length,
      clean,
      laundry,
      favorites,
    };
  }, [scopedGarments]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return scopedGarments.filter((g) => {
      if (stateFilter === "clean" && g.state !== "clean") return false;
      if (
        stateFilter === "laundry" &&
        !["dirty", "probablyDirty", "washing", "dryCleaner"].includes(g.state)
      ) {
        return false;
      }
      if (stateFilter === "favorites" && !g.favorite) return false;
      if (categoryFilter !== "all" && g.category !== categoryFilter) return false;
      if (!q) return true;
      return (searchIndex.get(g.id) ?? "").includes(q);
    });
  }, [scopedGarments, stateFilter, categoryFilter, query, searchIndex]);

  const groups = useMemo(() => {
    if (groupMode === "grid") {
      return [{ key: "all", title: "Todas las prendas", subtitle: "", items: filtered }];
    }

    if (groupMode === "category") {
      const byCat = new Map<GarmentCategory, Garment[]>();
      for (const g of filtered) {
        const list = byCat.get(g.category) ?? [];
        list.push(g);
        byCat.set(g.category, list);
      }
      return (Object.keys(CATEGORY_LABELS) as GarmentCategory[])
        .filter((c) => byCat.has(c))
        .map((c) => ({
          key: c,
          title: CATEGORY_LABELS[c],
          subtitle: "",
          items: byCat.get(c)!,
        }));
    }

    // Group by place
    const byPlace = new Map<string, Garment[]>();
    const noPlace: Garment[] = [];
    for (const g of filtered) {
      if (!g.place_id) {
        noPlace.push(g);
        continue;
      }
      const list = byPlace.get(g.place_id) ?? [];
      list.push(g);
      byPlace.set(g.place_id, list);
    }
    const result: Array<{ key: string; title: string; subtitle: string; items: Garment[] }> = [];
    for (const place of places) {
      const items = byPlace.get(place.id);
      if (items?.length) {
        result.push({
          key: place.id,
          title: place.name,
          subtitle: place.path !== place.name ? place.path : "",
          items,
        });
      }
    }
    if (noPlace.length) {
      result.push({
        key: "__none__",
        title: "Sin lugar asignado",
        subtitle: "Prendas pendientes de ubicar",
        items: noPlace,
      });
    }
    return result;
  }, [filtered, groupMode, places]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelectedIds(new Set());
  }

  async function applyBatchMove() {
    if (selectedIds.size === 0) return;
    setBatchBusy(true);
    try {
      await onBatchUpdate(
        Array.from(selectedIds),
        { place_id: batchPlaceId || null },
        `${selectedIds.size} prendas movidas`,
      );
      exitSelection();
    } finally {
      setBatchBusy(false);
    }
  }

  async function applyBatchState(state: GarmentState, label: string) {
    if (selectedIds.size === 0) return;
    setBatchBusy(true);
    try {
      await onBatchUpdate(
        Array.from(selectedIds),
        { state },
        `${selectedIds.size} prendas marcadas como ${label}`,
      );
      exitSelection();
    } finally {
      setBatchBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI summary strip */}
      <section aria-label="Resumen del armario" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryStat label="Prendas totales" value={metrics.total} />
        <SummaryStat label="Listas y limpias" value={metrics.clean} tone="emerald" />
        <SummaryStat label="Por lavar / revisar" value={metrics.laundry} tone="amber" />
        <SummaryStat label="Favoritas" value={metrics.favorites} />
      </section>

      {/* Filter & Search controls */}
      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#13161C]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar prenda, color, nota o lugar (atajo: /)"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* State segmented filter */}
            <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
              {(
                [
                  ["all", "Todas"],
                  ["clean", "Limpias"],
                  ["laundry", "Lavandería"],
                  ["favorites", "Favoritas"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStateFilter(id)}
                  aria-pressed={stateFilter === id}
                  className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    stateFilter === id
                      ? "bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrar por categoría"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as GarmentCategory | "all")}
              className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">Todas las categorías</option>
              {(Object.keys(CATEGORY_LABELS) as GarmentCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <select
              aria-label="Agrupar por"
              value={groupMode}
              onChange={(e) => setGroupMode(e.target.value as GroupMode)}
              className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="place">Agrupar: Lugar</option>
              <option value="category">Agrupar: Categoría</option>
              <option value="grid">Sin agrupar</option>
            </select>

            <button
              type="button"
              onClick={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
              aria-pressed={selectionMode}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectionMode
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{selectionMode ? "Cancelar selección" : "Seleccionar"}</span>
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      ) : null}

      {/* Loading skeleton */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13161C]"
            >
              <div className="aspect-[3/4] animate-pulse bg-slate-100 dark:bg-slate-800" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Empty state */}
      {!loading && filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#13161C]">
          <Shirt className="mb-3 h-10 w-10 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {query || stateFilter !== "all" || categoryFilter !== "all"
              ? "No hay prendas con esos filtros"
              : "Este armario todavía está vacío"}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {query || stateFilter !== "all" || categoryFilter !== "all"
              ? "Probá limpiar los filtros o buscar por otro nombre, color o ubicación."
              : "Agregá prendas con foto o usando el asistente de texto para saber siempre dónde está cada cosa."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {query || stateFilter !== "all" || categoryFilter !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStateFilter("all");
                  setCategoryFilter("all");
                }}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Limpiar filtros
              </button>
            ) : null}
            <button
              type="button"
              onClick={onAddGarment}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Agregar prenda</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Grouped garment sections */}
      {!loading && filtered.length > 0 ? (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.key} className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    {group.title}
                  </h2>
                  {group.subtitle ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{group.subtitle}</p>
                  ) : null}
                </div>
                <span className="font-mono-nums text-xs text-slate-500 dark:text-slate-400">
                  {group.items.length} {group.items.length === 1 ? "prenda" : "prendas"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {group.items.map((garment) => (
                  <GarmentCard
                    key={garment.id}
                    garment={garment}
                    users={users}
                    selectionMode={selectionMode}
                    selected={selectedIds.has(garment.id)}
                    onToggleSelect={toggleSelect}
                    onOpen={onOpenGarment}
                    onMarkWorn={onMarkWorn}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {/* Sticky batch action bar */}
      {selectionMode && selectedIds.size > 0 ? (
        <div className="fixed inset-x-0 bottom-16 z-40 mx-auto max-w-4xl px-4 md:bottom-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span className="font-mono-nums">{selectedIds.size}</span>
              <span>seleccionadas</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Mover seleccionadas a lugar"
                value={batchPlaceId}
                onChange={(e) => setBatchPlaceId(e.target.value)}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Sin lugar</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.path}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void applyBatchMove()}
                className="min-h-[38px] rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Mover lugar
              </button>
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void applyBatchState("clean", "limpias")}
                className="min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Marcar limpias
              </button>
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void applyBatchState("dirty", "sucias")}
                className="min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                A lavar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SummaryStat({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "emerald" | "amber";
}) {
  const valueClass =
    tone === "emerald"
      ? "text-emerald-700 dark:text-emerald-400"
      : tone === "amber"
        ? "text-amber-700 dark:text-amber-400"
        : "text-slate-950 dark:text-white";

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#13161C]">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 font-mono-nums text-2xl font-semibold tracking-tight ${valueClass}`}>
        {value}
      </p>
    </div>
  );
}
