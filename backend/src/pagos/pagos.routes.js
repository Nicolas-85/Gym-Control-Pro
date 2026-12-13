const express = require('express');
const router = express.Router();
const {
  registrarPago,
  obtenerHistorialPagos,
  anularPago
} = require('./pagos.controller');

const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.get('/', verificarToken, obtenerHistorialPagos);
router.post('/', verificarToken, requiereRol('ADMIN'), registrarPago);
router.patch('/:id/anular', verificarToken, requiereRol('ADMIN'), anularPago);

module.exports = router;