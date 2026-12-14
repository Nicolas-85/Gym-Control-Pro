const { Router } = require('express');
const { verificarToken, requiereRol } = require('../auth/auth.middleware');
const { listar, crear, actualizar, cambiarEstado } = require('./usuarios.controller');

const router = Router();

router.get('/', verificarToken, requiereRol('ADMIN'), listar);
router.post('/', verificarToken, requiereRol('ADMIN'), crear);
router.put('/:id', verificarToken, requiereRol('ADMIN'), actualizar);
router.patch('/:id/estado', verificarToken, requiereRol('ADMIN'), cambiarEstado);

module.exports = router;