const { validarDatosEgreso } = require('./caja.validation');
const { registrarEgresoService } = require('./caja.service');

const registrarEgreso = async (req, res) => {
  try {
    const errorValidacion = validarDatosEgreso(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const usuarioId = req.usuario.id;
    const resultado = await registrarEgresoService(req.body, usuarioId);

    return res.status(201).json({
      mensaje: "Egreso registrado exitosamente",
      ...resultado
    });
  } catch (error) {
    console.error("Error al registrar egreso:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

module.exports = { registrarEgreso };