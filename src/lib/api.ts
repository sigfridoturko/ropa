import type {
  BootstrapPayload,
  Garment,
  GarmentCategory,
  GarmentSeason,
  GarmentState,
  Outfit,
  Place,
  PlaceKind,
  UserProfile,
} from "../types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export const api = {
  bootstrap: () => request<BootstrapPayload>("/api/bootstrap"),

  createUser: (body: { name: string; color: string }) =>
    request<UserProfile>("/api/users", { method: "POST", body: JSON.stringify(body) }),
  updateUser: (id: string, body: { name?: string; color?: string }) =>
    request<UserProfile>(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteUser: (id: string) =>
    request<{ ok: true }>(`/api/users/${id}`, { method: "DELETE" }),

  createPlace: (body: { name: string; kind: PlaceKind; parent_id: string | null }) =>
    request<Place>("/api/places", { method: "POST", body: JSON.stringify(body) }),
  updatePlace: (id: string, body: { name?: string; kind?: PlaceKind; parent_id?: string | null }) =>
    request<Place>(`/api/places/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  movePlaceContents: (id: string, destination_id: string | null) =>
    request<{ ok: true; moved: number }>(`/api/places/${id}/move-contents`, {
      method: "POST",
      body: JSON.stringify({ destination_id }),
    }),
  deletePlace: (id: string) =>
    request<{ ok: true }>(`/api/places/${id}`, { method: "DELETE" }),

  createGarment: (body: {
    name: string;
    category: GarmentCategory;
    state: GarmentState;
    note?: string;
    description?: string;
    color?: string;
    season?: GarmentSeason;
    favorite?: boolean;
    owner_id?: string | null;
    place_id?: string | null;
    wears_before_wash?: number;
    photoDataUrl?: string | null;
  }) => request<Garment>("/api/garments", { method: "POST", body: JSON.stringify(body) }),

  updateGarment: (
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
    actor_id?: string | null,
  ) =>
    request<Garment>(`/api/garments/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ ...patch, actor_id }),
    }),

  markWorn: (id: string, actor_id?: string | null) =>
    request<Garment>(`/api/garments/${id}/worn`, {
      method: "POST",
      body: JSON.stringify({ actor_id }),
    }),

  batchUpdateGarments: (
    ids: string[],
    patch: { state?: GarmentState; place_id?: string | null; owner_id?: string | null },
    actor_id?: string | null,
  ) =>
    request<Garment[]>("/api/garments/batch", {
      method: "POST",
      body: JSON.stringify({ ids, patch, actor_id }),
    }),

  deleteGarment: (id: string, actor_id?: string | null) =>
    request<{ ok: true }>(
      `/api/garments/${id}${actor_id ? `?actor_id=${encodeURIComponent(actor_id)}` : ""}`,
      { method: "DELETE" },
    ),

  createOutfit: (body: {
    name: string;
    occasion: string;
    owner_id: string | null;
    garment_ids: string[];
    notes?: string;
  }) => request<Outfit>("/api/outfits", { method: "POST", body: JSON.stringify(body) }),

  wearOutfit: (id: string, actor_id?: string | null) =>
    request<{ ok: true; garments: Garment[] }>(`/api/outfits/${id}/wear`, {
      method: "POST",
      body: JSON.stringify({ actor_id }),
    }),

  packOutfit: (id: string, place_id: string | null, actor_id?: string | null) =>
    request<{ ok: true; garments: Garment[] }>(`/api/outfits/${id}/pack`, {
      method: "POST",
      body: JSON.stringify({ place_id, actor_id }),
    }),

  deleteOutfit: (id: string) =>
    request<{ ok: true }>(`/api/outfits/${id}`, { method: "DELETE" }),

  importBackup: (payload: unknown) =>
    request<BootstrapPayload>("/api/import", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  aiParseGarment: (body: { text?: string; photoDataUrl?: string | null }) =>
    request<{
      ok: true;
      parsed: {
        name?: string;
        category?: GarmentCategory;
        state?: GarmentState;
        color?: string;
        season?: GarmentSeason;
        owner_name?: string;
        place_hint?: string;
        note?: string;
      };
    }>("/api/ai/parse", { method: "POST", body: JSON.stringify(body) }),

  aiSuggestOutfit: (body: { owner_id?: string | null; occasion: string; weather: string }) =>
    request<{
      ok: true;
      outfit_name: string;
      garment_ids: string[];
      rationale: string;
    }>("/api/ai/suggest-outfit", { method: "POST", body: JSON.stringify(body) }),
};
