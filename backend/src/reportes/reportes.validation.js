const ESTADOS_SOCIO_VALIDOS = ['ACTIVO', 'INACTIVO'];
const ESTADOS_CUOTA_VALIDOS = ['VIGENTE', 'PROXIMO_A_VENCER', 'VENCIDO'];
const TIPOS_MOVIMIENTO_VALIDOS = ['INGRESO', 'EGRESO', 'TRANSFERENCIA'];
const MEDIOS_PAGO_VALIDOS = ['FISICO', 'DIGITAL'];

const esFechaValidaISO = (fechaStr) => {
  if (typeof fechaStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fechaStr.trim())) {
    return false;
  }
  const [anio, mes, dia] = fechaStr.trim().split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
};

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

const validarFiltrosReporteCaja = (query) => {
  const { desde, hasta, tipo, medioPago } = query || {};

  const tieneDesde = desde !== undefined && String(desde).trim() !== '';
  const tieneHasta = hasta !== undefined && String(hasta).trim() !== '';

  if (tieneDesde && !esFechaValidaISO(String(desde))) {
    return "El parámetro 'Desde' debe ser una fecha válida con formato AAAA-MM-DD.";
  }

  if (tieneHasta && !esFechaValidaISO(String(hasta))) {
    return "El parámetro 'Hasta' debe ser una fecha válida con formato AAAA-MM-DD.";
  }

  if (tieneDesde && tieneHasta && String(desde).trim() > String(hasta).trim()) {
    return "La fecha 'Desde' no puede ser posterior a la fecha 'Hasta'.";
  }

  if (tipo !== undefined && String(tipo).trim() !== '') {
    const tipoNorm = String(tipo).trim().toUpperCase();
    if (!TIPOS_MOVIMIENTO_VALIDOS.includes(tipoNorm)) {
      return "El filtro 'Tipo' debe ser INGRESO, EGRESO o TRANSFERENCIA.";
    }
  }

  if (medioPago !== undefined && String(medioPago).trim() !== '') {
    const medioNorm = String(medioPago).trim().toUpperCase();
    if (!MEDIOS_PAGO_VALIDOS.includes(medioNorm)) {
      return "El filtro 'Medio de pago' debe ser FISICO o DIGITAL.";
    }
  }

  return null;
};

module.exports = { validarFiltrosReporteSocios, validarFiltrosReporteCaja };