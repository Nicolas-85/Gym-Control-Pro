const express = require('express');
const router = express.Router();
const { registrarEgreso } = require('./caja.controller');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/egresos', verificarToken, requiereRol('ADMIN'), registrarEgreso);

module.exports = router;