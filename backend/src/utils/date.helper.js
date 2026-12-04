function calcularEstadoCuota(fechaVencimientoCuota, ultimaFrecuenciaPago) {
  if (!fechaVencimientoCuota) {
    return 'VENCIDO';
  }

  // 1. Obtener la fecha de hoy en hora Argentina y anclarla a 00:00:00 UTC
  const hoyStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const [anioHoy, mesHoy, diaHoy] = hoyStr.split('-').map(Number);
  const hoyUTC = new Date(Date.UTC(anioHoy, mesHoy - 1, diaHoy));

  // 2. Extraer año, mes y día UTC de la fecha @db.Date de PostgreSQL sin corrimiento horario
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
}

module.exports = { calcularEstadoCuota };