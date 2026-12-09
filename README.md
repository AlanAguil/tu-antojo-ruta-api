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
| `PORT` | Puerto del API (3000 si no se define; `.env.example` y `docker-compose.yml` usan 4001) |
| `CORS_ORIGIN` | Origen permitido (por defecto `*`) |
| `LIMITE_CUERPO` | Tamaño máximo del JSON (por defecto `2mb`; una visita con foto pesa unos 150 KB) |

## Docker

```bash
docker compose up -d --build
```

Levanta solo el API en el puerto 4001 (lo fija `docker-compose.yml`), dentro de la red externa `local_network`. El dominio y el HTTPS los resuelve el PaaS. Las visitas quedan en el volumen `datos_visitas`, montado en `almacenamiento/`. Los catálogos de `data/` se actualizan en cada despliegue.

## Rutas

Cada ruta responde con y sin el prefijo `/api` (`/api/productos` y `/productos`).

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/` o `/api` | Estado del servicio |
| GET | `/establecimientos` | Catálogo de tiendas |
| GET | `/productos` | Catálogo de productos |
| GET | `/visitas` | Visitas recibidas, sin la foto (`observacionAnaquel.tieneFoto` indica si la traía) |
| POST | `/visitas` | Recibe una visita del Outbox |

### POST /visitas

Cuerpo JSON con `folioLocal` (texto de hasta 64 caracteres) e `idTienda` obligatorios, más `fechaCreacion`, `pedido`, `observacionAnaquel` y `registroVisita` (objetos o `null`).

- `201`: visita nueva guardada.
- `200` con `duplicado: true`: el `folioLocal` ya existía, no se guarda otra vez. Esto permite que la PWA reintente sin duplicar.
- `400`: JSON inválido, faltan campos, tipos incorrectos o la tienda no existe o no está activa.

Los POST se guardan en fila (una escritura a la vez) y el archivo se escribe primero como `visitas.json.tmp` y luego se renombra, para que una caída a mitad de la escritura no lo deje incompleto.

Todas las respuestas incluyen las cabeceras CORS con el origen de `CORS_ORIGIN`. La cabecera `X-Powered-By` está desactivada.

## Despliegue

El PaaS apunta el dominio de DuckDNS al contenedor (puerto 4001) y entrega HTTPS. La PWA se sirve por HTTPS en GitHub Pages, así que el API también debe usar HTTPS. En producción `CORS_ORIGIN` vale `https://alanaguil.github.io`.
