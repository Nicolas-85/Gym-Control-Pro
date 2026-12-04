const ESTADOS_SOCIO_VALIDOS = ['ACTIVO', 'INACTIVO'];
const ESTADOS_CUOTA_VALIDOS = ['VIGENTE', 'PROXIMO_A_VENCER', 'VENCIDO'];

const validarFiltrosReporteSocios = (query) => {
  const { estado, estadoCuota } = query || {};

  if (estado !== undefined && String(estado).trim() !== '') {
    const estadoNorm = String(estado).trim().toUpperCase();
    if (!ESTADOS_SOCIO_VALIDOS.includes(estadoNorm)) {
      return "El filtro estado debe ser ACTIVO o INACTIVO.";
    }
  }

  if (estadoCuota !== undefined && String(estadoCuota).trim() !== '') {
    const estadoCuotaNorm = String(estadoCuota).trim().toUpperCase();
    if (!ESTADOS_CUOTA_VALIDOS.includes(estadoCuotaNorm)) {
      return "El filtro estadoCuota debe ser VIGENTE, PROXIMO_A_VENCER o VENCIDO.";
    }
  }

  return null;
};

module.exports = { validarFiltrosReporteSocios };