const sucursales = require('../models/sucursales');
function listar(_req, res) {
    res.set('Cache-Control', 'no-store');
    res.json({ sucursales });
}

function detalle(req, res) {
    const id = String(req.params.id || '').toLowerCase();
    const sucursal = sucursales[id];
    if (!sucursal) {
        return res.status(404).json({ error: 'Sucursal no encontrada.' });
    }
    res.set('Cache-Control', 'no-store');
    res.json({ sucursal });
}

module.exports = { listar, detalle };
