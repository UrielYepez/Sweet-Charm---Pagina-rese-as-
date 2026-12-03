const path = require('path');
const os = require('os');
const crypto = require('crypto');
const fs = require('fs/promises');
const { runProlog, serializar } = require('../services/prolog');
const productosModel = require('./productosModel');
const { db } = require('../services/mongo'); // <-- IMPORTANTE: Faltaba importar la DB
const ESTRELLAS = { Excelente: 5, Bueno: 4, Regular: 3, Malo: 2, 'Muy malo': 1 };

async function listarProductos() { return {productos:(await productosModel.listar()).map(p=>p.nombre)}; }

async function catalogo() {
    const [catalogoMongo, opinionesRaw] = await Promise.all([productosModel.listar(), serializar(() => runProlog(['opiniones']))]);
    const opiniones = JSON.parse(opinionesRaw).opiniones.map((r,i) => ({...r, indice:i, id:crypto.createHash('sha256').update(JSON.stringify([i,r.producto,r.nombre,r.calificacion,r.comentario,r.imagen])).digest('hex')}));
    const productos = catalogoMongo.map(p => {
        const nombre = p.nombre;
        const reseñas = opiniones.filter(r => r.producto === nombre).map(r => ({
            id: r.id, usuario: r.nombre, texto: r.comentario,
            estrellas: ESTRELLAS[r.calificacion] || 1,
            calificacion: r.calificacion
        }));
        return {
            ...p, reseñas,
            promedio: reseñas.length ? reseñas.reduce((sum, r) => sum + r.estrellas, 0) / reseñas.length : 0
        };
    });
    return { productos };
}

async function guardar({nombre, producto, estrellas, comentario, imagen}) {
    if (!(await productosModel.listar()).some(p=>p.nombre===producto.trim())) throw new Error('Producto no válido.');
    let tempFile;
    try {
        tempFile = path.join(os.tmpdir(), `resena-${crypto.randomUUID()}.json`);
        await fs.writeFile(tempFile, JSON.stringify({
            nombre: nombre.trim(),
            producto: producto.trim(),
            estrellas,
            comentario: comentario.trim(),
            imagen: imagen.trim()
        }), 'utf8');

        await serializar(() => runProlog(['guardar_web', tempFile]));
    } finally {
        if (tempFile) await fs.rm(tempFile, { force: true }).catch(() => {});
    }
}

async function eliminar(id) {
    const eliminado = await serializar(async () => {
        const {opiniones} = JSON.parse(await runProlog(['opiniones']));
        const indice = opiniones.findIndex((r,i) => crypto.createHash('sha256').update(JSON.stringify([i,r.producto,r.nombre,r.calificacion,r.comentario,r.imagen])).digest('hex') === id);
        if (indice < 0) return false;
        await runProlog(['eliminar', String(indice)]);
        return true;
    });
    return eliminado;
}

// NUEVA FUNCIÓN: Agregar producto a MongoDB
async function agregarProducto(nombre, precio, desc, img) {
    const c = db().collection('productos');
    const ultimo = await c.find().sort({id: -1}).limit(1).toArray();
    const nuevoId = ultimo.length > 0 ? ultimo[0].id + 1 : 1;
    
    await c.insertOne({
        id: nuevoId,
        nombre,
        precio,
        desc,
        img
    });
}

module.exports = { listarProductos, catalogo, guardar, eliminar, agregarProducto };