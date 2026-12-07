const fs = require('fs');
const path = require('path');

const CARPETA_DATOS = path.join(__dirname, 'data');
// Carpeta aparte: en Docker es un volumen y no debe tapar los catálogos de data/
const ARCHIVO_VISITAS = path.join(__dirname, 'almacenamiento', 'visitas.json');

function leerJSON(archivo, valorPorDefecto) {
    return new Promise((resolve, reject) => {
        fs.readFile(archivo, 'utf8', (error, texto) => {
            if (error) {
                if (error.code === 'ENOENT') {
                    resolve(valorPorDefecto);
                    return;
                }
                reject(error);
                return;
            }
            try {
                resolve(JSON.parse(texto));
            } catch (errorLectura) {
                reject(errorLectura);
            }
        });
    });
}

function escribirJSON(archivo, datos) {
    return new Promise((resolve, reject) => {
        fs.writeFile(archivo, JSON.stringify(datos, null, 2), 'utf8', (error) => {
            if (error) {
                reject(error);
                return;
            }
            resolve();
        });
    });
}

function obtenerEstablecimientos() {
    return leerJSON(path.join(CARPETA_DATOS, 'establecimientos.json'), []);
}

function obtenerProductos() {
    return leerJSON(path.join(CARPETA_DATOS, 'productos.json'), []);
}

function obtenerVisitas() {
    return leerJSON(ARCHIVO_VISITAS, []);
}

function guardarVisitas(visitas) {
    return escribirJSON(ARCHIVO_VISITAS, visitas);
}

module.exports = {
    obtenerEstablecimientos,
    obtenerProductos,
    obtenerVisitas,
    guardarVisitas
};
