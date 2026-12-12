const {
  validarDatosPago,
  validarFiltrosHistorialPagos,
  validarIdPago
} = require('./pagos.validation');
const {
  registrarPagoService,
  listarPagosService,
  anularPagoService
} = require('./pagos.service');

const registrarPago = async (req, res) => {
  try {
    const errorValidacion = validarDatosPago(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const usuarioId = req.usuario.id;
    const resultado = await registrarPagoService(req.body, usuarioId);

    return res.status(201).json({
      mensaje: "Pago registrado exitosamente",
      ...resultado
    });
  } catch (error) {
    console.error("Error al registrar pago:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

const obtenerHistorialPagos = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosHistorialPagos(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const pagos = await listarPagosService(req.query);
    return res.status(200).json(pagos);
  } catch (error) {
    console.error("Error al consultar historial de pagos:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

const anularPago = async (req, res) => {
  try {
    const errorValidacion = validarIdPago(req.params.id);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const usuarioId = req.usuario.id;
    const resultado = await anularPagoService(req.params.id, usuarioId);

    return res.status(200).json({
      mensaje: "Pago anulado exitosamente",
      ...resultado
    });
  } catch (error) {
    console.error("Error al anular pago:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

module.exports = {
  registrarPago,
  obtenerHistorialPagos,
  anularPago
};