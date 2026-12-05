const prisma = require('../config/prisma');
const { calcularEstadoCuota, calcularEstadoApto } = require('../utils/date.helper');

const registrarIngresoSocioService = async (documento, usuarioId) => {
  const socio = await prisma.socio.findUnique({
    where: { documento: String(documento).trim() },
  });

  if (!socio) {
    const error = new Error('Socio no registrado.');
    error.statusCode = 404;
    throw error;
  }

  const estadoCuotaCalculado = calcularEstadoCuota(
    socio.fechaVencimientoCuota,
    socio.ultimaFrecuenciaPago
  );

  const estadoApto = calcularEstadoApto(socio.aptoFechaVencimiento);

  await prisma.ingreso.create({
    data: {
      socioId: socio.id,
      usuarioId: usuarioId,
      estadoSocioAlIngresar: socio.estado,
      estadoCuotaAlIngresar: estadoCuotaCalculado,
    },
  });

  const avisos = [];
  if (socio.estado === 'INACTIVO') {
    avisos.push('Socio inactivo.');
  }
  if (estadoCuotaCalculado === 'VENCIDO') {
    avisos.push('Cuota vencida.');
  } else if (estadoCuotaCalculado === 'PROXIMO_A_VENCER') {
    avisos.push('Cuota próxima a vencer.');
  }
  if(estadoApto === 'VENCIDO'){
    avisos.push("Apto físico vencido")
  }else if (estadoApto === 'NO_PRESENTADO'){
    avisos.push("Apto físico no presentado")
  }

  const mensaje =
    avisos.length === 0
      ? 'Ingreso registrado correctamente.'
      : `Ingreso registrado – ${avisos.join(' ')}`;

  return {
    nombre: socio.nombre,
    apellido: socio.apellido,
    estadoSocio: socio.estado,
    estadoCuota: estadoCuotaCalculado,
    estadoApto: estadoApto,
    mensaje,
  };
};

module.exports = { registrarIngresoSocioService };