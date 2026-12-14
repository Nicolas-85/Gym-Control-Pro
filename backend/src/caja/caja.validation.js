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

module.exports = {
  validarDatosEgreso,
  validarDatosCierre,
  validarQueryCierreMensual
};