const express = require('express');
const router = express.Router();
const { obtenerReporteSocios } = require('./reportes.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.get('/socios', verificarToken, requiereRol('ADMIN'), obtenerReporteSocios);

module.exports = router;