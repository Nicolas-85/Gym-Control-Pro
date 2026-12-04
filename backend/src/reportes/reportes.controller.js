const { validarFiltrosReporteSocios, validarFiltrosReporteCaja } = require('./reportes.validation');
const { generarReporteSociosService, generarReporteCajaService } = require('./reportes.service');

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

module.exports = { obtenerReporteSocios, obtenerReporteCaja };