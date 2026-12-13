const { 
  validarFiltrosReporteSocios, 
  validarFiltrosReporteCaja, 
  validarFiltrosReportePagos } = require('./reportes.validation');

const { 
  generarReporteSociosService, 
  generarReporteCajaService,
  generarReportePagosService } = require('./reportes.service');

const obtenerReporteSocios = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosReporteSocios(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const reporte = await generarReporteSociosService(req.query);
    return res.status(200).json(reporte);
  } catch (error) {
    console.error("Error al generar reporte de socios:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
};

const obtenerReporteCaja = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosReporteCaja(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const reporte = await generarReporteCajaService(req.query);
    return res.status(200).json(reporte);
  } catch (error) {
    console.error("Error al generar reporte de caja:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
};

const obtenerReportePagos = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosReportePagos(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const reporte = await generarReportePagosService(req.query);
    return res.status(200).json(reporte);
  } catch (error) {
    console.error('Error al generar reporte de pagos:', error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || 'Error interno del servidor' });
  }
};

module.exports = { obtenerReporteSocios, obtenerReporteCaja, obtenerReportePagos };