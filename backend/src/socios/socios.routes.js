const express = require('express');
const router = express.Router();
const { 
    registrarSocio, 
    darDeBajaSocio, 
    modificarSocio,
    listarSocios,
    obtenerSocioPorId, 
    reactivarSocio,
    actualizarAptoFisico } = require('./socios.controller');

const { verificarToken, requiereRol } = require('../auth/auth.middleware');

router.post('/', verificarToken, requiereRol('ADMIN'), registrarSocio);
router.patch('/:id/baja', verificarToken, requiereRol('ADMIN'), darDeBajaSocio);
router.put('/:id', verificarToken, requiereRol('ADMIN'), modificarSocio);
router.get('/', verificarToken, requiereRol('ADMIN'), listarSocios);
router.get('/:id', verificarToken, requiereRol('ADMIN'), obtenerSocioPorId);
router.patch('/:id/reactivar', verificarToken, requiereRol('ADMIN'), reactivarSocio);
router.patch('/:id/apto', verificarToken, requiereRol('ADMIN'), actualizarAptoFisico);

module.exports = router;