const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { 
  obtenerHoyISOArgentina, 
  normalizarInicioDiaUTC,
  obtenerAnioMesActualArgentina  } = require('../utils/date.helper');

const aMoneda = (decimal) => Number(decimal.toFixed(2));

const calcularSaldoUbicacion = async (tx, ubicacion, filtroFecha = undefined) => {
  const whereFecha = filtroFecha ? { fecha: filtroFecha } : {};

  const [ingresosAgg, egresosAgg, transferenciasEntrantesAgg, transferenciasSalientesAgg] =
    await Promise.all([
      tx.movimientoCaja.aggregate({
        _sum: { monto: true },
        where: {
          origen: ubicacion,
          tipo: 'INGRESO',
          anulado: false,
          ...whereFecha
        }
      }),
      tx.movimientoCaja.aggregate({
        _sum: { monto: true },
        where: {
          origen: ubicacion,
          tipo: 'EGRESO',
          anulado: false,
          ...whereFecha
        }
      }),
      tx.movimientoCaja.aggregate({
        _sum: { monto: true },
        where: {
          destino: ubicacion,
          tipo: 'TRANSFERENCIA',
          anulado: false,
          ...whereFecha
        }
      }),
      tx.movimientoCaja.aggregate({
        _sum: { monto: true },
        where: {
          origen: ubicacion,
          tipo: 'TRANSFERENCIA',
          anulado: false,
          ...whereFecha
        }
      })
    ]);

  const ingresos = ingresosAgg._sum.monto || new Prisma.Decimal(0);
  const egresos = egresosAgg._sum.monto || new Prisma.Decimal(0);
  const transEntrantes = transferenciasEntrantesAgg._sum.monto || new Prisma.Decimal(0);
  const transSalientes = transferenciasSalientesAgg._sum.monto || new Prisma.Decimal(0);

  return ingresos.plus(transEntrantes).minus(egresos).minus(transSalientes);
};

const registrarEgresoService = async (datosEgreso, usuarioId) => {
  const fechaDate = normalizarInicioDiaUTC(datosEgreso.fecha);
  const concepto = datosEgreso.concepto.trim();
  const categoria = datosEgreso.categoria.trim();
  const medioPago = datosEgreso.medioPago.trim().toUpperCase();
  const origen = datosEgreso.origen.trim().toUpperCase();
  const montoDecimal = new Prisma.Decimal(String(datosEgreso.monto).trim());
  const numeroComprobante =
    datosEgreso.numeroComprobante && datosEgreso.numeroComprobante.trim().length > 0
      ? datosEgreso.numeroComprobante.trim()
      : null;

  return prisma.$transaction(async (tx) => {
    const saldoDisponible = await calcularSaldoUbicacion(tx, origen);

    if (montoDecimal.greaterThan(saldoDisponible)) {
      const error = new Error('Saldo insuficiente en el origen seleccionado.');
      error.status = 400;
      throw error;
    }

    const nuevoEgreso = await tx.movimientoCaja.create({
      data: {
        tipo: 'EGRESO',
        fecha: fechaDate,
        monto: montoDecimal,
        medioPago,
        concepto,
        categoria,
        origen,
        numeroComprobante,
        anulado: false,
        usuarioId,
      },
    });

    return {
      egreso: nuevoEgreso,
      saldoAnterior: saldoDisponible.toFixed(2),
      saldoActual: aMoneda(saldoDisponible.minus(montoDecimal)),
    };
  });
};

const realizarCierreCajaService = async (fechaInput, usuarioId) => {
  const fechaStr =
    fechaInput && String(fechaInput).trim().length > 0
      ? String(fechaInput).trim()
      : obtenerHoyISOArgentina();

  const inicioDiaUTC = normalizarInicioDiaUTC(fechaStr);
  const finDiaUTC = new Date(inicioDiaUTC.getTime() + 24 * 60 * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    const cierreExistente = await tx.cierreCaja.findUnique({
      where: { fecha: inicioDiaUTC },
    });

    if (cierreExistente) {
      const error = new Error('Ya existe un cierre para esta fecha.');
      error.status = 409;
      throw error;
    }

    const movimientosDelDia = await tx.movimientoCaja.findMany({
      where: {
        fecha: { gte: inicioDiaUTC, lt: finDiaUTC },
        cierreId: null,
      },
    });

    let totalIngresos = new Prisma.Decimal(0);
    let totalEgresos = new Prisma.Decimal(0);

    for (const mov of movimientosDelDia) {
      if (mov.anulado) continue;
      if (mov.tipo === 'INGRESO') totalIngresos = totalIngresos.plus(mov.monto);
      else if (mov.tipo === 'EGRESO') totalEgresos = totalEgresos.plus(mov.monto);
    }

    const resultadoNeto = totalIngresos.minus(totalEgresos);

    const [saldoCajaOperativa, saldoEfectivoGuardado, saldoDigital] = await Promise.all([
      calcularSaldoUbicacion(tx, 'CAJA_OPERATIVA', { lt: finDiaUTC }),
      calcularSaldoUbicacion(tx, 'EFECTIVO_GUARDADO', { lt: finDiaUTC }),
      calcularSaldoUbicacion(tx, 'DIGITAL', { lt: finDiaUTC }),
    ]);

    const nuevoCierre = await tx.cierreCaja.create({
      data: {
        fecha: inicioDiaUTC,
        usuarioId,
        totalIngresos,
        totalEgresos,
        resultadoNeto,
        saldoCajaOperativa,
        saldoEfectivoGuardado,
        saldoDigital,
      },
    });

    const idsMovimientos = movimientosDelDia.map((m) => m.id);
    if (idsMovimientos.length > 0) {
      await tx.movimientoCaja.updateMany({
        where: { id: { in: idsMovimientos } },
        data: { cierreId: nuevoCierre.id },
      });
    }

    return {
      cierre: nuevoCierre,
      movimientosSellados: idsMovimientos.length,
    };
  });
};

const obtenerCierreMensualService = async (anioInput, mesInput) => {
  const actualArg = obtenerAnioMesActualArgentina();

  const anio =
    anioInput !== undefined && String(anioInput).trim() !== ''
      ? Number(String(anioInput).trim())
      : actualArg.anio;

  const mes =
    mesInput !== undefined && String(mesInput).trim() !== ''
      ? Number(String(mesInput).trim())
      : actualArg.mes;

  const inicioMesUTC = new Date(Date.UTC(anio, mes - 1, 1));
  const inicioMesSiguienteUTC = new Date(Date.UTC(anio, mes, 1));

  const [movimientos, cantidadCierresDiarios] = await Promise.all([
    prisma.movimientoCaja.findMany({
      where: {
        fecha: {
          gte: inicioMesUTC,
          lt: inicioMesSiguienteUTC
        },
        anulado: false
      }
    }),
    prisma.cierreCaja.count({
      where: {
        fecha: {
          gte: inicioMesUTC,
          lt: inicioMesSiguienteUTC
        }
      }
    })
  ]);

  let totalIngresos = new Prisma.Decimal(0);
  let totalEgresos = new Prisma.Decimal(0);

  let fisicoIngresos = new Prisma.Decimal(0);
  let fisicoEgresos = new Prisma.Decimal(0);
  let digitalIngresos = new Prisma.Decimal(0);
  let digitalEgresos = new Prisma.Decimal(0);

  const mapaCategorias = new Map();

  for (const mov of movimientos) {
    if (mov.tipo === 'INGRESO') {
      totalIngresos = totalIngresos.plus(mov.monto);

      if (mov.medioPago === 'FISICO') {
        fisicoIngresos = fisicoIngresos.plus(mov.monto);
      } else if (mov.medioPago === 'DIGITAL') {
        digitalIngresos = digitalIngresos.plus(mov.monto);
      }
    } else if (mov.tipo === 'EGRESO') {
      totalEgresos = totalEgresos.plus(mov.monto);

      if (mov.medioPago === 'FISICO') {
        fisicoEgresos = fisicoEgresos.plus(mov.monto);
      } else if (mov.medioPago === 'DIGITAL') {
        digitalEgresos = digitalEgresos.plus(mov.monto);
      }

      const cat =
        mov.categoria && mov.categoria.trim() !== '' ? mov.categoria.trim() : 'Sin categoría';
      const acumuladoCat = mapaCategorias.get(cat) || new Prisma.Decimal(0);
      mapaCategorias.set(cat, acumuladoCat.plus(mov.monto));
    }
  }

  const resultadoNeto = totalIngresos.minus(totalEgresos);
  const fisicoNeto = fisicoIngresos.minus(fisicoEgresos);
  const digitalNeto = digitalIngresos.minus(digitalEgresos);

  const desglosePorCategoria = Array.from(mapaCategorias.entries())
    .map(([categoria, total]) => ({
      categoria,
      total: aMoneda(total)
    }))
    .sort((a, b) => Number(b.total) - Number(a.total));

  return {
    periodo: {
      anio,
      mes
    },
    totales: {
      totalIngresos: aMoneda(totalIngresos),
      totalEgresos: aMoneda(totalEgresos),
      resultadoNeto: aMoneda(resultadoNeto)
    },
    desglosePorCategoria,
    desglosePorMedioPago: {
      fisico: {
        ingresos: aMoneda(fisicoIngresos),
        egresos: aMoneda(fisicoEgresos),
        neto: aMoneda(fisicoNeto)
      },
      digital: {
        ingresos: aMoneda(digitalIngresos),
        egresos: aMoneda(digitalEgresos),
        neto: aMoneda(digitalNeto)
      }
    },
    cantidadCierresDiarios
  };
};

const obtenerSaldosActualesService = async () => {
  const [saldoCajaOperativaDec, saldoEfectivoGuardadoDec, saldoDigitalDec] = await Promise.all([
    calcularSaldoUbicacion(prisma, 'CAJA_OPERATIVA'),
    calcularSaldoUbicacion(prisma, 'EFECTIVO_GUARDADO'),
    calcularSaldoUbicacion(prisma, 'DIGITAL'),
  ]);

  const totalFisicoDec = saldoCajaOperativaDec.plus(saldoEfectivoGuardadoDec);
  const totalGeneralDec = totalFisicoDec.plus(saldoDigitalDec);

  return {
    saldoCajaOperativa: aMoneda(saldoCajaOperativaDec),
    saldoEfectivoGuardado: aMoneda(saldoEfectivoGuardadoDec),
    totalFisico: aMoneda(totalFisicoDec),
    saldoDigital: aMoneda(saldoDigitalDec),
    totalGeneral: aMoneda(totalGeneralDec)
  };
};

const consultarMovimientosCajaService = async (filtros = {}) => {
  const { desde, hasta, tipo, categoria, medioPago, origen } = filtros;
  const where = {};

  // Si no se mandan fechas, por defecto filtra los movimientos del día de hoy (hora Argentina)
  if (!desde && !hasta) {
    const inicioHoy = normalizarInicioDiaUTC(obtenerHoyISOArgentina());
    const finHoy = new Date(inicioHoy.getTime() + 24 * 60 * 60 * 1000);
    where.fecha = { gte: inicioHoy, lt: finHoy };
  } else {
    where.fecha = {};
    if (desde) {
      where.fecha.gte = normalizarInicioDiaUTC(String(desde).trim());
    }
    if (hasta) {
      const finHasta = normalizarInicioDiaUTC(String(hasta).trim());
      where.fecha.lt = new Date(finHasta.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  if (tipo) where.tipo = String(tipo).trim().toUpperCase();
  if (categoria) where.categoria = String(categoria).trim();
  if (medioPago) where.medioPago = String(medioPago).trim().toUpperCase();
  if (origen) where.origen = String(origen).trim().toUpperCase();

  return prisma.movimientoCaja.findMany({
    where,
    orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
  });
};

const registrarTransferenciaService = async (datosTransferencia, usuarioId) => {
  const fechaDate = normalizarInicioDiaUTC(datosTransferencia.fecha);
  const montoDecimal = new Prisma.Decimal(String(datosTransferencia.monto).trim());
  const origen = datosTransferencia.origen.trim().toUpperCase();
  const destino = datosTransferencia.destino.trim().toUpperCase();
  const concepto = datosTransferencia.concepto.trim();

  const medioPago = origen === 'DIGITAL' || destino === 'DIGITAL' ? 'DIGITAL' : 'FISICO';

  const resultado = await prisma.$transaction(async (tx) => {
    const cierreExistente = await tx.cierreCaja.findUnique({
      where: { fecha: fechaDate },
    });

    if (cierreExistente) {
      const error = new Error('No se puede registrar una transferencia en una fecha cuya caja ya fue cerrada.');
      error.status = 400;
      throw error;
    }

    const saldoOrigen = await calcularSaldoUbicacion(tx, origen);

    if (montoDecimal.greaterThan(saldoOrigen)) {
      const error = new Error('Saldo insuficiente en el origen seleccionado.');
      error.status = 400;
      throw error;
    }

    const movimiento = await tx.movimientoCaja.create({
      data: {
        tipo: 'TRANSFERENCIA',
        fecha: fechaDate,
        monto: montoDecimal,
        medioPago,
        concepto,
        origen,
        destino,
        anulado: false,
        usuarioId,
      },
    });

    const [saldoCajaOperativa, saldoEfectivoGuardado, saldoDigital] = await Promise.all([
      calcularSaldoUbicacion(tx, 'CAJA_OPERATIVA'),
      calcularSaldoUbicacion(tx, 'EFECTIVO_GUARDADO'),
      calcularSaldoUbicacion(tx, 'DIGITAL'),
    ]);

    const totalGeneral = saldoCajaOperativa
      .plus(saldoEfectivoGuardado)
      .plus(saldoDigital);

    return {
      movimiento,
      saldos: {
        saldoCajaOperativa: aMoneda(saldoCajaOperativa),
        saldoEfectivoGuardado: aMoneda(saldoEfectivoGuardado),
        saldoDigital: aMoneda(saldoDigital),
        totalGeneral: aMoneda(totalGeneral),
      },
    };
  });

  return resultado;
};

module.exports = {
  obtenerSaldosActualesService,
  consultarMovimientosCajaService,
  registrarTransferenciaService,
  registrarEgresoService,
  realizarCierreCajaService,
  obtenerCierreMensualService
};
