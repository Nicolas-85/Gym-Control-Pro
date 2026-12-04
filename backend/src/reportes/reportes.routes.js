const express = require('express');
const router = express.Router();
const { obtenerReporteSocios, obtenerReporteCaja } = require('./reportes.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.get('/socios', verificarToken, requiereRol('ADMIN'), obtenerReporteSocios);
router.get('/caja', verificarToken, requiereRol('ADMIN'), obtenerReporteCaja);

module.exports = router;