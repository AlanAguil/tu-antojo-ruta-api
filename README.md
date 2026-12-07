# TuAntojo Ruta API

API REST ligera para la PWA `tu-antojo-ruta`. Usa solo módulos nativos de Node.js (sin dependencias) y guarda las visitas en `data/visitas.json`.

## Uso

```bash
npm start
```

Variable opcional: `PORT` (por defecto 3000).

## Rutas

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/` | Estado del servicio |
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

Requiere un servidor con Node.js 18 o superior y HTTPS (por ejemplo, un proxy inverso con Nginx o Caddy delante del dominio de DuckDNS). La PWA se sirve por HTTPS en GitHub Pages, así que el API también debe usar HTTPS para evitar contenido mixto.
