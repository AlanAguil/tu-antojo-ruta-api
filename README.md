# TuAntojo Ruta API

API REST ligera para la PWA `tu-antojo-ruta`. Usa Express y guarda las visitas en `data/visitas.json`.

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
| `DOMINIO` | Dominio de DuckDNS, lo usa Traefik en Docker |
| `ACME_EMAIL` | Correo para el certificado de Let's Encrypt |

## Docker

```bash
docker compose up -d --build
```

Levanta el API y Traefik, que publica el dominio de `DOMINIO` con HTTPS (Let's Encrypt) en los puertos 80 y 443. Las visitas quedan en el volumen `datos-visitas`.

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

Requiere un servidor con Docker y el dominio de DuckDNS apuntando a su IP, con los puertos 80 y 443 abiertos. La PWA se sirve por HTTPS en GitHub Pages, así que el API también debe usar HTTPS.
