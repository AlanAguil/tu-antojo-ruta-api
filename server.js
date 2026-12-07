const http = require('http');
const almacen = require('./almacen');

const PUERTO = process.env.PORT || 3000;
const LIMITE_CUERPO = 8 * 1024 * 1024;

let ocupadoGuardando = Promise.resolve();

function enviarJSON(respuesta, codigo, datos) {
    const texto = JSON.stringify(datos);
    respuesta.writeHead(codigo, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    respuesta.end(texto);
}

function leerCuerpo(peticion) {
    return new Promise((resolve, reject) => {
        let texto = '';
        peticion.on('data', (trozo) => {
            texto += trozo;
            if (texto.length > LIMITE_CUERPO) {
                reject(new Error('Cuerpo demasiado grande'));
                peticion.destroy();
            }
        });
        peticion.on('end', () => {
            try {
                resolve(JSON.parse(texto));
            } catch (error) {
                reject(new Error('JSON inválido'));
            }
        });
        peticion.on('error', reject);
    });
}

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

function atenderPostVisitas(peticion, respuesta) {
    leerCuerpo(peticion)
        .then((visita) => {
            const problema = validarVisita(visita);
            if (problema) {
                enviarJSON(respuesta, 400, { error: problema });
                return null;
            }
            ocupadoGuardando = ocupadoGuardando.then(() => registrarVisita(visita));
            return ocupadoGuardando.then((resultado) => {
                const codigo = resultado.duplicado ? 200 : 201;
                enviarJSON(respuesta, codigo, {
                    folioLocal: resultado.visita.folioLocal,
                    duplicado: resultado.duplicado
                });
            });
        })
        .catch((error) => {
            ocupadoGuardando = Promise.resolve();
            enviarJSON(respuesta, 400, { error: error.message });
        });
}

function atenderGet(respuesta, obtener) {
    obtener()
        .then((datos) => enviarJSON(respuesta, 200, datos))
        .catch((error) => enviarJSON(respuesta, 500, { error: error.message }));
}

const servidor = http.createServer((peticion, respuesta) => {
    const ruta = peticion.url.split('?')[0];

    if (peticion.method === 'OPTIONS') {
        enviarJSON(respuesta, 204, {});
        return;
    }

    if (peticion.method === 'GET' && ruta === '/') {
        enviarJSON(respuesta, 200, { servicio: 'tu-antojo-ruta-api', estado: 'activo' });
        return;
    }
    if (peticion.method === 'GET' && ruta === '/establecimientos') {
        atenderGet(respuesta, almacen.obtenerEstablecimientos);
        return;
    }
    if (peticion.method === 'GET' && ruta === '/productos') {
        atenderGet(respuesta, almacen.obtenerProductos);
        return;
    }
    if (peticion.method === 'GET' && ruta === '/visitas') {
        atenderGet(respuesta, almacen.obtenerVisitas);
        return;
    }
    if (peticion.method === 'POST' && ruta === '/visitas') {
        atenderPostVisitas(peticion, respuesta);
        return;
    }

    enviarJSON(respuesta, 404, { error: 'Ruta no encontrada' });
});

servidor.listen(PUERTO, () => {
    console.log('API escuchando en el puerto ' + PUERTO);
});
