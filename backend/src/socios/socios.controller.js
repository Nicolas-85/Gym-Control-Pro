const { 
  crearSocioService, 
  darDeBajaSocioService, 
  actualizarSocioService,
  listarSociosService,
  obtenerSocioPorIdService, 
  reactivarSocioService,
  actualizarAptoFisicoService } = require('./socios.service');
const { 
  validarDatosSocio, 
  validarActualizacionSocio, 
  validarFiltrosListadoSocios, 
  validarIdSocio,
  validarDatosAptoFisico } = require('./socios.validation');

const registrarSocio = async (req, res) => {
  try {
    const errorValidacion = validarDatosSocio(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

  
    const usuarioId = req.usuario.id; 
    const nuevoSocio = await crearSocioService(req.body, usuarioId);

    return res.status(201).json({
      mensaje: "Socio registrado exitosamente",
      socio: nuevoSocio
    });

  } catch (error) {
    console.error("Error al registrar socio:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

const modificarSocio = async (req, res) => {
  try {
    const { id } = req.params;
    const errorValidacion = validarActualizacionSocio(id, req.body);
    if(errorValidacion){
      return res.status(400).json({error: errorValidacion});
    }
    
    const socioActualizado = await actualizarSocioService(id, req.body);

    return res.status(200).json({
      mensaje: "Socio actualizado exitosamente",
      socio: socioActualizado
    });
  } catch (error) {
    console.error("Error al modificar socio:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

const darDeBajaSocio = async (req, res)=>{
  try{
    const {id} = req.params;
    const resultado = await darDeBajaSocioService(id);

    if(resultado.yaInactivo){
      return res.status(200).json({
        mensaje: 'El socio ya se encuentra inactivo'
      });
    }
    return res.status(200).json({
      mensaje: 'Socio desactivado exitosamente',
      socio: resultado.socio
    });
  } catch (error) {
    console.error('Error al dar de baja el socio: ', error);
    const status = error.status || 500;
    return res.status(status).json({
      error: error.message || 'Error interno del servidor'
    });
  }  
};

const listarSocios = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosListadoSocios(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const socios = await listarSociosService(req.query);
    return res.status(200).json(socios);
  } catch (error) {
    console.error("Error al listar socios:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
};

const obtenerSocioPorId = async (req, res) => {
  try {
    const errorId = validarIdSocio(req.params.id);
    if (errorId) {
      return res.status(400).json({ error: errorId });
    }

    const socio = await obtenerSocioPorIdService(req.params.id);
    if (!socio) {
      return res.status(404).json({ error: "Socio no encontrado." });
    }

    return res.status(200).json(socio);
  } catch (error) {
    console.error("Error al obtener socio por ID:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
};

const reactivarSocio = async (req, res) => {
  try {
    const errorId = validarIdSocio(req.params.id);
    if (errorId) {
      return res.status(400).json({ error: errorId });
    }

    const resultado = await reactivarSocioService(req.params.id);

    if (resultado.yaActivo) {
      return res.status(200).json({
        mensaje: "El socio ya se encuentra activo.",
        socio: resultado.socio
      });
    }

    return res.status(200).json({
      mensaje: "Socio reactivado exitosamente",
      socio: resultado.socio
    });
  } catch (error) {
    console.error("Error al reactivar socio:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

const actualizarAptoFisico = async (req, res) => {
  try {
    const errorId = validarIdSocio(req.params.id);
    if (errorId) {
      return res.status(400).json({ error: errorId });
    }

    const errorValidacion = validarDatosAptoFisico(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const socio = await actualizarAptoFisicoService(req.params.id, req.body);

    return res.status(200).json({
      mensaje: "Apto físico actualizado exitosamente",
      socio
    });
  } catch (error) {
    console.error("Error al actualizar apto físico:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

module.exports = {
  registrarSocio,
  darDeBajaSocio,
  modificarSocio,
  listarSocios,
  obtenerSocioPorId, 
  reactivarSocio,
  actualizarAptoFisico
};
