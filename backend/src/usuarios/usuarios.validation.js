const ROLES_VALIDOS = ['ADMIN', 'PROFESOR'];
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validarIdUsuario = (id) => {
  const usuarioId = Number(id);
  if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
    return 'El ID de usuario debe ser un número entero positivo.';
  }
  return null;
};

const validarCrearUsuario = ({ nombre, email, password, rol } = {}) => {
  if (!nombre || !email || !password || !rol) {
    return 'Todos los campos son obligatorios (nombre, email, password, rol).';
  }

  if (!String(nombre).trim()) {
    return 'El nombre no puede estar vacío.';
  }

  const emailNormalizado = String(email).trim().toLowerCase();
  if (!REGEX_EMAIL.test(emailNormalizado)) {
    return 'El formato del email no es válido.';
  }

  if (typeof password !== 'string' || password.trim().length < 6) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }

  const rolNormalizado = String(rol).trim().toUpperCase();
  if (!ROLES_VALIDOS.includes(rolNormalizado)) {
    return 'Rol inválido. Debe ser ADMIN o PROFESOR.';
  }

  return null;
};

const validarActualizarUsuario = (id, { nombre, email, rol, password } = {}) => {
  const errorId = validarIdUsuario(id);
  if (errorId) return errorId;

  if (!nombre || !email || !rol) {
    return 'Los campos nombre, email y rol son obligatorios.';
  }

  if (!String(nombre).trim()) {
    return 'El nombre no puede estar vacío.';
  }

  const emailNormalizado = String(email).trim().toLowerCase();
  if (!REGEX_EMAIL.test(emailNormalizado)) {
    return 'El formato del email no es válido.';
  }

  const rolNormalizado = String(rol).trim().toUpperCase();
  if (!ROLES_VALIDOS.includes(rolNormalizado)) {
    return 'Rol inválido. Debe ser ADMIN o PROFESOR.';
  }

  if (password !== undefined && password !== '') {
    if (typeof password !== 'string' || password.trim().length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
  }

  return null;
};

const validarCambiarEstadoUsuario = (id, { activo } = {}) => {
  const errorId = validarIdUsuario(id);
  if (errorId) return errorId;

  if (typeof activo !== 'boolean') {
    return 'El campo activo debe ser un booleano (true o false).';
  }

  return null;
};

module.exports = {
  ROLES_VALIDOS,
  validarCrearUsuario,
  validarActualizarUsuario,
  validarCambiarEstadoUsuario,
};