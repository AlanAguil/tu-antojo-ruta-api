const express = require('express');
const almacen = require('./almacen');

const PUERTO = process.env.PORT || 3000;
const ORIGENES_PERMITIDOS = process.env.CORS_ORIGIN || '*';
const LIMITE_CUERPO = process.env.LIMITE_CUERPO || '8mb';

const app = express();

let ocupadoGuardando = Promise.resolve();

app.use((peticion, respuesta, siguiente) => {
    respuesta.set('Access-Control-Allow-Origin', ORIGENES_PERMITIDOS);
    respuesta.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    respuesta.set('Access-Control-Allow-Headers', 'Content-Type');
    if (peticion.method === 'OPTIONS') {
        respuesta.sendStatus(204);
        return;
    }
    siguiente();
});

app.use(express.json({ limit: LIMITE_CUERPO }));

function validarVisita(visita) {
    if (!visita || typeof visita !== 'object') {
        return 'Cuerpo vacío';
    }
    if (!visita.folioLocal) {
        return 'Falta folioLocal';
    }
    if (visita.idTienda === undefined || visita.idTienda === null) {
        return 'Falta idTienda';
    }
    return null;
}

function registrarVisita(visita) {
    return almacen.obtenerVisitas().then((visitas) => {
        const existente = visitas.find((item) => item.folioLocal === visita.folioLocal);
        if (existente) {
            return { duplicado: true, visita: existente };
        }
        const nueva = Object.assign({}, visita, { fechaRecepcion: new Date().toISOString() });
        visitas.push(nueva);
        return almacen.guardarVisitas(visitas).then(() => ({ duplicado: false, visita: nueva }));
    });
}

const rutas = express.Router();

rutas.get('/', (peticion, respuesta) => {
    respuesta.json({ servicio: 'tu-antojo-ruta-api', estado: 'activo' });
});

rutas.get('/establecimientos', (peticion, respuesta, siguiente) => {
    almacen.obtenerEstablecimientos().then((datos) => respuesta.json(datos)).catch(siguiente);
});

rutas.get('/productos', (peticion, respuesta, siguiente) => {
    almacen.obtenerProductos().then((datos) => respuesta.json(datos)).catch(siguiente);
});

rutas.get('/visitas', (peticion, respuesta, siguiente) => {
    almacen.obtenerVisitas().then((datos) => respuesta.json(datos)).catch(siguiente);
});

rutas.post('/visitas', (peticion, respuesta, siguiente) => {
    const visita = peticion.body;
    const problema = validarVisita(visita);
    if (problema) {
        respuesta.status(400).json({ error: problema });
        return;
    }
    ocupadoGuardando = ocupadoGuardando
        .catch(() => null)
        .then(() => registrarVisita(visita));
    ocupadoGuardando
        .then((resultado) => {
            respuesta.status(resultado.duplicado ? 200 : 201).json({
                folioLocal: resultado.visita.folioLocal,
                duplicado: resultado.duplicado
            });
        })
        .catch(siguiente);
});

app.use('/api', rutas);
app.use('/', rutas);

app.use((peticion, respuesta) => {
    respuesta.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((error, peticion, respuesta, siguiente) => {
    const codigo = error.status || error.statusCode || 500;
    respuesta.status(codigo).json({ error: codigo === 500 ? 'Error interno' : error.message });
});

app.listen(PUERTO, () => {
    console.log('API escuchando en el puerto ' + PUERTO + (process.env.APP_URL ? ' (' + process.env.APP_URL + ')' : ''));
});
