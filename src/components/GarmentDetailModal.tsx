import { useEffect, useState } from "react";
import { Check, Droplets, Heart, History, Save, Trash2, Upload, X } from "lucide-react";
import { compressGarmentPhoto } from "../lib/imageUtils";
import type {
  EventRecord,
  Garment,
  GarmentCategory,
  GarmentSeason,
  GarmentState,
  Place,
  UserProfile,
} from "../types";
import { CATEGORY_LABELS, SEASON_LABELS, STATE_LABELS } from "../types";
import { GarmentVisual } from "./GarmentVisual";

interface GarmentDetailModalProps {
  garment: Garment | null;
  places: Place[];
  users: UserProfile[];
  events: EventRecord[];
  onClose: () => void;
  onMarkWorn: (g: Garment) => Promise<void>;
  onUpdate: (
    id: string,
    patch: Partial<{
      name: string;
      category: GarmentCategory;
      state: GarmentState;
      note: string;
      description: string;
      color: string;
      season: GarmentSeason;
      favorite: boolean;
      owner_id: string | null;
      place_id: string | null;
      wears_before_wash: number;
      photoDataUrl: string | null;
    }>,
    feedback?: string,
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GarmentDetailModal({
  garment,
  places,
  users,
  events,
  onClose,
  onMarkWorn,
  onUpdate,
  onDelete,
}: GarmentDetailModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<GarmentCategory>("top");
  const [state, setState] = useState<GarmentState>("clean");
  const [ownerId, setOwnerId] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [color, setColor] = useState("");
  const [season, setSeason] = useState<GarmentSeason>("all");
  const [wearsBeforeWash, setWearsBeforeWash] = useState(1);
  const [note, setNote] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!garment) return;
    setName(garment.name);
    setCategory(garment.category);
    setState(garment.state);
    setOwnerId(garment.owner_id ?? "");
    setPlaceId(garment.place_id ?? "");
    setColor(garment.color ?? "");
    setSeason(garment.season ?? "all");
    setWearsBeforeWash(garment.wears_before_wash ?? 1);
    setNote(garment.note ?? "");
    setDescription(garment.description ?? "");
    setConfirmDelete(false);
  }, [garment]);

  if (!garment) return null;

  const garmentEvents = events.filter((e) => e.garment_id === garment.id).slice(0, 8);

  async function saveChanges() {
    if (!garment || !name.trim()) return;
    setBusy(true);
    try {
      await onUpdate(
        garment.id,
        {
          name: name.trim(),
          category,
          state,
          owner_id: ownerId || null,
          place_id: placeId || null,
          color: color.trim(),
          season,
          wears_before_wash: wearsBeforeWash,
          note: note.trim(),
          description: description.trim(),
        },
        "Cambios guardados",
      );
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function handlePhotoUpload(file: File | null) {
    if (!file || !garment) return;
    setBusy(true);
    try {
      const compressed = await compressGarmentPhoto(file);
      await onUpdate(garment.id, { photoDataUrl: compressed.dataUrl }, "Foto actualizada");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteConfirmed() {
    if (!garment) return;
    setBusy(true);
    try {
      await onDelete(garment.id);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-garment-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#13161C]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <h2
              id="detail-garment-title"
              className="font-display truncate text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {garment.name}
            </h2>
            <button
              type="button"
              onClick={() =>
                void onUpdate(
                  garment.id,
                  { favorite: !garment.favorite },
                  garment.favorite ? "Quitada de favoritos" : "Marcada como favorita",
                )
              }
              aria-label={garment.favorite ? "Quitar favorita" : "Marcar favorita"}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 ${
                garment.favorite ? "text-rose-600 dark:text-rose-400" : "text-slate-400"
              }`}
            >
              <Heart className="h-4 w-4" fill={garment.favorite ? "currentColor" : "none"} />
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 md:grid-cols-12">
          {/* Left column: Photo + quick actions */}
          <div className="space-y-4 md:col-span-5">
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              <GarmentVisual
                src={garment.image_path}
                alt={garment.name}
                category={garment.category}
                color={garment.color}
              />
            </div>

            <label className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cambiar foto</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handlePhotoUpload(e.target.files?.[0] ?? null)}
              />
            </label>

            {/* Quick action buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onMarkWorn(garment)}
                className="min-h-[42px] rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                La usé (+1)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setState("clean");
                  void onUpdate(garment.id, { state: "clean" }, "Marcada como limpia");
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Está limpia</span>
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setState("dirty");
                void onUpdate(garment.id, { state: "dirty" }, "Enviada a lavandería");
              }}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Droplets className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>Enviar a lavar</span>
            </button>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              Usos desde el último lavado:{" "}
              <span className="font-mono-nums font-semibold text-slate-950 dark:text-white">
                {garment.wears_since_wash} / {garment.wears_before_wash}
              </span>
            </div>
          </div>

          {/* Right column: Full editor + event timeline */}
          <div className="space-y-4 md:col-span-7">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="Nombre">
                <input value={name} onChange={(e) => setName(e.target.value)} className={fieldCls} />
              </Field>
              <Field label="Persona / Dueño">
                <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={fieldCls}>
                  <option value="">Compartida / Sin asignar</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Lugar actual">
                <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={fieldCls}>
                  <option value="">Sin lugar</option>
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.path}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Estado">
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value as GarmentState)}
                  className={fieldCls}
                >
                  {(Object.keys(STATE_LABELS) as GarmentState[]).map((k) => (
                    <option key={k} value={k}>
                      {STATE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Categoría">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                  className={fieldCls}
                >
                  {(Object.keys(CATEGORY_LABELS) as GarmentCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Color">
                <input value={color} onChange={(e) => setColor(e.target.value)} className={fieldCls} />
              </Field>
              <Field label="Temporada">
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value as GarmentSeason)}
                  className={fieldCls}
                >
                  {(Object.keys(SEASON_LABELS) as GarmentSeason[]).map((k) => (
                    <option key={k} value={k}>
                      {SEASON_LABELS[k]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Usos antes de lavar">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={wearsBeforeWash}
                  onChange={(e) => setWearsBeforeWash(Math.max(1, Number(e.target.value) || 1))}
                  className={`${fieldCls} font-mono-nums`}
                />
              </Field>
            </div>

            <Field label="Nota">
              <input value={note} onChange={(e) => setNote(e.target.value)} className={fieldCls} />
            </Field>

            <Field label="Descripción">
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={fieldCls}
              />
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Borrar prenda</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDeleteConfirmed()}
                    className="min-h-[38px] rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    Confirmar borrado
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[38px] px-2 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  >
                    Cancelar
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => void saveChanges()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? "Guardando..." : "Guardar cambios"}</span>
              </button>
            </div>

            {/* Event history */}
            {garmentEvents.length > 0 ? (
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Historial reciente</span>
                </h3>
                <ul className="space-y-2">
                  {garmentEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="flex items-baseline justify-between gap-3 text-xs text-slate-600 dark:text-slate-400"
                    >
                      <span className="truncate">
                        {ev.actor_name ? `${ev.actor_name}: ` : ""}
                        {ev.kind === "moved"
                          ? `Movida de ${ev.from_place_name} a ${ev.to_place_name}`
                          : ev.note || ev.kind}
                      </span>
                      <span className="font-mono-nums shrink-0 text-[11px] text-slate-400">
                        {new Date(ev.at).toLocaleDateString("es-ES", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

const fieldCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </span>
      {children}
    </label>
  );
}
