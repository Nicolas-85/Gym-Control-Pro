const express = require('express');
const router = express.Router();
const { registrarPago, obtenerHistorialPagos } = require('./pagos.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.get('/', verificarToken, obtenerHistorialPagos)
router.post('/', verificarToken, requiereRol('ADMIN'), registrarPago);

module.exports = router;