const express = require('express');
const almacen = require('./almacen');

const PUERTO = process.env.PORT || 3000;
const ORIGENES_PERMITIDOS = process.env.CORS_ORIGIN || '*';
// Una visita con foto de 800 px en JPEG 0.7 pesa unos 150 KB; 2 MB deja margen sin aceptar cuerpos enormes
const LIMITE_CUERPO = process.env.LIMITE_CUERPO || '2mb';
const LARGO_MAXIMO_FOLIO = 64;

const app = express();
app.disable('x-powered-by');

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

function esObjetoOpcional(valor) {
    return valor === undefined || valor === null || (typeof valor === 'object' && !Array.isArray(valor));
}

function validarVisita(visita) {
    if (!visita || typeof visita !== 'object' || Array.isArray(visita)) {
        return 'Cuerpo vacío';
    }
    if (typeof visita.folioLocal !== 'string' || visita.folioLocal.length === 0 ||
        visita.folioLocal.length > LARGO_MAXIMO_FOLIO) {
        return 'Falta folioLocal o no es un texto válido';
    }
    if (visita.idTienda === undefined || visita.idTienda === null) {
        return 'Falta idTienda';
    }
    if (!esObjetoOpcional(visita.pedido) || !esObjetoOpcional(visita.observacionAnaquel) ||
        !esObjetoOpcional(visita.registroVisita)) {
        return 'pedido, observacionAnaquel y registroVisita deben ser objetos';
    }
    return null;
}

// Solo se aceptan visitas de tiendas que existen en el catálogo y están activas
function tiendaValida(idTienda) {
    return almacen.obtenerEstablecimientos().then((tiendas) => {
        return tiendas.some((tienda) => String(tienda.idTienda) === String(idTienda) && tienda.activo === true);
    });
}

// El historial no incluye la foto: con muchas visitas la respuesta crecería sin límite
function quitarFoto(visita) {
    const copia = Object.assign({}, visita);
    if (visita.observacionAnaquel) {
        copia.observacionAnaquel = Object.assign({}, visita.observacionAnaquel);
        copia.observacionAnaquel.tieneFoto = Boolean(visita.observacionAnaquel.evidenciaFotoBase64);
        delete copia.observacionAnaquel.evidenciaFotoBase64;
    }
    return copia;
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
    almacen.obtenerVisitas().then((datos) => respuesta.json(datos.map(quitarFoto))).catch(siguiente);
});

rutas.post('/visitas', (peticion, respuesta, siguiente) => {
    const visita = peticion.body;
    const problema = validarVisita(visita);
    if (problema) {
        respuesta.status(400).json({ error: problema });
        return;
    }
    tiendaValida(visita.idTienda)
        .then((valida) => {
            if (!valida) {
                respuesta.status(400).json({ error: 'La tienda no existe o no está activa' });
                return;
            }
            // Las escrituras van en fila para que dos POST no pisen el archivo
            ocupadoGuardando = ocupadoGuardando
                .catch(() => null)
                .then(() => registrarVisita(visita));
            return ocupadoGuardando.then((resultado) => {
                respuesta.status(resultado.duplicado ? 200 : 201).json({
                    folioLocal: resultado.visita.folioLocal,
                    duplicado: resultado.duplicado
                });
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
    console.log('API escuchando en el puerto ' + PUERTO);
});
