const usuariosService = require('./usuarios.service');
const {
  validarCrearUsuario,
  validarActualizarUsuario,
  validarCambiarEstadoUsuario,
} = require('./usuarios.validation');

const listar = async (req, res) => {
  try {
    const usuarios = await usuariosService.listarUsuarios();
    return res.status(200).json(usuarios);
  } catch (error) {
    console.error('Error al listar usuarios:', error);
    return res.status(500).json({ error: 'Error interno en el servidor' });
  }
};

const crear = async (req, res) => {
  try {
    const errorValidacion = validarCrearUsuario(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }
    
    const usuario = await usuariosService.crearUsuario(req.body);
    return res.status(201).json(usuario);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Error al crear usuario:', error);
    return res.status(500).json({ error: 'Error interno en el servidor' });
  }
};

const actualizar = async (req, res) => {
  try {
    const errorValidacion = validarActualizarUsuario(req.params.id, req.body);
    if(errorValidacion){
      return res.status(400).json({error: errorValidacion});
    }

    const usuario = await usuariosService.actualizarUsuario(req.params.id, req.body);
    return res.status(200).json(usuario);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Error al actualizar usuario:', error);
    return res.status(500).json({ error: 'Error interno en el servidor' });
  }
};

const cambiarEstado = async (req, res) => {
  try {
    const errorValidacion = validarCambiarEstadoUsuario(req.params.id, req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }
    
    const { activo } = req.body;
    const usuario = await usuariosService.cambiarEstadoUsuario(
      req.params.id,
      activo,
      req.usuario.id
    );
    return res.status(200).json(usuario);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Error al cambiar estado de usuario:', error);
    return res.status(500).json({ error: 'Error interno en el servidor' });
  }
};

module.exports = {
  listar,
  crear,
  actualizar,
  cambiarEstado,
};