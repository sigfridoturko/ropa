import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import type {
  BootstrapPayload,
  Garment,
  GarmentCategory,
  GarmentState,
  PlaceKind,
} from "../types";

const ACTIVE_USER_KEY = "ropa_active_user_id";
const THEME_KEY = "ropa_theme";

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

export function useWardrobe() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activeUserId, setActiveUserIdState] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_USER_KEY) || "all";
    } catch {
      return "all";
    }
  });

  const [theme, setThemeState] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
      return "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const setActiveUserId = useCallback((id: string) => {
    setActiveUserIdState(id);
    try {
      localStorage.setItem(ACTIVE_USER_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setError(null);
      const payload = await api.bootstrap();
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los datos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Validate activeUserId still exists once data loads
  useEffect(() => {
    if (!data || activeUserId === "all") return;
    if (!data.users.some((u) => u.id === activeUserId)) {
      setActiveUserId("all");
    }
  }, [data, activeUserId, setActiveUserId]);

  const actorId = activeUserId === "all" ? null : activeUserId;

  // Pre-indexed garment search map for fast instant filtering
  const searchIndex = useMemo(() => {
    const map = new Map<string, string>();
    if (!data) return map;
    for (const g of data.garments) {
      map.set(
        g.id,
        normalizeText(
          `${g.name} ${g.color} ${g.note} ${g.description} ${g.owner_name ?? ""} ${g.place_path} ${g.category}`,
        ),
      );
    }
    return map;
  }, [data]);

  const activeUser = useMemo(() => {
    if (!data || activeUserId === "all") return null;
    return data.users.find((u) => u.id === activeUserId) ?? null;
  }, [data, activeUserId]);

  // Optimistic garment updater
  const patchLocalGarment = useCallback((updated: Garment) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        garments: prev.garments.map((g) => (g.id === updated.id ? updated : g)),
      };
    });
  }, []);

  const markWorn = useCallback(
    async (garment: Garment) => {
      const nextWears = garment.wears_since_wash + 1;
      const nextState: GarmentState =
        garment.state === "clean" && nextWears >= garment.wears_before_wash
          ? "probablyDirty"
          : garment.state;
      patchLocalGarment({
        ...garment,
        wears_since_wash: nextWears,
        state: nextState,
        last_worn_at: Date.now(),
        updated_at: Date.now(),
      });
      try {
        await api.markWorn(garment.id, actorId);
        showToast(`Uso registrado: ${garment.name}`);
        await refresh(true);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Error al registrar uso");
        await refresh(true);
      }
    },
    [actorId, patchLocalGarment, refresh, showToast],
  );

  const updateGarment = useCallback(
    async (
      id: string,
      patch: Partial<{
        name: string;
        category: GarmentCategory;
        state: GarmentState;
        note: string;
        description: string;
        color: string;
        season: "all" | "spring_summer" | "autumn_winter";
        favorite: boolean;
        owner_id: string | null;
        place_id: string | null;
        wears_before_wash: number;
        photoDataUrl: string | null;
      }>,
      feedback?: string,
    ) => {
      if (data) {
        const existing = data.garments.find((g) => g.id === id);
        if (existing) {
          patchLocalGarment({
            ...existing,
            ...patch,
            wears_since_wash: patch.state === "clean" ? 0 : existing.wears_since_wash,
            updated_at: Date.now(),
          });
        }
      }
      await api.updateGarment(id, patch, actorId);
      if (feedback) showToast(feedback);
      await refresh(true);
    },
    [actorId, data, patchLocalGarment, refresh, showToast],
  );

  const batchUpdate = useCallback(
    async (
      ids: string[],
      patch: { state?: GarmentState; place_id?: string | null; owner_id?: string | null },
      feedback: string,
    ) => {
      await api.batchUpdateGarments(ids, patch, actorId);
      showToast(feedback);
      await refresh(true);
    },
    [actorId, refresh, showToast],
  );

  const deleteGarment = useCallback(
    async (id: string) => {
      setData((prev) =>
        prev ? { ...prev, garments: prev.garments.filter((g) => g.id !== id) } : prev,
      );
      await api.deleteGarment(id, actorId);
      showToast("Prenda eliminada");
      await refresh(true);
    },
    [actorId, refresh, showToast],
  );

  const createPlace = useCallback(
    async (input: { name: string; kind: PlaceKind; parent_id: string | null }) => {
      const created = await api.createPlace(input);
      showToast(`Lugar creado: ${created.name}`);
      await refresh(true);
      return created;
    },
    [refresh, showToast],
  );

  const updatePlace = useCallback(
    async (id: string, patch: { name?: string; kind?: PlaceKind; parent_id?: string | null }) => {
      await api.updatePlace(id, patch);
      showToast("Lugar actualizado");
      await refresh(true);
    },
    [refresh, showToast],
  );

  const movePlaceContents = useCallback(
    async (sourceId: string, destinationId: string | null) => {
      const res = await api.movePlaceContents(sourceId, destinationId);
      showToast(`${res.moved} prendas reubicadas`);
      await refresh(true);
    },
    [refresh, showToast],
  );

  const deletePlace = useCallback(
    async (id: string) => {
      await api.deletePlace(id);
      showToast("Lugar eliminado");
      await refresh(true);
    },
    [refresh, showToast],
  );

  return {
    users: data?.users ?? [],
    places: data?.places ?? [],
    garments: data?.garments ?? [],
    outfits: data?.outfits ?? [],
    events: data?.events ?? [],
    stats: data?.stats ?? null,
    loading,
    error,
    toast,
    showToast,
    activeUserId,
    activeUser,
    setActiveUserId,
    theme,
    toggleTheme,
    searchIndex,
    refresh,
    markWorn,
    updateGarment,
    batchUpdate,
    deleteGarment,
    createPlace,
    updatePlace,
    movePlaceContents,
    deletePlace,
  };
}
