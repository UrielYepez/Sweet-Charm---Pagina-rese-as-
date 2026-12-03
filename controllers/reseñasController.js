const bitacora = require('../services/bitacora');
const model = require('../models/reseñasModel');

function errorRespuesta(error,res) { 
    console.error(error); 
    res.status(500).json({error:error.message}); 
}

async function productos(req,res) { 
    try { res.json(await model.listarProductos()); } catch(error) { errorRespuesta(error,res); } 
}

async function catalogo(req,res) { 
    try { const datos = await model.catalogo(); res.set('Cache-Control','no-store'); res.json(datos); } catch(error) { errorRespuesta(error,res); } 
}

async function guardar(req,res) {
    const { nombre, producto, estrellas, comentario, imagen = '' } = req.body || {};
    if (typeof nombre !== 'string' || !nombre.trim() || nombre.length > 80 ||
        typeof producto !== 'string' || !producto.trim() ||
        !Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5 ||
        typeof comentario !== 'string' || !comentario.trim() || comentario.length > 1000 ||
        typeof imagen !== 'string' || imagen.length > 2048) {
        return res.status(400).json({ error: 'Revisa los campos. Nombre, producto, estrellas y comentario son obligatorios.' });
    }

    try { 
        await model.guardar({nombre,producto,estrellas,comentario,imagen}); 
        await bitacora.registrar(req,{nombre:nombre.trim()},'Registro de reseña','Cliente');
        res.status(201).json({mensaje:'Reseña guardada.'}); 
    } catch(error) { errorRespuesta(error,res); }
}

// NUEVAS FUNCIONES
async function nuevoProducto(req, res) {
    try {
        const { nombre, precio, descripcion, imagen } = req.body;
        if (!nombre || !precio || !descripcion || !imagen) {
            return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
        }
        await model.agregarProducto(nombre.trim(), Number(precio), descripcion.trim(), imagen);
        await bitacora.registrar(req,req.session.admin,'Registro de producto');
        res.status(201).json({ mensaje: 'Producto agregado correctamente.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'No se pudo agregar el producto.' });
    }
}

async function obtenerBitacora(req, res) {
    try {
        const registros = await require('../services/bitacora').listar();
        res.json({ bitacora: registros });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'No se pudo obtener la bitácora.' });
    }
}

// Exportar todo correctamente
module.exports = { 
    productos, 
    catalogo, 
    guardar, 
    nuevoProducto, 
    obtenerBitacora 
};