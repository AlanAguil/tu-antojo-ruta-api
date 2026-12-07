# TuAntojo Ruta API

API REST ligera para la PWA `tu-antojo-ruta`. Usa Express y guarda las visitas en `almacenamiento/visitas.json`.

## Uso

```bash
npm install
cp .env.example .env
npm run dev
```

Variables de `.env`:

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto del API (por defecto 3000) |
| `CORS_ORIGIN` | Origen permitido (por defecto `*`) |
| `LIMITE_CUERPO` | Tamaño máximo del JSON (por defecto `8mb`) |

## Docker

```bash
docker compose up -d --build
```

Levanta solo el API en el puerto 3000, dentro de la red externa `local_network`. El dominio y el HTTPS los resuelve el PaaS. Las visitas quedan en el volumen `datos_visitas`, montado en `almacenamiento/`. Los catálogos de `data/` se actualizan en cada despliegue.

## Rutas

Cada ruta responde con y sin el prefijo `/api` (`/api/productos` y `/productos`).

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/` o `/api` | Estado del servicio |
| GET | `/establecimientos` | Catálogo de tiendas |
| GET | `/productos` | Catálogo de productos |
| GET | `/visitas` | Visitas recibidas |
| POST | `/visitas` | Recibe una visita del Outbox |

### POST /visitas

Cuerpo JSON con `folioLocal` e `idTienda` obligatorios, más `fechaCreacion`, `pedido`, `observacionAnaquel` y `registroVisita`.

- `201`: visita nueva guardada.
- `200` con `duplicado: true`: el `folioLocal` ya existía, no se guarda otra vez.
- `400`: JSON inválido o faltan campos.

Todas las respuestas incluyen CORS abierto.

## Despliegue

El PaaS apunta el dominio de DuckDNS al contenedor (puerto 3000) y entrega HTTPS. La PWA se sirve por HTTPS en GitHub Pages, así que el API también debe usar HTTPS. Falta definir `CORS_ORIGIN` en el `.env` del PaaS con el origen de la PWA.
