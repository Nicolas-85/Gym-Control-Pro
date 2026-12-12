const bcrypt = require('bcrypt');
const prisma = require('../config/prisma');

// const ROLES_VALIDOS = ['ADMIN', 'PROFESOR'];

const SELECT_USUARIO_SEGURO = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
  activo: true,
  createdAt: true,
};

const crearError = (mensaje, statusCode) => {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  return error;
};

const listarUsuarios = async () => {
  return prisma.usuario.findMany({
    select: SELECT_USUARIO_SEGURO,
    orderBy: { id: 'asc' },
  });
};

const crearUsuario = async ({ nombre, email, password, rol }) => {
  const emailNormalizado = String(email).trim().toLowerCase();
  const rolNormalizado = String(rol).trim().toUpperCase();

  const existente = await prisma.usuario.findUnique({
    where: { email: emailNormalizado },
  });

  if (existente) {
    throw crearError('Ya existe un usuario con ese email.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.usuario.create({
    data: {
      nombre: String(nombre).trim(),
      email: emailNormalizado,
      passwordHash,
      rol: rolNormalizado,
      activo: true,
    },
    select: SELECT_USUARIO_SEGURO,
  });
};

const actualizarUsuario = async (id, { nombre, email, rol, password }) => {
const usuarioId = Number(id);

  const usuarioExistente = await prisma.usuario.findUnique({
    where: { id: usuarioId },
  });

  if (!usuarioExistente) {
    throw crearError('Usuario no encontrado.', 404);
  }

  const emailNormalizado = String(email).trim().toLowerCase();
  const rolNormalizado = String(rol).trim().toUpperCase();

  const otroUsuario = await prisma.usuario.findUnique({
    where: { email: emailNormalizado },
  });

  if (otroUsuario && otroUsuario.id !== usuarioId) {
    throw crearError('Ya existe un usuario con ese email.', 409);
  }

  const dataActualizar = {
    nombre: String(nombre).trim(),
    email: emailNormalizado,
    rol: rolNormalizado,
  };

  if (password !== undefined && password !== '') {
    dataActualizar.passwordHash = await bcrypt.hash(password, 10);
  }

  return prisma.usuario.update({
    where: { id: usuarioId },
    data: dataActualizar,
    select: SELECT_USUARIO_SEGURO,
  });
};

const cambiarEstadoUsuario = async (id, activo, adminLogueadoId) => {
  const usuarioId = Number(id);

  if (usuarioId === Number(adminLogueadoId) && activo === false) {
    throw crearError('No podés desactivar tu propio usuario.', 400);
  }

  const usuarioExistente = await prisma.usuario.findUnique({
    where: { id: usuarioId },
  });

  if (!usuarioExistente) {
    throw crearError('Usuario no encontrado.', 404);
  }

  return prisma.usuario.update({
    where: { id: usuarioId },
    data: { activo },
    select: SELECT_USUARIO_SEGURO,
  });
};

module.exports = {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  cambiarEstadoUsuario,
};