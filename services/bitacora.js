const { db } = require('./mongo');
const collection = () => db().collection('bitacora');

async function registrar(req, usuario, accion, rol = 'Administrador') {
    try {
        await collection().insertOne({
            nombre: usuario.nombre, correo: usuario.correo || null,
            rol, accion, fecha: new Date()
        });
    } catch (error) {
        console.error('No se pudo registrar actividad:', error.message);
    }
}
async function listar() {
    return collection().find().sort({ fecha: -1 }).limit(50).toArray();
}
module.exports = { registrar, listar };
