const express = require('express');
const router = express.Router();
const { registrarIngreso, obtenerIngresos } = require('./ingresos.controller');
const { validarConsultaIngresos } = require('./ingresos.validation');
const { verificarToken } = require('../auth/auth.middleware');

router.get('/', verificarToken, validarConsultaIngresos, obtenerIngresos);
router.post('/', verificarToken, registrarIngreso);

module.exports = router;