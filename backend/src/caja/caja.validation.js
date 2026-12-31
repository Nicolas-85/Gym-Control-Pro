const TIPOS_VALIDOS = ['INGRESO', 'EGRESO', 'TRANSFERENCIA'];
const MEDIOS_PAGO_VALIDOS = ['FISICO', 'DIGITAL'];
const ORIGENES_VALIDOS = ['CAJA_OPERATIVA', 'EFECTIVO_GUARDADO', 'DIGITAL'];
const {esFechaValidaISO} = require('../utils/date.helper');

const validarFiltrosMovimientos = (query = {}) => {
  const { desde, hasta, tipo, medioPago, origen } = query;

  if (desde && !esFechaValidaISO(String(desde).trim())) {
    return "La fecha 'desde' no es válida. Debe tener formato AAAA-MM-DD.";
  }

  if (hasta && !esFechaValidaISO(String(hasta).trim())) {
    return "La fecha 'hasta' no es válida. Debe tener formato AAAA-MM-DD.";
  }

  if (desde && hasta && String(desde).trim() > String(hasta).trim()) {
    return "La fecha 'desde' no puede ser posterior a la fecha 'hasta'.";
  }

  if (tipo && !TIPOS_VALIDOS.includes(String(tipo).trim().toUpperCase())) {
    return 'El tipo de movimiento no es válido. Debe ser INGRESO, EGRESO o TRANSFERENCIA.';
  }

  if (medioPago && !MEDIOS_PAGO_VALIDOS.includes(String(medioPago).trim().toUpperCase())) {
    return 'El medio de pago no es válido. Debe ser FISICO o DIGITAL.';
  }

  if (origen && !ORIGENES_VALIDOS.includes(String(origen).trim().toUpperCase())) {
    return 'El origen no es válido. Debe ser CAJA_OPERATIVA, EFECTIVO_GUARDADO o DIGITAL.';
  }

  return null;
};

const esMontoDecimalValido = (monto) => {
  if (monto === undefined || monto === null || typeof monto === 'boolean' || monto === '') {
    return false;
  }
  const montoStr = String(monto).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(montoStr)) {
    return false;
  }
  const montoNum = Number(montoStr);
  return montoNum > 0 && montoNum <= 99999999.99;
};

const validarDatosEgreso = (data) => {
  const { fecha, concepto, categoria, monto, medioPago, origen, numeroComprobante } = data || {};

  if (!esFechaValidaISO(fecha)) {
    return "La fecha es obligatoria, debe ser correcta y tener un formato válido (AAAA-MM-DD).";
  }

  if (!concepto || typeof concepto !== 'string' || concepto.trim().length === 0) {
    return "El concepto del egreso es obligatorio.";
  }

  if (!categoria || typeof categoria !== 'string' || categoria.trim().length === 0) {
    return "La categoría del egreso es obligatoria.";
  }

  if (!esMontoDecimalValido(monto)) {
    return "El monto es obligatorio y debe ser un número mayor a 0 con hasta 2 decimales.";
  }

  if (!medioPago || typeof medioPago !== 'string' || !MEDIOS_PAGO_VALIDOS.includes(medioPago.trim().toUpperCase())) {
    return "Debe seleccionar un medio de pago válido (Físico o Digital).";
  }

  if (!origen || typeof origen !== 'string' || !ORIGENES_VALIDOS.includes(origen.trim().toUpperCase())) {
    return "Debe seleccionar un origen de fondos válido (Caja Operativa, Efectivo Guardado o Digital).";
  }

  if (numeroComprobante !== undefined && numeroComprobante !== null && typeof numeroComprobante !== 'string') {
    return "El número de comprobante debe ser un texto válido.";
  }

  return null;
};

const validarDatosCierre = (data) => {
  const { fecha } = data || {};

  if (fecha === undefined || fecha === null || fecha === '') {
    return null;
  }

  if (!esFechaValidaISO(fecha)) {
    return "La fecha del cierre debe ser correcta y tener un formato válido (AAAA-MM-DD).";
  }

  return null;
};

const validarQueryCierreMensual = (query) => {
  const { anio, mes } = query || {};

  if (anio !== undefined && String(anio).trim() !== '') {
    const anioStr = String(anio).trim();
    if (!/^\d{4}$/.test(anioStr)) {
      return "El año debe ser un número entero de 4 dígitos (ej. 2026).";
    }
    const anioNum = Number(anioStr);
    if (anioNum < 2000 || anioNum > 2100) {
      return "El año ingresado está fuera de un rango válido.";
    }
  }

  if (mes !== undefined && String(mes).trim() !== '') {
    const mesStr = String(mes).trim();
    if (!/^\d{1,2}$/.test(mesStr)) {
      return "El mes debe ser un número entero entre 1 y 12.";
    }
    const mesNum = Number(mesStr);
    if (mesNum < 1 || mesNum > 12) {
      return "El mes debe estar entre 1 y 12.";
    }
  }

  return null;
};

const validarDatosTransferencia = (data) => {
  const { fecha, monto, origen, destino, concepto } = data || {};

  if (!esFechaValidaISO(fecha)) {
    return "La fecha es obligatoria, debe ser correcta y tener un formato válido (AAAA-MM-DD).";
  }

  if (!esMontoDecimalValido(monto)) {
    return "El monto es obligatorio y debe ser un número mayor a 0 con hasta 2 decimales.";
  }

  if (!origen || typeof origen !== 'string' || !ORIGENES_VALIDOS.includes(origen.trim().toUpperCase())) {
    return "Debe seleccionar un origen válido (CAJA_OPERATIVA, EFECTIVO_GUARDADO o DIGITAL).";
  }

  if (!destino || typeof destino !== 'string' || !ORIGENES_VALIDOS.includes(destino.trim().toUpperCase())) {
    return "Debe seleccionar un destino válido (CAJA_OPERATIVA, EFECTIVO_GUARDADO o DIGITAL).";
  }

  if (!concepto || typeof concepto !== 'string' || concepto.trim().length === 0) {
    return "El concepto de la transferencia es obligatorio.";
  }

  if (origen.trim().toUpperCase() === destino.trim().toUpperCase()) {
    return "El origen y el destino de la transferencia deben ser distintos.";
  }

  return null;
};

module.exports = {
  validarDatosEgreso,
  validarDatosCierre,
  validarDatosTransferencia,
  validarFiltrosMovimientos,
  validarQueryCierreMensual,
};