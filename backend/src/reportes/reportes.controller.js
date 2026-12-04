const { validarFiltrosReporteSocios } = require('./reportes.validation');
const { generarReporteSociosService } = require('./reportes.service');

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

module.exports = { obtenerReporteSocios };