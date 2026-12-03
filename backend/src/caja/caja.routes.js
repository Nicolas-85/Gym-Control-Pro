const express = require('express');
const router = express.Router();
const { registrarEgreso, realizarCierreCaja } = require('./caja.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/egresos', verificarToken, requiereRol('ADMIN'), registrarEgreso);
router.post('/cierre', verificarToken, requiereRol('ADMIN'), realizarCierreCaja);

module.exports = router;