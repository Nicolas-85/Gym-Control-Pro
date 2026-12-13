const { esFechaValidaISO } = require('../utils/date.helper');

const MEDIOS_PAGO_VALIDOS = ['FISICO', 'DIGITAL'];
const FRECUENCIAS_VALIDAS = ['DIARIO', 'SEMANAL', 'QUINCENAL', 'MENSUAL'];

const validarDatosPago = (data) => {
  const { socioId, fechaPago, monto, medioPago, frecuencia } = data || {};

  if (socioId === undefined || socioId === null || socioId === '') {
    return "Debe seleccionar un socio para registrar el pago.";
  }

  const socioIdNum = Number(socioId);
  if (!Number.isInteger(socioIdNum) || socioIdNum <= 0) {
    return "El socio seleccionado no es válido.";
  }

  if (!esFechaValidaISO(fechaPago)) {
    return "La fecha de pago es obligatoria, debe corresponder a una fecha real y tener un formato válido (AAAA-MM-DD).";
  }

  if (
    monto === undefined ||
    monto === null ||
    typeof monto === 'boolean' ||
    String(monto).includes('.') ||
    !Number.isInteger(Number(monto)) ||
    Number(monto) <= 0
  ) {
    return "El monto es obligatorio y debe ser un número entero mayor a 0.";
  }

  if (!medioPago || typeof medioPago !== 'string' || !MEDIOS_PAGO_VALIDOS.includes(medioPago.trim().toUpperCase())) {
    return "El medioPago es obligatorio y debe ser FISICO o DIGITAL.";
  }

  if (!frecuencia || typeof frecuencia !== 'string' || !FRECUENCIAS_VALIDAS.includes(frecuencia.trim().toUpperCase())) {
    return "La frecuencia es obligatoria y debe ser DIARIO, SEMANAL, QUINCENAL o MENSUAL.";
  }

  return null;
};

const validarFiltrosHistorialPagos = (query) => {
  const { socioId } = query || {};

  if (socioId !== undefined && String(socioId).trim() !== '') {
    const idNum = Number(socioId);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      return "El número de socio seleccionado, no es válido.";
    }
  }

  return null;
};

const validarIdPago = (idParam) => {
  const idNum = Number(idParam);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    return "El identificador del pago no es válido.";
  }
  return null;
};

module.exports = {
  validarDatosPago,
  validarFiltrosHistorialPagos,
  validarIdPago
};