const express = require('express');
const router = express.Router();
const {
  registrarEgreso,
  registrarTransferencia,
  realizarCierreCaja
} = require('./caja.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/egresos', verificarToken, requiereRol('ADMIN'), registrarEgreso);
router.post('/transferencias', verificarToken, requiereRol('ADMIN'), registrarTransferencia);
router.post('/cierre', verificarToken, requiereRol('ADMIN'), realizarCierreCaja);

module.exports = router;