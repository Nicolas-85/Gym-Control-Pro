const prisma = require('../config/prisma');
const { calcularEstadoCuota } = require('../utils/date.helper'); 

const generarReporteSociosService = async (filtros) => {
  const { estado, estadoCuota } = filtros || {};
  const where = {};

  if (estado && String(estado).trim() !== '') {
    where.estado = String(estado).trim().toUpperCase();
  }

  const socios = await prisma.socio.findMany({
    where,
    orderBy: [
      { apellido: 'asc' },
      { nombre: 'asc' }
    ]
  });

  const reporte = socios.map((socio) => ({
    id: socio.id,
    nombre: socio.nombre,
    apellido: socio.apellido,
    documento: socio.documento,
    telefono: socio.telefono,
    email: socio.email,
    estado: socio.estado,
    estadoCuota: calcularEstadoCuota(socio.fechaVencimientoCuota, socio.ultimaFrecuenciaPago),
    fechaVencimiento: socio.fechaVencimientoCuota,
    ultimaFrecuenciaPago: socio.ultimaFrecuenciaPago
  }));

  if (estadoCuota && String(estadoCuota).trim() !== '') {
    const estadoCuotaFiltro = String(estadoCuota).trim().toUpperCase();
    return reporte.filter((item) => item.estadoCuota === estadoCuotaFiltro);
  }

  return reporte;
};

module.exports = { generarReporteSociosService };