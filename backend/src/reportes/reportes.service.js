const { Prisma } = require('@prisma/client');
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

const normalizarInicioDiaUTC = (fechaStr) => {
  const [anio, mes, dia] = fechaStr.trim().split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

const generarReporteCajaService = async (filtros) => {
  const { desde, hasta, tipo, categoria, medioPago } = filtros || {};
  const where = {};

  if ((desde && String(desde).trim() !== '') || (hasta && String(hasta).trim() !== '')) {
    where.fecha = {};

    if (desde && String(desde).trim() !== '') {
      where.fecha.gte = normalizarInicioDiaUTC(String(desde));
    }

    if (hasta && String(hasta).trim() !== '') {
      const inicioHastaUTC = normalizarInicioDiaUTC(String(hasta));
      where.fecha.lt = new Date(inicioHastaUTC.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  if (tipo && String(tipo).trim() !== '') {
    where.tipo = String(tipo).trim().toUpperCase();
  }

  if (categoria && String(categoria).trim() !== '') {
    where.categoria = {
      contains: String(categoria).trim(),
      mode: 'insensitive'
    };
  }

  if (medioPago && String(medioPago).trim() !== '') {
    where.medioPago = String(medioPago).trim().toUpperCase();
  }

  const movimientos = await prisma.movimientoCaja.findMany({
    where,
    include: {
      usuario: {
        select: { id: true, nombre: true }
      }
    },
    orderBy: [
      { fecha: 'desc' },
      { id: 'desc' }
    ]
  });

  let totalIngresos = new Prisma.Decimal(0);
  let totalEgresos = new Prisma.Decimal(0);

  for (const mov of movimientos) {
    if (mov.anulado) continue;

    if (mov.tipo === 'INGRESO') {
      totalIngresos = totalIngresos.plus(mov.monto);
    } else if (mov.tipo === 'EGRESO') {
      totalEgresos = totalEgresos.plus(mov.monto);
    }
  }

  const resultadoNeto = totalIngresos.minus(totalEgresos);

  return {
    movimientos,
    totales: {
      totalIngresos,
      totalEgresos,
      resultadoNeto
    }
  };
};

module.exports = { generarReporteSociosService, generarReporteCajaService };