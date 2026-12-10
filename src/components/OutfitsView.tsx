import { useMemo, useState, type FormEvent } from "react";
import { Check, Layers, Luggage, Plus, Sparkles, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import type { Garment, Outfit, Place, UserProfile } from "../types";
import { GarmentVisual } from "./GarmentVisual";

interface OutfitsViewProps {
  outfits: Outfit[];
  garments: Garment[];
  places: Place[];
  users: UserProfile[];
  activeUserId: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  onOpenGarment: (g: Garment) => void;
}

export function OutfitsView({
  outfits,
  garments,
  places,
  users,
  activeUserId,
  onRefresh,
  onToast,
  onOpenGarment,
}: OutfitsViewProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("Casual");
  const [notes, setNotes] = useState("");
  const [selectedGarments, setSelectedGarments] = useState<Set<string>>(new Set());

  // AI outfit suggestion state
  const [aiOccasion, setAiOccasion] = useState("Trabajo");
  const [aiWeather, setAiWeather] = useState("Templado");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{
    outfit_name: string;
    garment_ids: string[];
    rationale: string;
  } | null>(null);

  const [packPlaceByOutfit, setPackPlaceByOutfit] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const garmentMap = useMemo(() => new Map(garments.map((g) => [g.id, g])), [garments]);
  const moveablePlaces = useMemo(
    () => places.filter((p) => p.kind === "moveable"),
    [places],
  );

  const scopedGarments = useMemo(() => {
    if (activeUserId === "all") return garments;
    return garments.filter((g) => g.owner_id === activeUserId || g.owner_id === null);
  }, [garments, activeUserId]);

  const scopedOutfits = useMemo(() => {
    if (activeUserId === "all") return outfits;
    return outfits.filter((o) => o.owner_id === activeUserId || o.owner_id === null);
  }, [outfits, activeUserId]);

  async function handleAskAi() {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await api.aiSuggestOutfit({
        owner_id: activeUserId === "all" ? null : activeUserId,
        occasion: aiOccasion,
        weather: aiWeather,
      });
      setAiSuggestion({
        outfit_name: res.outfit_name,
        garment_ids: res.garment_ids,
        rationale: res.rationale,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "No se pudo generar sugerencia.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSaveAiOutfit() {
    if (!aiSuggestion || aiSuggestion.garment_ids.length === 0) return;
    setBusy(true);
    try {
      await api.createOutfit({
        name: aiSuggestion.outfit_name,
        occasion: aiOccasion,
        owner_id: activeUserId === "all" ? null : activeUserId,
        garment_ids: aiSuggestion.garment_ids,
        notes: aiSuggestion.rationale,
      });
      setAiSuggestion(null);
      onToast("Conjunto guardado en tu colección");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateManual(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || selectedGarments.size === 0) return;
    setBusy(true);
    try {
      await api.createOutfit({
        name: name.trim(),
        occasion,
        owner_id: activeUserId === "all" ? null : activeUserId,
        garment_ids: Array.from(selectedGarments),
        notes: notes.trim(),
      });
      setName("");
      setNotes("");
      setSelectedGarments(new Set());
      setCreating(false);
      onToast("Conjunto creado");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            Conjuntos y empaque
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Combiná looks listos para usar o prepará la valija en un clic
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo conjunto</span>
        </button>
      </div>

      {/* Gemini AI Outfit Suggester */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>¿Qué me pongo hoy?</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Sugerencia armada únicamente con las prendas limpias disponibles del perfil activo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Ocasión"
              value={aiOccasion}
              onChange={(e) => setAiOccasion(e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="Trabajo">Trabajo / Oficina</option>
              <option value="Casual">Casual / Día</option>
              <option value="Noche">Cena / Noche</option>
              <option value="Viaje">Viaje cómodo</option>
            </select>
            <select
              aria-label="Clima"
              value={aiWeather}
              onChange={(e) => setAiWeather(e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="Caluroso">Caluroso</option>
              <option value="Templado">Templado</option>
              <option value="Fresco">Fresco / Lluvia</option>
              <option value="Frío">Frío</option>
            </select>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleAskAi()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{aiLoading ? "Pensando look..." : "Sugerir con IA"}</span>
            </button>
          </div>
        </div>

        {aiError ? (
          <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">{aiError}</p>
        ) : null}

        {aiSuggestion ? (
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {aiSuggestion.outfit_name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {aiSuggestion.rationale}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveAiOutfit()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Guardar conjunto</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {aiSuggestion.garment_ids
                .map((id) => garmentMap.get(id))
                .filter((g): g is Garment => Boolean(g))
                .map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onOpenGarment(g)}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 p-2 text-left hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                  >
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                      <GarmentVisual
                        src={g.image_path}
                        alt={g.name}
                        category={g.category}
                        color={g.color}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {g.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {g.place_path}
                      </p>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Manual outfit creator */}
      {creating ? (
        <form
          onSubmit={handleCreateManual}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre del conjunto (ej. Viaje fin de semana)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              required
            />
            <input
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder="Ocasión (Trabajo, Viaje...)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas opcionales"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              Elegí las prendas ({selectedGarments.size} seleccionadas)
            </p>
            <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4">
              {scopedGarments.map((g) => {
                const picked = selectedGarments.has(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      setSelectedGarments((prev) => {
                        const next = new Set(prev);
                        if (next.has(g.id)) next.delete(g.id);
                        else next.add(g.id);
                        return next;
                      })
                    }
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition-colors ${
                      picked
                        ? "border-blue-600 bg-blue-50/70 text-blue-950 dark:border-blue-400 dark:bg-blue-950/30 dark:text-blue-100"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="h-9 w-8 shrink-0 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                      <GarmentVisual
                        src={g.image_path}
                        alt={g.name}
                        category={g.category}
                        color={g.color}
                      />
                    </div>
                    <span className="truncate font-medium">{g.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy || !name.trim() || selectedGarments.size === 0}
              className="min-h-[38px] rounded-lg bg-blue-600 px-4 text-xs font-medium text-white disabled:opacity-40"
            >
              Guardar conjunto
            </button>
          </div>
        </form>
      ) : null}

      {/* Saved outfits list */}
      {scopedOutfits.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#13161C]">
          <Layers className="mb-3 h-9 w-9 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Todavía no armaste conjuntos para este perfil
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Creá uno manualmente o pedile una combinación al asistente arriba.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {scopedOutfits.map((outfit) => {
            const owner = outfit.owner_id
              ? users.find((u) => u.id === outfit.owner_id) ?? null
              : null;
            const items = outfit.garment_ids
              .map((id) => garmentMap.get(id))
              .filter((g): g is Garment => Boolean(g));
            const packTarget =
              packPlaceByOutfit[outfit.id] ?? moveablePlaces[0]?.id ?? places[0]?.id ?? "";

            return (
              <article
                key={outfit.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#13161C]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {outfit.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {owner ? owner.name : "Compartido"} · {outfit.occasion} ·{" "}
                        <span className="font-mono-nums">{items.length}</span> prendas
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteOutfit(outfit.id);
                        onToast("Conjunto eliminado");
                        await onRefresh();
                      }}
                      aria-label={`Borrar conjunto ${outfit.name}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {outfit.notes ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{outfit.notes}</p>
                  ) : null}

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {items.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onOpenGarment(g)}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-100 p-1.5 text-left hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <div className="h-10 w-8 shrink-0 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                          <GarmentVisual
                            src={g.image_path}
                            alt={g.name}
                            category={g.category}
                            color={g.color}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                            {g.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {g.place_path}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={busy || items.length === 0}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await api.wearOutfit(
                          outfit.id,
                          activeUserId === "all" ? outfit.owner_id : activeUserId,
                        );
                        onToast(`Usaste el conjunto "${outfit.name}"`);
                        await onRefresh();
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="min-h-[36px] rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    Usar hoy
                  </button>

                  {places.length > 0 ? (
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label="Destino de empaque"
                        value={packTarget}
                        onChange={(e) =>
                          setPackPlaceByOutfit((prev) => ({
                            ...prev,
                            [outfit.id]: e.target.value,
                          }))
                        }
                        className="min-h-[36px] max-w-[160px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {places.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy || !packTarget || items.length === 0}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await api.packOutfit(
                              outfit.id,
                              packTarget,
                              activeUserId === "all" ? outfit.owner_id : activeUserId,
                            );
                            onToast("Prendas del conjunto empacadas");
                            await onRefresh();
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Luggage className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Empacar</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
