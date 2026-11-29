const { validarDatosPago } = require('./pagos.validation');
const { registrarPagoService } = require('./pagos.service');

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

module.exports = { registrarPago };