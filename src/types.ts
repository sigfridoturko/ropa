export type PlaceKind = "fixed" | "moveable";

export type GarmentCategory =
  | "top"
  | "bottom"
  | "dress"
  | "outerwear"
  | "shoes"
  | "accessory";

export type GarmentState =
  | "clean"
  | "probablyDirty"
  | "dirty"
  | "washing"
  | "dryCleaner"
  | "lent";

export type GarmentSeason = "all" | "spring_summer" | "autumn_winter";

export type EventKind =
  | "created"
  | "moved"
  | "worn"
  | "washed"
  | "state_changed"
  | "deleted"
  | "outfit_worn";

export interface UserProfile {
  id: string;
  name: string;
  color: string;
  created_at: number;
}

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  parent_id: string | null;
  path: string;
  created_at: number;
  updated_at: number;
}

export interface Garment {
  id: string;
  name: string;
  category: GarmentCategory;
  state: GarmentState;
  note: string;
  description: string;
  color: string;
  season: GarmentSeason;
  favorite: boolean;
  owner_id: string | null;
  owner_name: string | null;
  place_id: string | null;
  place_name: string | null;
  place_path: string;
  image_path: string | null;
  wears_since_wash: number;
  wears_before_wash: number;
  last_worn_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface Outfit {
  id: string;
  name: string;
  occasion: string;
  owner_id: string | null;
  garment_ids: string[];
  notes: string;
  created_at: number;
  updated_at: number;
}

export interface EventRecord {
  id: string;
  garment_id: string | null;
  garment_name: string | null;
  actor_id: string | null;
  actor_name: string | null;
  kind: EventKind;
  at: number;
  from_place_name: string | null;
  to_place_name: string | null;
  note: string | null;
}

export interface WardrobeStats {
  totalGarments: number;
  cleanCount: number;
  laundryCount: number;
  events7d: number;
  byOwner: Array<{ id: string | null; name: string; count: number; clean: number; laundry: number }>;
  byPlace: Array<{ id: string | null; name: string; count: number }>;
  byState: Array<{ name: GarmentState; count: number }>;
  byCategory: Array<{ name: GarmentCategory; count: number }>;
  mostWorn: Array<{ id: string; name: string; owner_name: string | null; wears_since_wash: number }>;
}

export interface BootstrapPayload {
  users: UserProfile[];
  places: Place[];
  garments: Garment[];
  outfits: Outfit[];
  events: EventRecord[];
  stats: WardrobeStats;
}

export const CATEGORY_LABELS: Record<GarmentCategory, string> = {
  top: "Parte superior",
  bottom: "Pantalón / Falda",
  dress: "Vestido / Mono",
  outerwear: "Abrigo / Chaqueta",
  shoes: "Calzado",
  accessory: "Accesorios",
};

export const STATE_LABELS: Record<GarmentState, string> = {
  clean: "Limpia",
  probablyDirty: "Por revisar",
  dirty: "Sucia",
  washing: "Lavando",
  dryCleaner: "Tintorería",
  lent: "Prestada",
};

export const SEASON_LABELS: Record<GarmentSeason, string> = {
  all: "Todo el año",
  spring_summer: "Primavera / Verano",
  autumn_winter: "Otoño / Invierno",
};

export const USER_COLOR_PALETTE = [
  "#2563EB", // Cobalt
  "#0D9488", // Teal
  "#7C3AED", // Violet
  "#D97706", // Amber
  "#DC2626", // Crimson
  "#059669", // Emerald
];
