const express = require('express');
const router = express.Router();
const {
  registrarEgreso,
  registrarTransferencia,
  realizarCierreCaja, 
  obtenerSaldos, 
  consultarMovimientos
} = require('./caja.controller');

const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/egresos', verificarToken, requiereRol('ADMIN'), registrarEgreso);
router.post('/transferencias', verificarToken, requiereRol('ADMIN'), registrarTransferencia);
router.post('/cierre', verificarToken, requiereRol('ADMIN'), realizarCierreCaja);
router.get('/saldos', verificarToken, requiereRol('ADMIN'), obtenerSaldos);
router.get('/movimientos', verificarToken, requiereRol('ADMIN'), consultarMovimientos);
module.exports = router;