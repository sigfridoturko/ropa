import { useMemo, useState, type FormEvent } from "react";
import { ArrowRightLeft, FolderInput, Luggage, MapPin, Plus, Trash2 } from "lucide-react";
import type { Garment, Place, PlaceKind } from "../types";
import { GarmentVisual } from "./GarmentVisual";

interface PlacesViewProps {
  places: Place[];
  garments: Garment[];
  activeUserId: string;
  onCreatePlace: (input: { name: string; kind: PlaceKind; parent_id: string | null }) => Promise<Place>;
  onUpdatePlace: (
    id: string,
    patch: { name?: string; kind?: PlaceKind; parent_id?: string | null },
  ) => Promise<void>;
  onMovePlaceContents: (sourceId: string, destinationId: string | null) => Promise<void>;
  onDeletePlace: (id: string) => Promise<void>;
  onOpenGarment: (g: Garment) => void;
}

export function PlacesView({
  places,
  garments,
  activeUserId,
  onCreatePlace,
  onUpdatePlace,
  onMovePlaceContents,
  onDeletePlace,
  onOpenGarment,
}: PlacesViewProps) {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(places[0]?.id ?? null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState<PlaceKind>("fixed");
  const [newParentId, setNewParentId] = useState("");
  const [moveParentId, setMoveParentId] = useState("");
  const [moveDestId, setMoveDestId] = useState("");
  const [renameVal, setRenameVal] = useState("");
  const [busy, setBusy] = useState(false);

  const scopedGarments = useMemo(() => {
    if (activeUserId === "all") return garments;
    return garments.filter((g) => g.owner_id === activeUserId || g.owner_id === null);
  }, [garments, activeUserId]);

  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  // Direct + recursive garment counts
  const counts = useMemo(() => {
    const direct = new Map<string, number>();
    for (const g of scopedGarments) {
      if (g.place_id) direct.set(g.place_id, (direct.get(g.place_id) ?? 0) + 1);
    }

    const childrenMap = new Map<string, string[]>();
    for (const p of places) {
      if (p.parent_id) {
        const list = childrenMap.get(p.parent_id) ?? [];
        list.push(p.id);
        childrenMap.set(p.parent_id, list);
      }
    }

    function countRecursive(id: string, visited = new Set<string>()): number {
      if (visited.has(id)) return 0;
      visited.add(id);
      let total = direct.get(id) ?? 0;
      for (const childId of childrenMap.get(id) ?? []) {
        total += countRecursive(childId, visited);
      }
      return total;
    }

    const recursive = new Map<string, number>();
    for (const p of places) {
      recursive.set(p.id, countRecursive(p.id));
    }
    return { direct, recursive };
  }, [places, scopedGarments]);

  const selectedPlace = selectedPlaceId ? placeById.get(selectedPlaceId) ?? null : null;
  const selectedGarments = useMemo(() => {
    if (!selectedPlace) return [];
    return scopedGarments.filter((g) => g.place_id === selectedPlace.id);
  }, [scopedGarments, selectedPlace]);

  const selectedChildren = useMemo(() => {
    if (!selectedPlace) return [];
    return places.filter((p) => p.parent_id === selectedPlace.id);
  }, [places, selectedPlace]);

  function selectPlace(p: Place) {
    setSelectedPlaceId(p.id);
    setMoveParentId(p.parent_id ?? "");
    setMoveDestId("");
    setRenameVal(p.name);
  }

  async function handleAddPlace(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const created = await onCreatePlace({
        name: newName.trim(),
        kind: newKind,
        parent_id: newParentId || null,
      });
      setNewName("");
      setNewParentId("");
      setAdding(false);
      selectPlace(created);
    } finally {
      setBusy(false);
    }
  }

  // Build ordered tree list for display
  const treeRows = useMemo(() => {
    const byParent = new Map<string | null, Place[]>();
    for (const p of places) {
      const key = p.parent_id ?? null;
      const list = byParent.get(key) ?? [];
      list.push(p);
      byParent.set(key, list);
    }
    const rows: Array<{ place: Place; depth: number }> = [];
    function walk(parentId: string | null, depth: number) {
      for (const item of byParent.get(parentId) ?? []) {
        rows.push({ place: item, depth });
        walk(item.id, depth + 1);
      }
    }
    walk(null, 0);
    return rows;
  }, [places]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left column: Place tree + create new */}
      <div className="space-y-4 lg:col-span-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Lugares y contenedores
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ubicaciones fijas y equipaje móvil anidado
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nuevo lugar</span>
          </button>
        </div>

        {adding ? (
          <form
            onSubmit={handleAddPlace}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#13161C]"
          >
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej. Valija grande, Cajón superior..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as PlaceKind)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="fixed">Lugar fijo</option>
                <option value="moveable">Contenedor portátil</option>
              </select>
              <select
                value={newParentId}
                onChange={(e) => setNewParentId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">Nivel raíz</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    Dentro de: {p.path}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="min-h-[36px] rounded-lg px-3 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy || !newName.trim()}
                className="min-h-[36px] rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Crear
              </button>
            </div>
          </form>
        ) : null}

        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#13161C]">
          {treeRows.map(({ place, depth }) => {
            const active = selectedPlace?.id === place.id;
            const totalCount = counts.recursive.get(place.id) ?? 0;
            const Icon = place.kind === "moveable" ? Luggage : MapPin;
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => selectPlace(place)}
                style={{ paddingLeft: `${16 + depth * 20}px` }}
                className={`flex w-full items-center justify-between gap-3 py-3 pr-4 text-left transition-colors ${
                  active
                    ? "bg-blue-50/70 text-blue-950 dark:bg-blue-950/30 dark:text-blue-100"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      place.kind === "moveable"
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {place.name}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      {place.kind === "moveable" ? "Contenedor móvil" : "Ubicación fija"}
                    </span>
                  </span>
                </span>

                <span className="font-mono-nums shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {totalCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right column: Selected place inspector & garments */}
      <div className="lg:col-span-7">
        {selectedPlace ? (
          <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedPlace.path}</p>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPlace.name}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {selectedPlace.kind === "moveable" ? "Contenedor portátil" : "Lugar fijo"} ·{" "}
                  <span className="font-mono-nums">{selectedGarments.length}</span> prendas directas ·{" "}
                  <span className="font-mono-nums">{counts.recursive.get(selectedPlace.id) ?? 0}</span> en total
                </p>
              </div>

              <button
                type="button"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onDeletePlace(selectedPlace.id);
                    setSelectedPlaceId(places.find((p) => p.id !== selectedPlace.id)?.id ?? null);
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={busy}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Eliminar lugar</span>
              </button>
            </div>

            {/* Subplaces inside */}
            {selectedChildren.length > 0 ? (
              <div>
                <h3 className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Sub-ubicaciones y contenedores dentro
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedChildren.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => selectPlace(child)}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">{child.name}</span>
                      <span className="font-mono-nums text-slate-500">
                        {counts.recursive.get(child.id) ?? 0}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Container relocation / Rename / Move contents */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Renombrar lugar
                </label>
                <div className="flex gap-2">
                  <input
                    value={renameVal}
                    onChange={(e) => setRenameVal(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={busy || !renameVal.trim() || renameVal.trim() === selectedPlace.name}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onUpdatePlace(selectedPlace.id, { name: renameVal.trim() });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {selectedPlace.kind === "moveable"
                    ? "Mover este contenedor dentro de"
                    : "Ubicación padre"}
                </label>
                <div className="flex gap-2">
                  <select
                    value={moveParentId}
                    onChange={(e) => setMoveParentId(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">Nivel raíz</option>
                    {places
                      .filter((p) => p.id !== selectedPlace.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.path}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onUpdatePlace(selectedPlace.id, { parent_id: moveParentId || null });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white disabled:opacity-40"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mover</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Vaciar y trasladar todas sus prendas a otro lugar
                </label>
                <div className="flex gap-2">
                  <select
                    value={moveDestId}
                    onChange={(e) => setMoveDestId(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">Elegí un destino...</option>
                    {places
                      .filter((p) => p.id !== selectedPlace.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.path}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy || !moveDestId}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onMovePlaceContents(selectedPlace.id, moveDestId);
                        setMoveDestId("");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <FolderInput className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Trasladar prendas</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Garments stored directly here */}
            <div>
              <h3 className="mb-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Prendas en {selectedPlace.name} ({selectedGarments.length})
              </h3>
              {selectedGarments.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  No hay prendas guardadas directamente en este lugar.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedGarments.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onOpenGarment(g)}
                      className="flex items-center gap-3 rounded-lg border border-slate-200 p-2 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                    >
                      <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                        <GarmentVisual
                          src={g.image_path}
                          alt={g.name}
                          category={g.category}
                          color={g.color}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {g.name}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {g.owner_name ?? "Compartida"} · {g.note || g.color || "Sin nota"}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
