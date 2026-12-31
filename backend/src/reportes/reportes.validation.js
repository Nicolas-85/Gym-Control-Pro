const { esFechaValidaISO } = require('../utils/date.helper');

const TIPOS_REPORTE_VALIDOS = ['socios', 'pagos', 'caja', 'asistencias'];
const ESTADOS_SOCIO_VALIDOS = ['ACTIVO', 'INACTIVO'];
const ESTADOS_CUOTA_VALIDOS = ['VIGENTE', 'PROXIMO_A_VENCER', 'VENCIDO'];
const TIPOS_MOVIMIENTO_VALIDOS = ['INGRESO', 'EGRESO', 'TRANSFERENCIA'];
const MEDIOS_PAGO_VALIDOS = ['FISICO', 'DIGITAL'];
const ESTADOS_PAGO_VALIDOS = ['VALIDO', 'ANULADO'];

const validarTipoReporteExportar = (tipo) => {
  if (!tipo || typeof tipo !== 'string') {
    return "El tipo de reporte es obligatorio (socios, pagos, caja o asistencias).";
  }
  const tipoNorm = tipo.trim().toLowerCase();
  if (!TIPOS_REPORTE_VALIDOS.includes(tipoNorm)) {
    return "Tipo de reporte inválido. Valores permitidos: socios, pagos, caja, asistencias.";
  }
  return null;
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

const validarFiltrosReportePagos = (query) => {
  const { desde, hasta, socioId, documento, medioPago, estado } = query || {};

  if (desde !== undefined && String(desde).trim() !== '') {
    if (!esFechaValidaISO(String(desde).trim())) {
      return "La fecha 'desde' no es válida. Debe tener formato AAAA-MM-DD.";
    }
  }

  if (hasta !== undefined && String(hasta).trim() !== '') {
    if (!esFechaValidaISO(String(hasta).trim())) {
      return "La fecha 'hasta' no es válida. Debe tener formato AAAA-MM-DD.";
    }
  }

  if (
    desde !== undefined && String(desde).trim() !== '' &&
    hasta !== undefined && String(hasta).trim() !== ''
  ) {
    if (String(desde).trim() > String(hasta).trim()) {
      return "La fecha 'desde' no puede ser posterior a la fecha 'hasta'.";
    }
  }

  if (socioId !== undefined && String(socioId).trim() !== '') {
    const socioIdNum = Number(socioId);
    if (!Number.isInteger(socioIdNum) || socioIdNum <= 0) {
      return 'El ID del socio debe ser un número entero positivo.';
    }
  }

  if (documento !== undefined && typeof documento !== 'string') {
    return 'El documento del socio debe ser una cadena de texto.';
  }

  if (medioPago !== undefined && String(medioPago).trim() !== '') {
    const medioNormalizado = String(medioPago).trim().toUpperCase();
    if (!MEDIOS_PAGO_VALIDOS.includes(medioNormalizado)) {
      return 'El medio de pago no es válido. Debe ser FISICO o DIGITAL.';
    }
  }

  if (estado !== undefined && String(estado).trim() !== '') {
    const estadoNormalizado = String(estado).trim().toUpperCase();
    if (!ESTADOS_PAGO_VALIDOS.includes(estadoNormalizado)) {
      return 'El estado del pago no es válido. Debe ser VALIDO o ANULADO.';
    }
  }

  return null;
};

const validarFiltrosReporteAsistencias = (query) => {
  const { desde, hasta, socioId, documento, estado, estadoCuota } = query || {};

  if (desde !== undefined && String(desde).trim() !== '') {
    if (!esFechaValidaISO(String(desde).trim())) {
      return "La fecha 'desde' no es válida. Debe tener formato AAAA-MM-DD.";
    }
  }

  if (hasta !== undefined && String(hasta).trim() !== '') {
    if (!esFechaValidaISO(String(hasta).trim())) {
      return "La fecha 'hasta' no es válida. Debe tener formato AAAA-MM-DD.";
    }
  }

  if (
    desde !== undefined && String(desde).trim() !== '' &&
    hasta !== undefined && String(hasta).trim() !== ''
  ) {
    if (String(desde).trim() > String(hasta).trim()) {
      return "La fecha 'desde' no puede ser posterior a la fecha 'hasta'.";
    }
  }

  if (socioId !== undefined && String(socioId).trim() !== '') {
    const socioIdNum = Number(socioId);
    if (!Number.isInteger(socioIdNum) || socioIdNum <= 0) {
      return 'El ID del socio debe ser un número entero positivo.';
    }
  }

  if (documento !== undefined && typeof documento !== 'string') {
    return 'El documento del socio debe ser una cadena de texto.';
  }

  if (estado !== undefined && String(estado).trim() !== '') {
    const estadoNorm = String(estado).trim().toUpperCase();
    if (!ESTADOS_SOCIO_VALIDOS.includes(estadoNorm)) {
      return 'El estado del socio debe ser ACTIVO o INACTIVO.';
    }
  }

  if (estadoCuota !== undefined && String(estadoCuota).trim() !== '') {
    const estadoCuotaNorm = String(estadoCuota).trim().toUpperCase();
    if (!ESTADOS_CUOTA_VALIDOS.includes(estadoCuotaNorm)) {
      return 'El estado de cuota debe ser VIGENTE, PROXIMO_A_VENCER o VENCIDO.';
    }
  }

  return null;
};

module.exports = {
  validarTipoReporteExportar,
  validarFiltrosReporteSocios,
  validarFiltrosReporteCaja,
  validarFiltrosReportePagos,
  validarFiltrosReporteAsistencias
};