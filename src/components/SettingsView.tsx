import { useState, type FormEvent } from "react";
import { Download, History, Plus, Trash2, Upload, UserCheck } from "lucide-react";
import { api } from "../lib/api";
import type { EventRecord, UserProfile, WardrobeStats } from "../types";
import { CATEGORY_LABELS, STATE_LABELS, USER_COLOR_PALETTE } from "../types";

interface SettingsViewProps {
  users: UserProfile[];
  stats: WardrobeStats | null;
  events: EventRecord[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function SettingsView({
  users,
  stats,
  events,
  onRefresh,
  onToast,
}: SettingsViewProps) {
  const [newUserName, setNewUserName] = useState("");
  const [newUserColor, setNewUserColor] = useState(USER_COLOR_PALETTE[2]);
  const [editingUserNames, setEditingUserNames] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function handleAddUser(e: FormEvent) {
    e.preventDefault();
    if (!newUserName.trim()) return;
    setBusy(true);
    try {
      await api.createUser({ name: newUserName.trim(), color: newUserColor });
      setNewUserName("");
      onToast("Perfil agregado");
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "No se pudo crear el perfil");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveUser(u: UserProfile, color?: string) {
    const nextName = (editingUserNames[u.id] ?? u.name).trim();
    if (!nextName) return;
    setBusy(true);
    try {
      await api.updateUser(u.id, { name: nextName, color: color ?? u.color });
      onToast("Perfil actualizado");
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Error actualizando perfil");
    } finally {
      setBusy(false);
    }
  }

  async function handleImportFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await api.importBackup(parsed);
      onToast("Respaldo restaurado correctamente");
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Archivo de respaldo inválido");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
          Perfiles, estadísticas y respaldo
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Administrá los usuarios del hogar sin necesidad de contraseñas, consultá métricas y exportá tus datos.
        </p>
      </div>

      {/* Multi-user profiles manager */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Personas del armario ({users.length})</span>
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Podés renombrar los perfiles iniciales, cambiar su color identificador o sumar más integrantes.
        </p>

        <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {users.map((u) => {
            const nameVal = editingUserNames[u.id] ?? u.name;
            const ownerStat = stats?.byOwner.find((o) => o.id === u.id);
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                    style={{ backgroundColor: u.color }}
                  >
                    {u.name.slice(0, 1).toUpperCase()}
                  </span>
                  <input
                    aria-label={`Nombre de ${u.name}`}
                    value={nameVal}
                    onChange={(e) =>
                      setEditingUserNames((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                    className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <span className="font-mono-nums hidden text-xs text-slate-500 sm:inline">
                    {ownerStat?.count ?? 0} prendas
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {USER_COLOR_PALETTE.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Color ${hex}`}
                        onClick={() => void handleSaveUser(u, hex)}
                        className={`h-5 w-5 rounded-sm border ${
                          u.color === hex
                            ? "border-slate-900 ring-2 ring-slate-900/20 dark:border-white"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={busy || nameVal.trim() === u.name}
                    onClick={() => void handleSaveUser(u)}
                    className="min-h-[34px] rounded-lg bg-slate-900 px-3 text-xs font-medium text-white disabled:opacity-35 dark:bg-slate-100 dark:text-slate-900"
                  >
                    Guardar
                  </button>
                  {users.length > 1 ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await api.deleteUser(u.id);
                          onToast(`Perfil "${u.name}" eliminado`);
                          await onRefresh();
                        } finally {
                          setBusy(false);
                        }
                      }}
                      aria-label={`Eliminar perfil ${u.name}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddUser} className="mt-4 flex flex-wrap items-center gap-2">
          <input
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            placeholder="Agregar nueva persona (ej. Sofía)"
            className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <select
            aria-label="Color del perfil"
            value={newUserColor}
            onChange={(e) => setNewUserColor(e.target.value)}
            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {USER_COLOR_PALETTE.map((hex, i) => (
              <option key={hex} value={hex}>
                Color {i + 1}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy || !newUserName.trim()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Agregar persona</span>
          </button>
        </form>
      </section>

      {/* Wardrobe Analytics */}
      {stats ? (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Distribución por persona y estado
            </h2>
            <div className="mt-3 space-y-2.5">
              {stats.byOwner.map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs last:border-b-0 last:pb-0 dark:border-slate-800"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">{row.name}</span>
                  <span className="font-mono-nums text-slate-500 dark:text-slate-400">
                    {row.count} total · {row.clean} limpias · {row.laundry} lavandería
                  </span>
                </div>
              ))}
            </div>

            <h3 className="mt-5 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Por estado actual
            </h3>
            <div className="mt-2.5 space-y-2">
              {stats.byState.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">{STATE_LABELS[s.name]}</span>
                  <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Categorías y prendas más usadas
            </h2>
            <div className="mt-3 space-y-2">
              {stats.byCategory.map((c) => (
                <div key={c.name} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">
                    {CATEGORY_LABELS[c.name]}
                  </span>
                  <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                    {c.count}
                  </span>
                </div>
              ))}
            </div>

            {stats.mostWorn.length > 0 ? (
              <>
                <h3 className="mt-5 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Más usadas desde el último lavado
                </h3>
                <div className="mt-2.5 space-y-2">
                  {stats.mostWorn.slice(0, 4).map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-xs">
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        {m.name}{" "}
                        <span className="text-slate-400">({m.owner_name ?? "Compartida"})</span>
                      </span>
                      <span className="font-mono-nums shrink-0 font-semibold text-slate-900 dark:text-slate-100">
                        {m.wears_since_wash} usos
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Backup & Restore + Activity Log */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Respaldo y portabilidad
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Descargá una copia completa en JSON o restaurá un respaldo previo en cualquier momento.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="/api/export"
              download
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exportar JSON</span>
            </a>

            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Importar respaldo</span>
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void handleImportFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13161C]">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            <History className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>Actividad reciente ({stats?.events7d ?? events.length})</span>
          </h2>
          <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto">
            {events.slice(0, 12).map((ev) => (
              <li
                key={ev.id}
                className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-1.5 text-xs last:border-b-0 dark:border-slate-800"
              >
                <span className="truncate text-slate-700 dark:text-slate-300">
                  {ev.actor_name ? `${ev.actor_name} · ` : ""}
                  {ev.garment_name ? `${ev.garment_name}: ` : ""}
                  {ev.kind === "moved"
                    ? `de ${ev.from_place_name} a ${ev.to_place_name}`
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
      </section>
    </div>
  );
}
