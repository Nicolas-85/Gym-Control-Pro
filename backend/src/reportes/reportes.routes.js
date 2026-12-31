const express = require('express');
const router = express.Router();
const {
  obtenerReporteSocios,
  obtenerReporteCaja,
  obtenerReportePagos,
  obtenerReporteAsistencias,
  exportarReporte
} = require('./reportes.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.get('/socios', verificarToken, requiereRol('ADMIN'), obtenerReporteSocios);
router.get('/caja', verificarToken, requiereRol('ADMIN'), obtenerReporteCaja);
router.get('/pagos', verificarToken, requiereRol('ADMIN'), obtenerReportePagos);
router.get('/asistencias', verificarToken, requiereRol('ADMIN'), obtenerReporteAsistencias);
router.get('/:tipo/exportar', verificarToken, requiereRol('ADMIN'), exportarReporte);

module.exports = router;