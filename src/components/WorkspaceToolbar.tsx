import { Sun, Moon, Users } from "lucide-react";
import type { Garment, UserProfile } from "../types";

interface WorkspaceToolbarProps {
  users: UserProfile[];
  garments: Garment[];
  activeUserId: string;
  onSelectUser: (id: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenUserSettings: () => void;
}

export function WorkspaceToolbar({
  users,
  garments,
  activeUserId,
  onSelectUser,
  theme,
  onToggleTheme,
  onOpenUserSettings,
}: WorkspaceToolbarProps) {
  const countsByUser = new Map<string, number>();
  for (const g of garments) {
    if (g.owner_id) {
      countsByUser.set(g.owner_id, (countsByUser.get(g.owner_id) ?? 0) + 1);
    }
  }

  return (
    <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13161C]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Multi-user instant switcher (no auth needed) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Perfil:</span>
          </span>

          <div
            role="group"
            aria-label="Cambiar perfil de usuario"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
          >
            <button
              type="button"
              onClick={() => onSelectUser("all")}
              aria-pressed={activeUserId === "all"}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeUserId === "all"
                  ? "bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              Todos{" "}
              <span className="ml-1 font-mono-nums text-slate-400 dark:text-slate-500">
                {garments.length}
              </span>
            </button>

            {users.map((user) => {
              const active = activeUserId === user.id;
              const count = countsByUser.get(user.id) ?? 0;
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => onSelectUser(user.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[36px] items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <span
                    className="inline-flex h-4 w-4 items-center justify-center rounded-sm text-[10px] font-bold text-white"
                    style={{ backgroundColor: user.color }}
                    aria-hidden="true"
                  >
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span>{user.name}</span>
                  <span className="font-mono-nums text-slate-400 dark:text-slate-500">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenUserSettings}
            className="min-h-[36px] px-2 text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:text-slate-100"
          >
            Gestionar perfiles
          </button>
        </div>

        {/* Theme switcher */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "light" ? "Activar modo oscuro" : "Activar modo claro"}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === "light" ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Oscuro</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Claro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
