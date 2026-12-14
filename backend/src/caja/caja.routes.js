const express = require('express');
const router = express.Router();
const {
  registrarEgreso,
  realizarCierreCaja,
  obtenerCierreMensual
} = require('./caja.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/egresos', verificarToken, requiereRol('ADMIN'), registrarEgreso);
router.post('/cierre', verificarToken, requiereRol('ADMIN'), realizarCierreCaja);
router.get('/cierre-mensual', verificarToken, requiereRol('ADMIN'), obtenerCierreMensual);

module.exports = router;