const express = require('express');
const router = express.Router();
const {
  registrarEgreso,
  realizarCierreCaja,
  obtenerCierreMensual,
  registrarTransferencia,
  obtenerSaldos, 
  consultarMovimientos
} = require('./caja.controller');

const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/egresos', verificarToken, requiereRol('ADMIN'), registrarEgreso);
router.post('/transferencias', verificarToken, requiereRol('ADMIN'), registrarTransferencia);
router.post('/cierre', verificarToken, requiereRol('ADMIN'), realizarCierreCaja);
router.get('/cierre-mensual', verificarToken, requiereRol('ADMIN'), obtenerCierreMensual);
router.get('/saldos', verificarToken, requiereRol('ADMIN'), obtenerSaldos);
router.get('/movimientos', verificarToken, requiereRol('ADMIN'), consultarMovimientos);

module.exports = router;