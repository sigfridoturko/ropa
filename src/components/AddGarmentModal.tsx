import { useEffect, useState, type FormEvent } from "react";
import { Camera, Sparkles, Upload, X } from "lucide-react";
import { api } from "../lib/api";
import { compressGarmentPhoto } from "../lib/imageUtils";
import type {
  GarmentCategory,
  GarmentSeason,
  GarmentState,
  Place,
  UserProfile,
} from "../types";
import { CATEGORY_LABELS, SEASON_LABELS, STATE_LABELS } from "../types";

interface AddGarmentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
  places: Place[];
  users: UserProfile[];
  activeUserId: string;
}

export function AddGarmentModal({
  open,
  onClose,
  onCreated,
  places,
  users,
  activeUserId,
}: AddGarmentModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<GarmentCategory>("top");
  const [state, setState] = useState<GarmentState>("clean");
  const [ownerId, setOwnerId] = useState<string>("");
  const [placeId, setPlaceId] = useState<string>("");
  const [color, setColor] = useState("");
  const [season, setSeason] = useState<GarmentSeason>("all");
  const [wearsBeforeWash, setWearsBeforeWash] = useState(1);
  const [note, setNote] = useState("");
  const [description, setDescription] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setOwnerId(activeUserId !== "all" ? activeUserId : users[0]?.id ?? "");
    const defaultPlace = places.find((p) => p.id === "home") ?? places[0];
    setPlaceId(defaultPlace?.id ?? "");
  }, [open, activeUserId, users, places]);

  function resetForm() {
    setName("");
    setCategory("top");
    setState("clean");
    setColor("");
    setSeason("all");
    setWearsBeforeWash(1);
    setNote("");
    setDescription("");
    setPhotoDataUrl(null);
    setPhotoInfo(null);
    setAiStatus(null);
    setError(null);
  }

  async function handleFileSelect(file: File | null) {
    if (!file) return;
    try {
      const compressed = await compressGarmentPhoto(file);
      setPhotoDataUrl(compressed.dataUrl);
      setPhotoInfo(
        compressed.originalKb === compressed.compressedKb
          ? `${compressed.compressedKb} KB`
          : `${compressed.originalKb} KB → ${compressed.compressedKb} KB`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo procesar la foto");
    }
  }

  async function handleAiAutofill() {
    if (!description.trim() && !photoDataUrl) return;
    setAiLoading(true);
    setAiStatus(null);
    setError(null);
    try {
      const res = await api.aiParseGarment({
        text: description,
        photoDataUrl,
      });
      const p = res.parsed;
      if (p.name) setName(p.name);
      if (p.category && p.category in CATEGORY_LABELS) setCategory(p.category);
      if (p.state && p.state in STATE_LABELS) setState(p.state);
      if (p.color) setColor(p.color);
      if (p.season && p.season in SEASON_LABELS) setSeason(p.season);
      if (p.note) setNote(p.note);
      if (p.owner_name) {
        const matchedUser = users.find(
          (u) => u.name.toLowerCase() === p.owner_name?.toLowerCase(),
        );
        if (matchedUser) setOwnerId(matchedUser.id);
      }
      if (p.place_hint) {
        const hint = p.place_hint.toLowerCase();
        const matchedPlace = places.find(
          (pl) => pl.name.toLowerCase() === hint || pl.path.toLowerCase().includes(hint),
        );
        if (matchedPlace) setPlaceId(matchedPlace.id);
      }
      setAiStatus("Campos completados a partir de tu descripción.");
    } catch (err) {
      setAiStatus(err instanceof Error ? err.message : "No se pudo consultar al asistente.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Escribí un nombre para identificar la prenda.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.createGarment({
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
        photoDataUrl,
      });
      resetForm();
      await onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la prenda.");
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-garment-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#13161C]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 id="add-garment-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Nueva prenda
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Photo upload + compression */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
              {photoDataUrl ? (
                <img src={photoDataUrl} alt="Vista previa" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-slate-400">Sin foto</span>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Cámara</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
                  />
                </label>
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Subir foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
                  />
                </label>
                {photoDataUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoDataUrl(null);
                      setPhotoInfo(null);
                    }}
                    className="min-h-[40px] px-2 text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
                  >
                    Quitar
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {photoInfo
                  ? `Optimizada automáticamente: ${photoInfo}`
                  : "Las fotos se comprimen en tu dispositivo antes de guardarse."}
              </p>
            </div>
          </div>

          {/* Natural language + Gemini multimodal autofill */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Descripción rápida para autocompletar
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Ej: Camisa lino celeste de Paola, Massimo Dutti, guardada en el segundo cajón"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={aiLoading || (!description.trim() && !photoDataUrl)}
                onClick={() => void handleAiAutofill()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{aiLoading ? "Analizando..." : "Autocompletar con IA"}</span>
              </button>
              {aiStatus ? (
                <span className="text-xs text-slate-600 dark:text-slate-300">{aiStatus}</span>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nombre *">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Camisa blanca de lino"
                className={fieldCls}
                required
              />
            </Field>

            <Field label="Persona">
              <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={fieldCls}>
                <option value="">Compartida / Sin asignar</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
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

            <Field label="Estado inicial">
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

            <Field label="Color principal">
              <input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Ej. Blanco, Azul marino"
                className={fieldCls}
              />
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

          <Field label="Nota (marca, estante o cuidado)">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Lavar en frío · Estante superior"
              className={fieldCls}
            />
          </Field>

          {error ? <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p> : null}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[42px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar prenda"}
            </button>
          </div>
        </form>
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
