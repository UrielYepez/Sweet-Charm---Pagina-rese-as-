const router = require('express').Router();
const reseñas = require('../controllers/reseñasController');
const admin = require('../controllers/adminController');
const sucursales = require('../controllers/sucursalesController');
const autorizar = require('../middleware/adminAuth');

// Rutas públicas
router.get('/sucursales', sucursales.listar);
router.get('/sucursales/:id', sucursales.detalle);
router.get('/productos', reseñas.productos);
router.get('/catalogo', reseñas.catalogo);
router.post('/rese%C3%B1as', reseñas.guardar);

// Límite de intentos para login
const limite = require('express-rate-limit')({
    windowMs: 15 * 60 * 1000, 
    limit: 20, 
    standardHeaders: true, 
    legacyHeaders: false, 
    message: { error: 'Demasiados intentos. Intenta más tarde.' }
});

// Rutas de administración
router.post('/admin/recuperar', limite, admin.recuperar);
router.post('/admin/restablecer', limite, admin.restablecer);
router.post('/admin/login', limite, admin.login);
router.post('/admin/registro', limite, admin.registrar);
router.get('/admin/sesion', admin.sesion);
router.post('/admin/logout', autorizar, admin.logout);
router.get('/admin/catalogo', autorizar, reseñas.catalogo);

// Ruta para eliminar reseñas (nota: apuntaba a admin.eliminar en tu código original)
router.delete('/admin/rese%C3%B1as/:id', autorizar, admin.eliminar);

// NUEVAS RUTAS DE ADMIN
router.post('/admin/productos', autorizar, reseñas.nuevoProducto);
router.get('/admin/bitacora', autorizar, reseñas.obtenerBitacora);

// Límite para envío de correos
const limiteCorreo = require('express-rate-limit')({
    windowMs: 60000, 
    limit: 3, 
    standardHeaders: true, 
    legacyHeaders: false, 
    keyGenerator: req => req.session.admin.id, 
    message: { error: 'Espera un minuto antes de enviar otro reporte.' }
});
router.post('/admin/reporte/correo', autorizar, limiteCorreo, admin.enviarReporte);

module.exports = router;