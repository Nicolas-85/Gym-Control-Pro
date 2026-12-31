const normalizarInicioDiaUTC = (fechaStr) => {
  const [anio, mes, dia] = fechaStr.trim().split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

const obtenerHoyISOArgentina = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
};

const obtenerHoyUTCArgentina = () => {
  const [anioHoy, mesHoy, diaHoy] = obtenerHoyISOArgentina().split('-').map(Number);
  return new Date(Date.UTC(anioHoy, mesHoy - 1, diaHoy));
};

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

function calcularEstadoCuota(fechaVencimientoCuota, ultimaFrecuenciaPago) {
  if (!fechaVencimientoCuota) {
    return 'VENCIDO';
  }

  const hoyUTC = obtenerHoyUTCArgentina();
  const fechaRaw = new Date(fechaVencimientoCuota);
  const fechaVencUTC = new Date(
    Date.UTC(fechaRaw.getUTCFullYear(), fechaRaw.getUTCMonth(), fechaRaw.getUTCDate())
  );

  // Recién pasa a VENCIDO al día siguiente (cuando fechaVencUTC < hoyUTC)
  if (fechaVencUTC < hoyUTC) {
    return 'VENCIDO';
  }

  const diferenciaMs = fechaVencUTC.getTime() - hoyUTC.getTime();
  const diasRestantes = Math.round(diferenciaMs / (1000 * 60 * 60 * 24));

  let diasProximoAVencer = 0;
  switch (ultimaFrecuenciaPago) {
    case 'SEMANAL':
      diasProximoAVencer = 1;
      break;
    case 'QUINCENAL':
      diasProximoAVencer = 3;
      break;
    case 'MENSUAL':
      diasProximoAVencer = 5;
      break;
    case 'DIARIO':
    default:
      diasProximoAVencer = 0;
      break;
  }

  if (diasProximoAVencer > 0 && diasRestantes <= diasProximoAVencer) {
    return 'PROXIMO_A_VENCER';
  }

  return 'VIGENTE';
};

function calcularEstadoApto(aptoFechaVencimiento) {
  if (!aptoFechaVencimiento) {
    return 'NO_PRESENTADO';
  }

  const hoyUTC = obtenerHoyUTCArgentina();
  const fechaRaw = new Date(aptoFechaVencimiento);
  const fechaVencUTC = new Date(
    Date.UTC(fechaRaw.getUTCFullYear(), fechaRaw.getUTCMonth(), fechaRaw.getUTCDate())
  );

  if (fechaVencUTC < hoyUTC) {
    return 'VENCIDO';
  }

  return 'VIGENTE';
};

const parsearFechaUTC = (fechaStr) => {
  const [anio, mes, dia] = fechaStr.trim().split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

const obtenerAnioMesActualArgentina = () => {
const [anio, mes] = obtenerHoyISOArgentina().split('-').map(Number);
  return { anio, mes };
};

module.exports = { 
  calcularEstadoCuota, 
  calcularEstadoApto,
  obtenerHoyISOArgentina,
  esFechaValidaISO,
  parsearFechaUTC, 
  normalizarInicioDiaUTC,
  obtenerAnioMesActualArgentina
 };