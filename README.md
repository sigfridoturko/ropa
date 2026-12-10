# Ropa

App para saber **qué ropa tenés y dónde está** (Casa, Segunda residencia, mochila, valija, cajones).

- Web: https://ropa.elchuloflaco.org
- Repo: https://github.com/sigfridoturko/ropa

## Qué trae (v2)

- Inventario con búsqueda, filtros, favoritos y vista por lugares.
- Alta de prenda con foto (cámara o galería) **reescalada en cliente** antes de subir.
- Descripción opcional + **autocompletado con IA (Gemini)** desde texto/foto.
- Lugares/contendedores jerárquicos (ej. Mochila/Maleta movibles entre Casa y Segunda residencia).
- Lavadero (marcar usada / limpia / lavar) y conjuntos (outfits).
- Perfiles (Alex/Paola) y estadísticas.
- Respaldo: export/import JSON + backup de DB/fotos en servidor.

## Stack

- Frontend: React + Vite + Tailwind
- Backend: Bun + Express (`server.ts`) con persistencia JSON en `data/ropa-db.json` y fotos en `data/uploads/`

## Estructura

```
ropa/
  src/            frontend
  server/         store (persistencia)
  server.ts       API + sirve frontend en producción
  scripts/        backup.sh
  docker-compose.yml
  nginx.conf
  data/           runtime (NO commitear): ropa-db.json, uploads/, backups/
```

## Correr local

```bash
bun install
bun run dev
# http://localhost:3000
```

## Producción (VPS)

```bash
# en /home/ubuntu/projects/ropa
docker compose up -d
```

La API sirve el frontend y los uploads. Nginx (contenedor `ropa-web`) hace proxy a `ropa-api:3000`.

## IA (Gemini)

Configurar en `/home/ubuntu/projects/ropa/.env` (no commitear):

```env
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash-lite
```

`gemini-3.5-flash-lite` es un modelo flash-lite de bajo costo, adecuado para extracción estructurada de prendas. Podés cambiar `GEMINI_MODEL` por otro flash-lite disponible en tu cuenta.

## Backup

```bash
./scripts/backup.sh /home/ubuntu/projects/ropa
```
