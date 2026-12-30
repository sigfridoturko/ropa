import "dotenv/config";
import express from "express";
import path from "node:path";
import { GoogleGenAI, Type } from "@google/genai";
import { store, UPLOADS_DIR } from "./server/store.ts";

const app = express();
app.use(express.json({ limit: "12mb" }));

// Kick out cached v1 Workbox service workers and their precaches
app.get("/sw.js", (_req, res) => {
  const sw = `self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
`;
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Service-Worker-Allowed", "/");
  res.send(sw);
});

// Never let Safari reuse stale HTML or the service worker script
app.use((req, res, next) => {
  if (req.path === "/" || req.path === "/index.html" || req.path === "/sw.js") {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Serve uploaded garment photos with immutable caching
app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    maxAge: "365d",
    immutable: true,
  }),
);

// Single-roundtrip bootstrap endpoint for optimal loading latency
app.get("/api/bootstrap", (_req, res) => {
  res.json(store.getBootstrap());
});

// Users (Multi-user without authentication)
app.get("/api/users", (_req, res) => {
  res.json(store.listUsers());
});

app.post("/api/users", (req, res) => {
  try {
    const user = store.createUser(String(req.body?.name ?? ""), String(req.body?.color ?? "#2563EB"));
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error creando perfil" });
  }
});

app.patch("/api/users/:id", (req, res) => {
  try {
    const user = store.updateUser(req.params.id, {
      name: req.body?.name,
      color: req.body?.color,
    });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error actualizando perfil" });
  }
});

app.delete("/api/users/:id", (req, res) => {
  try {
    store.deleteUser(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error eliminando perfil" });
  }
});

// Places hierarchy
app.get("/api/places", (_req, res) => {
  res.json(store.listPlaces());
});

app.post("/api/places", (req, res) => {
  try {
    const place = store.createPlace({
      name: String(req.body?.name ?? ""),
      kind: req.body?.kind === "moveable" ? "moveable" : "fixed",
      parent_id: req.body?.parent_id ?? null,
    });
    res.status(201).json(place);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error creando lugar" });
  }
});

app.patch("/api/places/:id", (req, res) => {
  try {
    const place = store.updatePlace(req.params.id, {
      name: req.body?.name,
      kind: req.body?.kind,
      parent_id: req.body?.parent_id,
    });
    res.json(place);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error actualizando lugar" });
  }
});

app.post("/api/places/:id/move-contents", (req, res) => {
  try {
    const moved = store.movePlaceContents(req.params.id, req.body?.destination_id ?? null);
    res.json({ ok: true, moved });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error moviendo contenido" });
  }
});

app.delete("/api/places/:id", (req, res) => {
  store.deletePlace(req.params.id);
  res.json({ ok: true });
});

// Garments
app.get("/api/garments", (_req, res) => {
  res.json(store.listGarments());
});

// Backward compatibility with cached v1 PWA, which submits multipart/form-data
const MULTIPART_TEXT_FIELDS = new Set([
  "name",
  "note",
  "description",
  "owner_id",
  "place_id",
  "category",
  "state",
]);
const parseGarmentMultipartRaw = express.raw({ type: "multipart/form-data", limit: "20mb" });

function sniffImageMime(bytes: Buffer): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

const parseGarmentMultipartBody = (req: express.Request, res: express.Response, next: express.NextFunction): void => {
  if (!req.is("multipart/form-data")) {
    next();
    return;
  }
  const badRequest = () => res.status(400).json({ error: "No se pudo leer la imagen o el formulario." });
  parseGarmentMultipartRaw(req, res, (err) => {
    if (err) {
      badRequest();
      return;
    }
    void (async () => {
      try {
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const contentType = req.headers["content-type"];
        const request = new Request("http://localhost/api/garments", {
          method: "POST",
          headers: { "Content-Type": Array.isArray(contentType) ? contentType[0] : contentType || "multipart/form-data" },
          body: rawBody as unknown as BodyInit,
        });
        const form = await request.formData();
        const parsed: Record<string, unknown> = {};
        for (const [key, value] of form.entries()) {
          if (typeof value === "string") {
            if (MULTIPART_TEXT_FIELDS.has(key)) parsed[key] = value;
          } else if (key === "photo" && value.size > 0) {
            const bytes = Buffer.from(await value.arrayBuffer());
            const mime = sniffImageMime(bytes);
            if (!mime) {
              res.status(400).json({ error: "Formato de imagen no compatible (usá JPG, PNG o WebP)" });
              return;
            }
            parsed.photoDataUrl = `data:${mime};base64,${bytes.toString("base64")}`;
          }
        }
        req.body = parsed;
        next();
      } catch {
        badRequest();
      }
    })();
  });
};

app.post("/api/garments", parseGarmentMultipartBody, (req, res) => {
  try {
    const garment = store.createGarment(req.body ?? {});
    res.status(201).json(garment);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error guardando prenda" });
  }
});

app.patch("/api/garments/:id", (req, res) => {
  try {
    const { actor_id, ...patch } = req.body ?? {};
    const garment = store.updateGarment(req.params.id, patch, actor_id);
    res.json(garment);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error actualizando prenda" });
  }
});

app.post("/api/garments/:id/worn", (req, res) => {
  try {
    const garment = store.markWorn(req.params.id, req.body?.actor_id);
    res.json(garment);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error registrando uso" });
  }
});

app.post("/api/garments/batch", (req, res) => {
  try {
    const { ids, patch, actor_id } = req.body ?? {};
    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: "Seleccioná al menos una prenda" });
      return;
    }
    const updated = store.batchUpdate(ids, patch ?? {}, actor_id);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error en acción masiva" });
  }
});

app.delete("/api/garments/:id", (req, res) => {
  store.deleteGarment(req.params.id, req.query.actor_id ? String(req.query.actor_id) : null);
  res.json({ ok: true });
});

// Outfits
app.get("/api/outfits", (_req, res) => {
  res.json(store.listOutfits());
});

app.post("/api/outfits", (req, res) => {
  try {
    const outfit = store.createOutfit(req.body ?? {});
    res.status(201).json(outfit);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error creando conjunto" });
  }
});

app.post("/api/outfits/:id/wear", (req, res) => {
  try {
    const garments = store.wearOutfit(req.params.id, req.body?.actor_id);
    res.json({ ok: true, garments });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error usando conjunto" });
  }
});

app.post("/api/outfits/:id/pack", (req, res) => {
  try {
    const garments = store.packOutfit(req.params.id, req.body?.place_id ?? null, req.body?.actor_id);
    res.json({ ok: true, garments });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error empacando conjunto" });
  }
});

app.delete("/api/outfits/:id", (req, res) => {
  store.deleteOutfit(req.params.id);
  res.json({ ok: true });
});

// Backup export / import
app.get("/api/export", (_req, res) => {
  const backup = store.exportBackup();
  res.setHeader("Content-Disposition", `attachment; filename="ropa-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(backup);
});

app.post("/api/import", (req, res) => {
  try {
    const payload = store.importBackup(req.body ?? {});
    res.json(payload);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error importando respaldo" });
  }
});

// Gemini AI: Multimodal garment autofill from text and/or photo
app.post("/api/ai/parse", async (req, res) => {
  const text = String(req.body?.text ?? "").trim();
  const photoDataUrl = typeof req.body?.photoDataUrl === "string" ? req.body.photoDataUrl : null;

  if (!text && !photoDataUrl) {
    res.status(400).json({ error: "Ingresá una descripción o subí una foto para analizar." });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: "Falta configurar GEMINI_API_KEY en Settings > Secrets para usar el asistente.",
    });
    return;
  }

  try {
    const users = store.listUsers().map((u) => u.name);
    const places = store.listPlaces().map((p) => p.path);

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (photoDataUrl) {
      const m = photoDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (m) {
        parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
      }
    }

    parts.push({
      text: `Sos un asistente de organización de armario doméstico en español.
Analizá la foto (si hay) y/o la descripción de la prenda para extraer los campos estructurados.
Personas disponibles: ${users.join(", ")}.
Lugares disponibles: ${places.join(", ")}.
Descripción del usuario: ${text || "(Solo imagen adjunta)"}`,
    });

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Nombre corto y claro de la prenda en español" },
            category: {
              type: Type.STRING,
              description: "Una de: top, bottom, dress, outerwear, shoes, accessory",
            },
            state: {
              type: Type.STRING,
              description: "Una de: clean, probablyDirty, dirty, washing, dryCleaner, lent",
            },
            color: { type: Type.STRING, description: "Color principal en español" },
            season: {
              type: Type.STRING,
              description: "Una de: all, spring_summer, autumn_winter",
            },
            owner_name: { type: Type.STRING, description: "Nombre de la persona si se menciona, si no vacío" },
            place_hint: { type: Type.STRING, description: "Lugar más probable de la lista si se menciona, si no vacío" },
            note: { type: Type.STRING, description: "Marca, tela o detalle breve útil" },
          },
        },
      },
    });

    const raw = (response.text ?? "{}").trim();
    const parsed = JSON.parse(raw);
    res.json({ ok: true, parsed });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : "No se pudo analizar la prenda con Gemini.",
    });
  }
});

// Gemini AI: Outfit suggestion strictly from clean available garments
app.post("/api/ai/suggest-outfit", async (req, res) => {
  const ownerId = req.body?.owner_id ? String(req.body.owner_id) : null;
  const occasion = String(req.body?.occasion ?? "Casual").trim();
  const weather = String(req.body?.weather ?? "Templado").trim();

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: "Falta configurar GEMINI_API_KEY en Settings > Secrets para generar sugerencias.",
    });
    return;
  }

  const allGarments = store.listGarments();
  const candidates = allGarments.filter(
    (g) => g.state === "clean" && (!ownerId || g.owner_id === ownerId || g.owner_id === null),
  );

  if (candidates.length < 2) {
    res.status(400).json({
      error: "Necesitás al menos 2 prendas limpias disponibles para armar una sugerencia.",
    });
    return;
  }

  try {
    const compactList = candidates.map((g) => ({
      id: g.id,
      name: g.name,
      category: g.category,
      color: g.color,
      season: g.season,
      place: g.place_path,
      owner: g.owner_name ?? "Compartida",
    }));

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: `Armá un conjunto coherente eligiendo SOLO entre estas prendas limpias disponibles.
Ocasión: ${occasion}. Clima: ${weather}.
Prendas disponibles (JSON): ${JSON.stringify(compactList)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            outfit_name: { type: Type.STRING, description: "Título breve del look sugerido" },
            garment_ids: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "IDs exactos de las prendas elegidas",
            },
            rationale: {
              type: Type.STRING,
              description: "Explicación breve en español de por qué combinan bien para el clima y ocasión",
            },
          },
        },
      },
    });

    const raw = (response.text ?? "{}").trim();
    const parsed = JSON.parse(raw);
    const validIds = new Set(candidates.map((c) => c.id));
    const filteredIds = Array.isArray(parsed.garment_ids)
      ? parsed.garment_ids.filter((id: string) => validIds.has(id))
      : [];

    res.json({
      ok: true,
      outfit_name: String(parsed.outfit_name || `Look ${occasion}`),
      garment_ids: filteredIds,
      rationale: String(parsed.rationale || ""),
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : "No se pudo generar la sugerencia.",
    });
  }
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Ropa server running at http://0.0.0.0:${port}`);
  });
}

void startServer();
