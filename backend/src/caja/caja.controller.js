const {
  validarDatosEgreso,
  validarDatosCierre,
  validarQueryCierreMensual
} = require('./caja.validation');
const {
  registrarEgresoService,
  realizarCierreCajaService,
  obtenerCierreMensualService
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

const obtenerCierreMensual = async (req, res) => {
  try {
    const errorValidacion = validarQueryCierreMensual(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const { anio, mes } = req.query;
    const resultado = await obtenerCierreMensualService(anio, mes);

    return res.status(200).json(resultado);
  } catch (error) {
    console.error("Error al obtener cierre mensual de caja:", error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || "Error interno del servidor" });
  }
};

module.exports = {
  registrarEgreso,
  realizarCierreCaja,
  obtenerCierreMensual
};