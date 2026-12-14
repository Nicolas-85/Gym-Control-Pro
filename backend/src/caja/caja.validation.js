const MEDIOS_PAGO_VALIDOS = ['FISICO', 'DIGITAL'];
const ORIGENES_VALIDOS = ['CAJA_OPERATIVA', 'EFECTIVO_GUARDADO', 'DIGITAL'];

const esFechaValidaISO = (fechaStr) => {
  if (typeof fechaStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
    return false;
  }
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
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
  validarDatosTransferencia
};