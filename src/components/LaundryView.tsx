import { useMemo, useState } from "react";
import { Check, CheckCircle2, Clock, Droplets, RotateCcw, Send } from "lucide-react";
import type { Garment, GarmentState } from "../types";
import { STATE_LABELS } from "../types";
import { GarmentVisual } from "./GarmentVisual";

interface LaundryViewProps {
  garments: Garment[];
  activeUserId: string;
  onUpdateState: (id: string, state: GarmentState, feedback: string) => Promise<void>;
  onBatchUpdate: (
    ids: string[],
    patch: { state?: GarmentState },
    feedback: string,
  ) => Promise<void>;
  onOpenGarment: (g: Garment) => void;
}

const LAUNDRY_GROUPS: Array<{
  state: GarmentState;
  title: string;
  subtitle: string;
  icon: typeof Droplets;
}> = [
  {
    state: "dirty",
    title: "Para lavar",
    subtitle: "Prendas listas para ir a la lavadora",
    icon: Droplets,
  },
  {
    state: "probablyDirty",
    title: "Por revisar",
    subtitle: "Superaron su límite de usos; confirmá si están limpias o para lavar",
    icon: Clock,
  },
  {
    state: "washing",
    title: "En lavadora / secando",
    subtitle: "Actualmente en lavado o tendido",
    icon: RotateCcw,
  },
  {
    state: "dryCleaner",
    title: "En tintorería",
    subtitle: "Pendientes de recoger",
    icon: Droplets,
  },
  {
    state: "lent",
    title: "Prestadas",
    subtitle: "Fuera de casa o en uso por otra persona",
    icon: Send,
  },
];

export function LaundryView({
  garments,
  activeUserId,
  onUpdateState,
  onBatchUpdate,
  onOpenGarment,
}: LaundryViewProps) {
  const [busy, setBusy] = useState(false);

  const scoped = useMemo(() => {
    if (activeUserId === "all") return garments;
    return garments.filter((g) => g.owner_id === activeUserId || g.owner_id === null);
  }, [garments, activeUserId]);

  const dirtyIds = useMemo(
    () => scoped.filter((g) => g.state === "dirty" || g.state === "probablyDirty").map((g) => g.id),
    [scoped],
  );
  const washingIds = useMemo(
    () => scoped.filter((g) => g.state === "washing").map((g) => g.id),
    [scoped],
  );

  const attentionCount = useMemo(
    () => scoped.filter((g) => g.state !== "clean").length,
    [scoped],
  );

  async function runBatch(ids: string[], state: GarmentState, label: string) {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      await onBatchUpdate(ids, { state }, label);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            Lavandería y seguimiento
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Control rápido de prendas sucias, lavando, en tintorería o prestadas
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {dirtyIds.length > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runBatch(dirtyIds, "washing", `${dirtyIds.length} prendas pasadas a Lavando`)
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Poner todo a lavar ({dirtyIds.length})</span>
            </button>
          ) : null}

          {washingIds.length > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runBatch(washingIds, "clean", `${washingIds.length} prendas marcadas como limpias`)
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>Marcar lavado como limpio ({washingIds.length})</span>
            </button>
          ) : null}
        </div>
      </div>

      {attentionCount === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-[#13161C]">
          <CheckCircle2 className="mb-3 h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Todo está limpio y guardado
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            No hay prendas pendientes de lavado ni revisión en este perfil.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {LAUNDRY_GROUPS.map((group) => {
            const items = scoped.filter((g) => g.state === group.state);
            if (items.length === 0) return null;
            const Icon = group.icon;
            return (
              <section
                key={group.state}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13161C]"
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <div>
                      <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {group.title}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{group.subtitle}</p>
                    </div>
                  </div>
                  <span className="font-mono-nums text-xs font-medium text-slate-500">
                    {items.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((g) => (
                    <div
                      key={g.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenGarment(g)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                          <GarmentVisual
                            src={g.image_path}
                            alt={g.name}
                            category={g.category}
                            color={g.color}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {g.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {g.owner_name ?? "Compartida"} · {g.place_path} ·{" "}
                            <span className="font-mono-nums">{g.wears_since_wash} usos</span>
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {g.state !== "washing" && g.state !== "lent" ? (
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateState(g.id, "washing", `${g.name}: en lavado`)
                            }
                            className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            A lavar
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateState(
                              g.id,
                              "clean",
                              `${g.name}: marcada como ${STATE_LABELS.clean.toLowerCase()}`,
                            )
                          }
                          className="min-h-[36px] rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          Está limpia
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
