const { validarDatosEgreso, validarDatosCierre, validarFiltrosMovimientos } = require('./caja.validation');
const { 
  registrarEgresoService, 
  realizarCierreCajaService, 
  obtenerSaldosActualesService, 
  consultarMovimientosCajaService } = require('./caja.service');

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

const obtenerSaldos = async (req, res) => {
  try {
    const saldos = await obtenerSaldosActualesService();
    return res.status(200).json(saldos);
  } catch (error) {
    console.error('Error al obtener saldos de caja:', error);
    return res.status(error.status || 500).json({ error: error.message || 'Error interno en el servidor' });
  }
};

const consultarMovimientos = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosMovimientos(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const movimientos = await consultarMovimientosCajaService(req.query);
    return res.status(200).json(movimientos);
  } catch (error) {
    console.error('Error al consultar movimientos de caja:', error);
    return res.status(error.status || 500).json({ error: error.message || 'Error interno en el servidor' });
  }
};

module.exports = { registrarEgreso, realizarCierreCaja,obtenerSaldos,consultarMovimientos};