import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  BootstrapPayload,
  EventKind,
  EventRecord,
  Garment,
  GarmentCategory,
  GarmentSeason,
  GarmentState,
  Outfit,
  Place,
  PlaceKind,
  UserProfile,
  WardrobeStats,
} from "../src/types.ts";

interface StoredPlace {
  id: string;
  name: string;
  kind: PlaceKind;
  parent_id: string | null;
  created_at: number;
  updated_at: number;
}

interface StoredGarment {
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
  place_id: string | null;
  image_path: string | null;
  wears_since_wash: number;
  wears_before_wash: number;
  last_worn_at: number | null;
  created_at: number;
  updated_at: number;
}

interface DatabaseSchema {
  version: number;
  users: UserProfile[];
  places: StoredPlace[];
  garments: StoredGarment[];
  outfits: Outfit[];
  events: EventRecord[];
}

const DATA_DIR = process.env.ROPA_DATA_DIR || path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "ropa-db.json");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function now(): number {
  return Date.now();
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function createSeedDatabase(): DatabaseSchema {
  const t = now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const users: UserProfile[] = [
    { id: "alex", name: "Alex", color: "#2563EB", created_at: t - 30 * day },
    { id: "paola", name: "Paola", color: "#0D9488", created_at: t - 30 * day },
  ];

  const places: StoredPlace[] = [
    { id: "home", name: "Casa", kind: "fixed", parent_id: null, created_at: t - 30 * day, updated_at: t - 30 * day },
    { id: "closet-main", name: "Armario principal", kind: "fixed", parent_id: "home", created_at: t - 29 * day, updated_at: t - 29 * day },
    { id: "drawer-2", name: "Segundo cajón", kind: "fixed", parent_id: "home", created_at: t - 29 * day, updated_at: t - 29 * day },
    { id: "shoe-rack", name: "Zapatero entrada", kind: "fixed", parent_id: "home", created_at: t - 28 * day, updated_at: t - 28 * day },
    { id: "second-home", name: "Segunda residencia", kind: "fixed", parent_id: null, created_at: t - 25 * day, updated_at: t - 25 * day },
    { id: "backpack", name: "Mochila", kind: "moveable", parent_id: "home", created_at: t - 20 * day, updated_at: t - 2 * day },
    { id: "suitcase-small", name: "Maleta pequeña", kind: "moveable", parent_id: "home", created_at: t - 15 * day, updated_at: t - 4 * day },
  ];

  const garments: StoredGarment[] = [
    {
      id: "g_linen_shirt",
      name: "Camisa de lino blanca",
      category: "top",
      state: "clean",
      note: "Massimo Dutti · Planchar en húmedo",
      description: "Camisa manga larga de lino blanco con dos bolsillos frontales.",
      color: "Blanco",
      season: "spring_summer",
      favorite: true,
      owner_id: "alex",
      place_id: "closet-main",
      image_path: "/src/assets/images/garment_linen_shirt_1796925376622.jpg",
      wears_since_wash: 0,
      wears_before_wash: 1,
      last_worn_at: t - 6 * day,
      created_at: t - 20 * day,
      updated_at: t - 2 * day,
    },
    {
      id: "g_selvedge_jeans",
      name: "Vaqueros selvedge índigo",
      category: "bottom",
      state: "clean",
      note: "Levi's Made & Crafted · Lavar cada 4 usos",
      description: "Denim rígido corte recto azul oscuro.",
      color: "Índigo",
      season: "all",
      favorite: true,
      owner_id: "alex",
      place_id: "drawer-2",
      image_path: "/src/assets/images/garment_selvedge_jeans_1796925377377.jpg",
      wears_since_wash: 2,
      wears_before_wash: 4,
      last_worn_at: t - 2 * day,
      created_at: t - 19 * day,
      updated_at: t - 2 * day,
    },
    {
      id: "g_wool_blazer",
      name: "Blazer lana gris carbón",
      category: "outerwear",
      state: "clean",
      note: "COS · Solo limpieza en seco",
      description: "Americana estructurada de lana fría, ideal oficina y cenas.",
      color: "Gris carbón",
      season: "autumn_winter",
      favorite: true,
      owner_id: "paola",
      place_id: "closet-main",
      image_path: "/src/assets/images/garment_wool_blazer_1796925377491.jpg",
      wears_since_wash: 1,
      wears_before_wash: 5,
      last_worn_at: t - 5 * day,
      created_at: t - 18 * day,
      updated_at: t - 3 * day,
    },
    {
      id: "g_olive_parka",
      name: "Sobrecamisa algodón oliva",
      category: "outerwear",
      state: "clean",
      note: "Uniqlo U · Bolsillo interior con cierre",
      description: "Chaqueta ligera verde oliva de sarga resistente para escapadas.",
      color: "Verde oliva",
      season: "all",
      favorite: false,
      owner_id: "paola",
      place_id: "backpack",
      image_path: "/src/assets/images/garment_olive_parka_1796925377987.jpg",
      wears_since_wash: 1,
      wears_before_wash: 4,
      last_worn_at: t - 3 * day,
      created_at: t - 16 * day,
      updated_at: t - 1 * day,
    },
    {
      id: "g_leather_sneakers",
      name: "Zapatillas piel blancas",
      category: "shoes",
      state: "clean",
      note: "Common Projects · Horma cedro puesta",
      description: "Zapatillas bajas minimalistas de cuero blanco.",
      color: "Blanco",
      season: "all",
      favorite: true,
      owner_id: "alex",
      place_id: "shoe-rack",
      image_path: "/src/assets/images/garment_leather_sneakers_1796925379161.jpg",
      wears_since_wash: 3,
      wears_before_wash: 10,
      last_worn_at: t - 1 * day,
      created_at: t - 15 * day,
      updated_at: t - 1 * day,
    },
    {
      id: "g_merino_knit",
      name: "Jersey merino negro cuello alto",
      category: "top",
      state: "dirty",
      note: "Lavar en ciclo lana 30°C",
      description: "Punto fino de lana merino negra, muy versátil.",
      color: "Negro",
      season: "autumn_winter",
      favorite: false,
      owner_id: "paola",
      place_id: "home",
      image_path: null,
      wears_since_wash: 2,
      wears_before_wash: 2,
      last_worn_at: t - 10 * hour,
      created_at: t - 14 * day,
      updated_at: t - 10 * hour,
    },
    {
      id: "g_silk_dress",
      name: "Vestido midi satinado azul noche",
      category: "dress",
      state: "clean",
      note: "Zara Studio · Funda transpirable",
      description: "Vestido fluido para eventos nocturnos.",
      color: "Azul marino",
      season: "all",
      favorite: true,
      owner_id: "paola",
      place_id: "suitcase-small",
      image_path: null,
      wears_since_wash: 0,
      wears_before_wash: 1,
      last_worn_at: t - 12 * day,
      created_at: t - 12 * day,
      updated_at: t - 4 * day,
    },
    {
      id: "g_chinos_sand",
      name: "Pantalón chino beige arena",
      category: "bottom",
      state: "washing",
      note: "Dockers · Secado al aire",
      description: "Pantalón chino corte slim en algodón orgánico.",
      color: "Beige",
      season: "spring_summer",
      favorite: false,
      owner_id: "alex",
      place_id: "home",
      image_path: null,
      wears_since_wash: 2,
      wears_before_wash: 2,
      last_worn_at: t - 1 * day,
      created_at: t - 10 * day,
      updated_at: t - 4 * hour,
    },
    {
      id: "g_wool_scarf",
      name: "Bufanda cachemir espiga",
      category: "accessory",
      state: "clean",
      note: "En cajón superior o compartida",
      description: "Bufanda suave gris jaspeado.",
      color: "Gris",
      season: "autumn_winter",
      favorite: false,
      owner_id: "paola",
      place_id: "second-home",
      image_path: null,
      wears_since_wash: 1,
      wears_before_wash: 8,
      last_worn_at: t - 7 * day,
      created_at: t - 9 * day,
      updated_at: t - 7 * day,
    },
    {
      id: "g_cotton_tee",
      name: "Camiseta algodón grueso marfil",
      category: "top",
      state: "probablyDirty",
      note: "Usada ayer tarde, revisar cuello",
      description: "Camiseta básica 240gsm corte relajado.",
      color: "Marfil",
      season: "all",
      favorite: false,
      owner_id: "alex",
      place_id: "backpack",
      image_path: null,
      wears_since_wash: 1,
      wears_before_wash: 1,
      last_worn_at: t - 18 * hour,
      created_at: t - 8 * day,
      updated_at: t - 18 * hour,
    },
  ];

  const outfits: Outfit[] = [
    {
      id: "outfit_smart_casual",
      name: "Oficina relajada",
      occasion: "Trabajo",
      owner_id: "alex",
      garment_ids: ["g_linen_shirt", "g_selvedge_jeans", "g_leather_sneakers"],
      notes: "Combinación cómoda y prolija para reuniones.",
      created_at: t - 7 * day,
      updated_at: t - 2 * day,
    },
    {
      id: "outfit_weekend",
      name: "Escapada de fin de semana",
      occasion: "Viaje",
      owner_id: "paola",
      garment_ids: ["g_wool_blazer", "g_olive_parka", "g_silk_dress"],
      notes: "Capas ligeras para tarde y cena.",
      created_at: t - 5 * day,
      updated_at: t - 1 * day,
    },
  ];

  const events: EventRecord[] = [
    {
      id: makeId("ev"),
      garment_id: "g_cotton_tee",
      garment_name: "Camiseta algodón grueso marfil",
      actor_id: "alex",
      actor_name: "Alex",
      kind: "worn",
      at: t - 18 * hour,
      from_place_name: null,
      to_place_name: null,
      note: "Marcada como usada (1 uso)",
    },
    {
      id: makeId("ev"),
      garment_id: "g_chinos_sand",
      garment_name: "Pantalón chino beige arena",
      actor_id: "alex",
      actor_name: "Alex",
      kind: "state_changed",
      at: t - 4 * hour,
      from_place_name: null,
      to_place_name: null,
      note: "Pasó a Lavando",
    },
    {
      id: makeId("ev"),
      garment_id: "g_olive_parka",
      garment_name: "Sobrecamisa algodón oliva",
      actor_id: "paola",
      actor_name: "Paola",
      kind: "moved",
      at: t - 1 * day,
      from_place_name: "Casa / Armario principal",
      to_place_name: "Casa / Mochila",
      note: "Guardada para el viaje",
    },
  ];

  return {
    version: 2,
    users,
    places,
    garments,
    outfits,
    events,
  };
}

class WardrobeStore {
  private db: DatabaseSchema;

  constructor() {
    ensureDirs();
    this.db = this.loadFromDisk();
  }

  private loadFromDisk(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, "utf8");
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.places) && Array.isArray(parsed.garments)) {
          return {
            version: parsed.version ?? 2,
            users: parsed.users,
            places: parsed.places,
            garments: parsed.garments,
            outfits: Array.isArray(parsed.outfits) ? parsed.outfits : [],
            events: Array.isArray(parsed.events) ? parsed.events : [],
          };
        }
      } catch {
        // Fallback to clean seed if corrupted
      }
    }
    const seeded = createSeedDatabase();
    this.saveToDisk(seeded);
    return seeded;
  }

  private saveToDisk(data: DatabaseSchema = this.db): void {
    ensureDirs();
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, DB_FILE);
  }

  private computePlacePath(placeId: string | null): string {
    if (!placeId) return "Sin lugar";
    const byId = new Map(this.db.places.map((p) => [p.id, p]));
    const parts: string[] = [];
    const seen = new Set<string>();
    let current: string | null = placeId;
    while (current && !seen.has(current)) {
      seen.add(current);
      const p = byId.get(current);
      if (!p) break;
      parts.unshift(p.name);
      current = p.parent_id;
    }
    return parts.join(" / ") || "Sin lugar";
  }

  private enrichPlace(p: StoredPlace): Place {
    return {
      ...p,
      path: this.computePlacePath(p.id),
    };
  }

  private enrichGarment(g: StoredGarment): Garment {
    const owner = g.owner_id ? this.db.users.find((u) => u.id === g.owner_id) ?? null : null;
    const place = g.place_id ? this.db.places.find((p) => p.id === g.place_id) ?? null : null;
    return {
      ...g,
      owner_name: owner?.name ?? null,
      place_name: place?.name ?? null,
      place_path: this.computePlacePath(g.place_id),
    };
  }

  private recordEvent(input: {
    garment_id?: string | null;
    garment_name?: string | null;
    actor_id?: string | null;
    kind: EventKind;
    from_place_name?: string | null;
    to_place_name?: string | null;
    note?: string | null;
  }): void {
    const actor = input.actor_id ? this.db.users.find((u) => u.id === input.actor_id) ?? null : null;
    const ev: EventRecord = {
      id: makeId("ev"),
      garment_id: input.garment_id ?? null,
      garment_name: input.garment_name ?? null,
      actor_id: actor?.id ?? input.actor_id ?? null,
      actor_name: actor?.name ?? null,
      kind: input.kind,
      at: now(),
      from_place_name: input.from_place_name ?? null,
      to_place_name: input.to_place_name ?? null,
      note: input.note ?? null,
    };
    this.db.events.unshift(ev);
    if (this.db.events.length > 250) {
      this.db.events = this.db.events.slice(0, 250);
    }
  }

  saveBase64Image(dataUrl: string): string {
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
    if (!match) {
      throw new Error("Formato de imagen inválido");
    }
    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const buffer = Buffer.from(match[2], "base64");
    const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    ensureDirs();
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    return `/uploads/${filename}`;
  }

  listUsers(): UserProfile[] {
    return [...this.db.users];
  }

  createUser(name: string, color: string): UserProfile {
    const cleanName = name.trim();
    if (!cleanName) throw new Error("El nombre es obligatorio");
    const exists = this.db.users.some((u) => u.name.toLowerCase() === cleanName.toLowerCase());
    if (exists) throw new Error("Ya existe una persona con ese nombre");
    const user: UserProfile = {
      id: makeId("u"),
      name: cleanName,
      color: color || "#2563EB",
      created_at: now(),
    };
    this.db.users.push(user);
    this.saveToDisk();
    return user;
  }

  updateUser(id: string, patch: { name?: string; color?: string }): UserProfile {
    const user = this.db.users.find((u) => u.id === id);
    if (!user) throw new Error("Usuario no encontrado");
    if (patch.name !== undefined) {
      const cleanName = patch.name.trim();
      if (!cleanName) throw new Error("El nombre no puede estar vacío");
      user.name = cleanName;
    }
    if (patch.color !== undefined && patch.color.trim()) {
      user.color = patch.color.trim();
    }
    this.saveToDisk();
    return user;
  }

  deleteUser(id: string): void {
    if (this.db.users.length <= 1) {
      throw new Error("Debe quedar al menos un perfil activo");
    }
    this.db.users = this.db.users.filter((u) => u.id !== id);
    for (const g of this.db.garments) {
      if (g.owner_id === id) g.owner_id = null;
    }
    for (const o of this.db.outfits) {
      if (o.owner_id === id) o.owner_id = null;
    }
    this.saveToDisk();
  }

  listPlaces(): Place[] {
    return this.db.places
      .map((p) => this.enrichPlace(p))
      .sort((a, b) => a.path.localeCompare(b.path, "es"));
  }

  createPlace(input: { name: string; kind: PlaceKind; parent_id: string | null }): Place {
    const cleanName = input.name.trim();
    if (!cleanName) throw new Error("El nombre del lugar es obligatorio");
    const parentId = input.parent_id || null;
    const t = now();
    const place: StoredPlace = {
      id: makeId("pl"),
      name: cleanName,
      kind: input.kind === "moveable" ? "moveable" : "fixed",
      parent_id: parentId,
      created_at: t,
      updated_at: t,
    };
    this.db.places.push(place);
    this.saveToDisk();
    return this.enrichPlace(place);
  }

  updatePlace(id: string, patch: { name?: string; kind?: PlaceKind; parent_id?: string | null }): Place {
    const place = this.db.places.find((p) => p.id === id);
    if (!place) throw new Error("Lugar no encontrado");
    if (patch.name !== undefined && patch.name.trim()) place.name = patch.name.trim();
    if (patch.kind !== undefined) place.kind = patch.kind;
    if (patch.parent_id !== undefined) {
      if (patch.parent_id === id) throw new Error("Un lugar no puede estar dentro de sí mismo");
      // Prevent cycle
      const descendants = this.collectDescendantIds(id);
      if (patch.parent_id && descendants.has(patch.parent_id)) {
        throw new Error("No podés mover un contenedor dentro de uno de sus sublugares");
      }
      place.parent_id = patch.parent_id || null;
    }
    place.updated_at = now();
    this.saveToDisk();
    return this.enrichPlace(place);
  }

  movePlaceContents(sourceId: string, destinationId: string | null): number {
    const ids = this.collectDescendantIds(sourceId);
    if (destinationId && ids.has(destinationId)) {
      throw new Error("El destino no puede estar dentro del origen");
    }
    const toPath = this.computePlacePath(destinationId);
    let movedCount = 0;
    for (const g of this.db.garments) {
      if (g.place_id && ids.has(g.place_id)) {
        const fromPath = this.computePlacePath(g.place_id);
        g.place_id = destinationId;
        g.updated_at = now();
        movedCount++;
        this.recordEvent({
          garment_id: g.id,
          garment_name: g.name,
          actor_id: g.owner_id,
          kind: "moved",
          from_place_name: fromPath,
          to_place_name: toPath,
          note: "Movimiento masivo de lugar",
        });
      }
    }
    this.saveToDisk();
    return movedCount;
  }

  deletePlace(id: string): void {
    const target = this.db.places.find((p) => p.id === id);
    if (!target) return;
    for (const p of this.db.places) {
      if (p.parent_id === id) p.parent_id = target.parent_id;
    }
    for (const g of this.db.garments) {
      if (g.place_id === id) g.place_id = target.parent_id;
    }
    this.db.places = this.db.places.filter((p) => p.id !== id);
    this.saveToDisk();
  }

  private collectDescendantIds(placeId: string): Set<string> {
    const result = new Set<string>([placeId]);
    const queue = [placeId];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const p of this.db.places) {
        if (p.parent_id === cur && !result.has(p.id)) {
          result.add(p.id);
          queue.push(p.id);
        }
      }
    }
    return result;
  }

  listGarments(): Garment[] {
    return this.db.garments
      .map((g) => this.enrichGarment(g))
      .sort((a, b) => b.updated_at - a.updated_at);
  }

  createGarment(input: {
    name: string;
    category?: GarmentCategory;
    state?: GarmentState;
    note?: string;
    description?: string;
    color?: string;
    season?: GarmentSeason;
    favorite?: boolean;
    owner_id?: string | null;
    place_id?: string | null;
    wears_before_wash?: number;
    photoDataUrl?: string | null;
  }): Garment {
    const cleanName = String(input.name ?? "").trim();
    if (!cleanName) throw new Error("El nombre de la prenda es obligatorio");
    const t = now();
    let imagePath: string | null = null;
    if (input.photoDataUrl) {
      imagePath = this.saveBase64Image(input.photoDataUrl);
    }
    const garment: StoredGarment = {
      id: makeId("g"),
      name: cleanName,
      category: input.category ?? "top",
      state: input.state ?? "clean",
      note: (input.note ?? "").trim(),
      description: (input.description ?? "").trim(),
      color: (input.color ?? "").trim(),
      season: input.season ?? "all",
      favorite: Boolean(input.favorite),
      owner_id: input.owner_id || null,
      place_id: input.place_id || null,
      image_path: imagePath,
      wears_since_wash: 0,
      wears_before_wash: Math.max(1, Number(input.wears_before_wash) || 1),
      last_worn_at: null,
      created_at: t,
      updated_at: t,
    };
    this.db.garments.unshift(garment);
    this.recordEvent({
      garment_id: garment.id,
      garment_name: garment.name,
      actor_id: garment.owner_id,
      kind: "created",
      to_place_name: this.computePlacePath(garment.place_id),
      note: garment.note || null,
    });
    this.saveToDisk();
    return this.enrichGarment(garment);
  }

  updateGarment(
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
    actorId?: string | null,
  ): Garment {
    const g = this.db.garments.find((x) => x.id === id);
    if (!g) throw new Error("Prenda no encontrada");

    const prevPlaceId = g.place_id;
    const prevState = g.state;

    if (patch.name !== undefined && patch.name.trim()) g.name = patch.name.trim();
    if (patch.category !== undefined) g.category = patch.category;
    if (patch.note !== undefined) g.note = patch.note.trim();
    if (patch.description !== undefined) g.description = patch.description.trim();
    if (patch.color !== undefined) g.color = patch.color.trim();
    if (patch.season !== undefined) g.season = patch.season;
    if (patch.favorite !== undefined) g.favorite = Boolean(patch.favorite);
    if (patch.owner_id !== undefined) g.owner_id = patch.owner_id || null;
    if (patch.place_id !== undefined) g.place_id = patch.place_id || null;
    if (patch.wears_before_wash !== undefined) {
      g.wears_before_wash = Math.max(1, Number(patch.wears_before_wash) || 1);
    }
    if (patch.photoDataUrl !== undefined) {
      g.image_path = patch.photoDataUrl ? this.saveBase64Image(patch.photoDataUrl) : null;
    }
    if (patch.state !== undefined) {
      g.state = patch.state;
      if (patch.state === "clean") {
        g.wears_since_wash = 0;
      }
    }
    g.updated_at = now();

    if (patch.place_id !== undefined && patch.place_id !== prevPlaceId) {
      this.recordEvent({
        garment_id: g.id,
        garment_name: g.name,
        actor_id: actorId ?? g.owner_id,
        kind: "moved",
        from_place_name: this.computePlacePath(prevPlaceId),
        to_place_name: this.computePlacePath(g.place_id),
      });
    }

    if (patch.state !== undefined && patch.state !== prevState) {
      this.recordEvent({
        garment_id: g.id,
        garment_name: g.name,
        actor_id: actorId ?? g.owner_id,
        kind: patch.state === "clean" ? "washed" : "state_changed",
        note: `Estado: ${patch.state}`,
      });
    }

    this.saveToDisk();
    return this.enrichGarment(g);
  }

  markWorn(id: string, actorId?: string | null): Garment {
    const g = this.db.garments.find((x) => x.id === id);
    if (!g) throw new Error("Prenda no encontrada");
    const t = now();
    g.wears_since_wash += 1;
    g.last_worn_at = t;
    if (g.state === "clean" && g.wears_since_wash >= g.wears_before_wash) {
      g.state = g.wears_before_wash === 1 ? "probablyDirty" : "probablyDirty";
    }
    g.updated_at = t;
    this.recordEvent({
      garment_id: g.id,
      garment_name: g.name,
      actor_id: actorId ?? g.owner_id,
      kind: "worn",
      note: `${g.wears_since_wash} ${g.wears_since_wash === 1 ? "uso" : "usos"} desde el último lavado`,
    });
    this.saveToDisk();
    return this.enrichGarment(g);
  }

  batchUpdate(
    ids: string[],
    patch: { state?: GarmentState; place_id?: string | null; owner_id?: string | null },
    actorId?: string | null,
  ): Garment[] {
    const updated: Garment[] = [];
    for (const id of ids) {
      const exists = this.db.garments.find((g) => g.id === id);
      if (!exists) continue;
      updated.push(this.updateGarment(id, patch, actorId));
    }
    return updated;
  }

  deleteGarment(id: string, actorId?: string | null): void {
    const g = this.db.garments.find((x) => x.id === id);
    if (!g) return;
    this.recordEvent({
      garment_id: g.id,
      garment_name: g.name,
      actor_id: actorId ?? g.owner_id,
      kind: "deleted",
      note: g.name,
    });
    this.db.garments = this.db.garments.filter((x) => x.id !== id);
    for (const o of this.db.outfits) {
      o.garment_ids = o.garment_ids.filter((gid) => gid !== id);
    }
    this.saveToDisk();
  }

  listOutfits(): Outfit[] {
    return [...this.db.outfits].sort((a, b) => b.updated_at - a.updated_at);
  }

  createOutfit(input: {
    name: string;
    occasion?: string;
    owner_id?: string | null;
    garment_ids: string[];
    notes?: string;
  }): Outfit {
    const cleanName = input.name.trim();
    if (!cleanName) throw new Error("El nombre del conjunto es obligatorio");
    const t = now();
    const outfit: Outfit = {
      id: makeId("out"),
      name: cleanName,
      occasion: (input.occasion ?? "Casual").trim(),
      owner_id: input.owner_id || null,
      garment_ids: Array.from(new Set(input.garment_ids)),
      notes: (input.notes ?? "").trim(),
      created_at: t,
      updated_at: t,
    };
    this.db.outfits.unshift(outfit);
    this.saveToDisk();
    return outfit;
  }

  deleteOutfit(id: string): void {
    this.db.outfits = this.db.outfits.filter((o) => o.id !== id);
    this.saveToDisk();
  }

  wearOutfit(id: string, actorId?: string | null): Garment[] {
    const outfit = this.db.outfits.find((o) => o.id === id);
    if (!outfit) throw new Error("Conjunto no encontrado");
    const result: Garment[] = [];
    for (const gid of outfit.garment_ids) {
      const g = this.db.garments.find((x) => x.id === gid);
      if (g) result.push(this.markWorn(gid, actorId ?? outfit.owner_id));
    }
    this.recordEvent({
      actor_id: actorId ?? outfit.owner_id,
      kind: "outfit_worn",
      note: `Conjunto usado: ${outfit.name}`,
    });
    this.saveToDisk();
    return result;
  }

  packOutfit(id: string, placeId: string | null, actorId?: string | null): Garment[] {
    const outfit = this.db.outfits.find((o) => o.id === id);
    if (!outfit) throw new Error("Conjunto no encontrado");
    return this.batchUpdate(outfit.garment_ids, { place_id: placeId }, actorId ?? outfit.owner_id);
  }

  computeStats(): WardrobeStats {
    const totalGarments = this.db.garments.length;
    const cleanCount = this.db.garments.filter((g) => g.state === "clean").length;
    const laundryCount = this.db.garments.filter((g) =>
      ["dirty", "probablyDirty", "washing", "dryCleaner"].includes(g.state),
    ).length;

    const cutoff = now() - 7 * 24 * 3600 * 1000;
    const events7d = this.db.events.filter((e) => e.at >= cutoff).length;

    const byOwner: WardrobeStats["byOwner"] = this.db.users.map((u) => {
      const mine = this.db.garments.filter((g) => g.owner_id === u.id);
      return {
        id: u.id,
        name: u.name,
        count: mine.length,
        clean: mine.filter((g) => g.state === "clean").length,
        laundry: mine.filter((g) => ["dirty", "probablyDirty", "washing", "dryCleaner"].includes(g.state)).length,
      };
    });
    const unassigned = this.db.garments.filter((g) => !g.owner_id);
    if (unassigned.length > 0) {
      byOwner.push({
        id: null,
        name: "Compartido / Sin asignar",
        count: unassigned.length,
        clean: unassigned.filter((g) => g.state === "clean").length,
        laundry: unassigned.filter((g) => ["dirty", "probablyDirty", "washing", "dryCleaner"].includes(g.state)).length,
      });
    }

    const placeCounts = new Map<string | null, number>();
    for (const g of this.db.garments) {
      placeCounts.set(g.place_id, (placeCounts.get(g.place_id) ?? 0) + 1);
    }
    const byPlace = Array.from(placeCounts.entries())
      .map(([pid, count]) => ({
        id: pid,
        name: this.computePlacePath(pid),
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const stateMap = new Map<GarmentState, number>();
    for (const g of this.db.garments) {
      stateMap.set(g.state, (stateMap.get(g.state) ?? 0) + 1);
    }
    const byState = Array.from(stateMap.entries()).map(([name, count]) => ({ name, count }));

    const catMap = new Map<GarmentCategory, number>();
    for (const g of this.db.garments) {
      catMap.set(g.category, (catMap.get(g.category) ?? 0) + 1);
    }
    const byCategory = Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const mostWorn = [...this.db.garments]
      .sort((a, b) => b.wears_since_wash - a.wears_since_wash || b.updated_at - a.updated_at)
      .slice(0, 6)
      .map((g) => {
        const owner = g.owner_id ? this.db.users.find((u) => u.id === g.owner_id) : null;
        return {
          id: g.id,
          name: g.name,
          owner_name: owner?.name ?? null,
          wears_since_wash: g.wears_since_wash,
        };
      });

    return {
      totalGarments,
      cleanCount,
      laundryCount,
      events7d,
      byOwner,
      byPlace,
      byState,
      byCategory,
      mostWorn,
    };
  }

  getBootstrap(): BootstrapPayload {
    return {
      users: this.listUsers(),
      places: this.listPlaces(),
      garments: this.listGarments(),
      outfits: this.listOutfits(),
      events: [...this.db.events],
      stats: this.computeStats(),
    };
  }

  exportBackup() {
    return {
      exported_at: new Date().toISOString(),
      version: this.db.version,
      users: this.db.users,
      places: this.db.places,
      garments: this.db.garments,
      outfits: this.db.outfits,
      events: this.db.events,
    };
  }

  importBackup(payload: Partial<DatabaseSchema>): BootstrapPayload {
    if (!Array.isArray(payload.users) || !Array.isArray(payload.places) || !Array.isArray(payload.garments)) {
      throw new Error("El archivo de respaldo no tiene el formato esperado.");
    }
    this.db = {
      version: 2,
      users: payload.users.length > 0 ? payload.users : createSeedDatabase().users,
      places: payload.places,
      garments: payload.garments,
      outfits: Array.isArray(payload.outfits) ? payload.outfits : [],
      events: Array.isArray(payload.events) ? payload.events : [],
    };
    this.saveToDisk();
    return this.getBootstrap();
  }
}

export const store = new WardrobeStore();
