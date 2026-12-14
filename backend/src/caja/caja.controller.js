const {
  validarDatosEgreso,
  validarDatosCierre,
  validarDatosTransferencia
} = require('./caja.validation');
const {
  registrarEgresoService,
  registrarTransferenciaService,
  realizarCierreCajaService
} = require('./caja.service');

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

const registrarTransferencia = async (req, res) => {
  try {
    const errorValidacion = validarDatosTransferencia(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const usuarioId = req.usuario.id;
    const resultado = await registrarTransferenciaService(req.body, usuarioId);

    return res.status(201).json({
      mensaje: "Transferencia interna registrada exitosamente",
      ...resultado
    });
  } catch (error) {
    console.error("Error al registrar transferencia interna:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

const realizarCierreCaja = async (req, res) => {
  try {
    const errorValidacion = validarDatosCierre(req.body);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const usuarioId = req.usuario.id;
    const fecha = req.body?.fecha;
    const resultado = await realizarCierreCajaService(fecha, usuarioId);

    return res.status(201).json({
      mensaje: "Cierre diario de caja realizado exitosamente",
      ...resultado
    });
  } catch (error) {
    console.error("Error al realizar cierre de caja:", error);
    const status = error.code === 'P2002' ? 409 : error.status || 500;
    const mensajeError =
      error.code === 'P2002'
        ? "Ya existe un cierre para esta fecha."
        : error.message || "Error interno del servidor";
    return res.status(status).json({ error: mensajeError });
  }
};

module.exports = {
  registrarEgreso,
  registrarTransferencia,
  realizarCierreCaja
};