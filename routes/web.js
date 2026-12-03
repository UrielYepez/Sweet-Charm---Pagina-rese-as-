const router = require('express').Router();
const vistas = require('../controllers/vistasController');
router.get(['/', '/index.html'],vistas.inicio);
router.get('/rese%C3%B1as.html',vistas.reseñas);
router.get('/admin.html',vistas.admin);
module.exports = router;
