const express = require('express');
const router = express.Router();
const { registrarPago } = require('./pagos.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/', verificarToken, requiereRol('ADMIN'), registrarPago);

module.exports = router;