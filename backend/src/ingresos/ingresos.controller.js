const {registrarIngresoSocioService, consultarIngresos} = require('./ingresos.service');
const {validarConsultaIngresos} = require('../ingresos/ingresos.validation');

const registrarIngreso = async (req, res) => {
  try {
    const { documento } = req.body || {};
    const usuarioId = req.usuario.id;

    if (!documento) {
      return res.status(400).json({ error: 'El número de documento es obligatorio.' });
    }

    const resultado = await registrarIngresoSocioService(documento, usuarioId);
    return res.status(201).json(resultado);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }

    console.error('Error no controlado al registrar el ingreso: ', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const obtenerIngresos = async (req, res) => {
  try {
    const errorValidacion = validarConsultaIngresos(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const { desde, hasta, socioId, documento } = req.query;
    const resultado = await consultarIngresos({ desde, hasta, socioId, documento });
    return res.status(200).json(resultado);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }

    console.error('Error no controlado al consultar los ingresos:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { registrarIngreso, obtenerIngresos };