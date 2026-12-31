const {
  validarTipoReporteExportar,
  validarFiltrosReporteSocios,
  validarFiltrosReporteCaja,
  validarFiltrosReportePagos,
  validarFiltrosReporteAsistencias
} = require('./reportes.validation');

const {
  generarReporteSociosService,
  generarReporteCajaService,
  generarReportePagosService,
  exportarReporteCSVService, 
  generarReporteAsistenciasService
} = require('./reportes.service');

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

const exportarReporte = async (req, res) => {
  try {
    const { tipo } = req.params;

    const errorTipo = validarTipoReporteExportar(tipo);
    if (errorTipo) {
      return res.status(400).json({ error: errorTipo });
    }

    const tipoNorm = tipo.trim().toLowerCase();
    let errorFiltros = null;

    if (tipoNorm === 'socios') {
      errorFiltros = validarFiltrosReporteSocios(req.query);
    } else if (tipoNorm === 'pagos') {
      errorFiltros = validarFiltrosReportePagos(req.query);
    } else if (tipoNorm === 'caja') {
      errorFiltros = validarFiltrosReporteCaja(req.query);
    } else if (tipoNorm === 'asistencias') {
      errorFiltros = validarFiltrosReporteAsistencias(req.query);
    }

    if (errorFiltros) {
      return res.status(400).json({ error: errorFiltros });
    }

    const { contenidoCSV, filename } = await exportarReporteCSVService(tipoNorm, req.query);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(contenidoCSV);
  } catch (error) {
    console.error('Error al exportar reporte:', error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || 'Error interno del servidor' });
  }
};

const obtenerReporteAsistencias = async (req, res) => {
  try {
    const errorValidacion = validarFiltrosReporteAsistencias(req.query);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const reporte = await generarReporteAsistenciasService(req.query);
    return res.status(200).json(reporte);
  } catch (error) {
    console.error('Error al generar reporte de asistencias:', error);
    const status = error.status || 500;
    return res.status(status).json({ error: error.message || 'Error interno del servidor' });
  }
};

module.exports = {
  obtenerReporteSocios,
  obtenerReporteCaja,
  obtenerReportePagos,
  exportarReporte, 
  obtenerReporteAsistencias
};