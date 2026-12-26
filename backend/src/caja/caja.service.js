const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { obtenerHoyISOArgentina, normalizarInicioDiaUTC } = require('../utils/date.helper');

const calcularSaldoUbicacion = async (db, ubicacion) => {
  const [ingresosAgg, transEntrantesAgg, egresosAgg, transSalientesAgg] = await Promise.all([
    db.movimientoCaja.aggregate({
      _sum: { monto: true },
      where: { origen: ubicacion, tipo: 'INGRESO', anulado: false },
    }),
    db.movimientoCaja.aggregate({
      _sum: { monto: true },
      where: { destino: ubicacion, tipo: 'TRANSFERENCIA', anulado: false },
    }),
    db.movimientoCaja.aggregate({
      _sum: { monto: true },
      where: { origen: ubicacion, tipo: 'EGRESO', anulado: false },
    }),
    db.movimientoCaja.aggregate({
      _sum: { monto: true },
      where: { origen: ubicacion, tipo: 'TRANSFERENCIA', anulado: false },
    }),
  ]);

  const ingresos = ingresosAgg._sum.monto || new Prisma.Decimal(0);
  const entrantes = transEntrantesAgg._sum.monto || new Prisma.Decimal(0);
  const egresos = egresosAgg._sum.monto || new Prisma.Decimal(0);
  const salientes = transSalientesAgg._sum.monto || new Prisma.Decimal(0);

  return ingresos.plus(entrantes).minus(egresos).minus(salientes);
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
  
      const resultado = await prisma.$transaction(async (tx) => {
    const cierreExistente = await tx.cierreCaja.findUnique({
      where: { fecha: fechaDate }
    });

    if (cierreExistente) {
      const error = new Error("No se puede registrar una transferencia en una fecha cuya caja ya fue cerrada.");
      error.status = 400;
      throw error;
    }

    const saldoOrigen = await calcularSaldoUbicacion(tx, origen);

    if (montoDecimal.greaterThan(saldoOrigen)) {
      const error = new Error("Saldo insuficiente en el origen seleccionado.");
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
        usuarioId
      }
    });
    return {
      egreso: nuevoEgreso,
      saldoAnterior: saldoDisponible.toFixed(2),
      saldoActual: saldoDisponible.minus(montoDecimal).toFixed(2)
    };
  });

  return resultado;
};

const realizarCierreCajaService = async (fechaInput, usuarioId) => {
  const fechaStr =
    fechaInput && String(fechaInput).trim().length > 0
      ? String(fechaInput).trim()
      : obtenerHoyISOArgentina();

  const inicioDiaUTC = normalizarInicioDiaUTC(fechaStr);
  const finDiaUTC = new Date(inicioDiaUTC.getTime() + 24 * 60 * 60 * 1000);

  const resultado = await prisma.$transaction(async (tx) => {
    // Paso 1 — Verificar que no exista ya un cierre para esa fecha
    const cierreExistente = await tx.cierreCaja.findUnique({
      where: { fecha: inicioDiaUTC }
    });

    if (cierreExistente) {
      const error = new Error("Ya existe un cierre para esta fecha.");
      error.status = 409;
      throw error;
    }

    // Paso 2 — Juntar los movimientos del día que todavía no tengan cierreId asignado
    const movimientosDelDia = await tx.movimientoCaja.findMany({
      where: {
        fecha: {
          gte: inicioDiaUTC,
          lt: finDiaUTC
        },
        cierreId: null
      }
    });

    // Paso 3a — Calcular totales del día (ignorando movimientos anulados)
    let totalIngresos = new Prisma.Decimal(0);
    let totalEgresos = new Prisma.Decimal(0);

    for (const mov of movimientosDelDia) {
      if (mov.anulado) continue;

      if (mov.tipo === 'INGRESO') {
        totalIngresos = totalIngresos.plus(mov.monto);
      } else if (mov.tipo === 'EGRESO') {
        totalEgresos = totalEgresos.plus(mov.monto);
      }
    }

    const resultadoNeto = totalIngresos.minus(totalEgresos);

    // Paso 3b — Calcular saldos discriminados por origen hasta el cierre de ese día
    const calcularSaldoOrigen = async (origen) => {
      const [ingresosAgg, egresosAgg] = await Promise.all([
        tx.movimientoCaja.aggregate({
          _sum: { monto: true },
          where: {
            origen,
            tipo: 'INGRESO',
            anulado: false,
            fecha: { lt: finDiaUTC }
          }
        }),
        tx.movimientoCaja.aggregate({
          _sum: { monto: true },
          where: {
            origen,
            tipo: 'EGRESO',
            anulado: false,
            fecha: { lt: finDiaUTC }
          }
        })
      ]);

      const ing = ingresosAgg._sum.monto || new Prisma.Decimal(0);
      const egr = egresosAgg._sum.monto || new Prisma.Decimal(0);
      return ing.minus(egr);
    };
    const [saldoCajaOperativa, saldoEfectivoGuardado, saldoDigital] = await Promise.all([
      calcularSaldoUbicacion(tx, 'CAJA_OPERATIVA'),
      calcularSaldoUbicacion(tx, 'EFECTIVO_GUARDADO'),
      calcularSaldoUbicacion(tx, 'DIGITAL')
    ]);

    const totalGeneral = saldoCajaOperativa
      .plus(saldoEfectivoGuardado)
      .plus(saldoDigital);

    return {
      movimiento,
      saldos: {
        saldoCajaOperativa: saldoCajaOperativa.toFixed(2),
        saldoEfectivoGuardado: saldoEfectivoGuardado.toFixed(2),
        saldoDigital: saldoDigital.toFixed(2),
        totalGeneral: totalGeneral.toFixed(2)
      }
    };
  });

  return resultado;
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
    saldoCajaOperativa: Number(saldoCajaOperativaDec.toFixed(2)),
    saldoEfectivoGuardado: Number(saldoEfectivoGuardadoDec.toFixed(2)),
    totalFisico: Number(totalFisicoDec.toFixed(2)),
    saldoDigital: Number(saldoDigitalDec.toFixed(2)),
    totalGeneral: Number(totalGeneralDec.toFixed(2)),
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
        saldoCajaOperativa: saldoCajaOperativa.toFixed(2),
        saldoEfectivoGuardado: saldoEfectivoGuardado.toFixed(2),
        saldoDigital: saldoDigital.toFixed(2),
        totalGeneral: totalGeneral.toFixed(2),
      },
    };
  });

  return resultado;
};

module.exports = {
  registrarEgresoService,
  realizarCierreCajaService,
  obtenerSaldosActualesService,
  consultarMovimientosCajaService,
  registrarTransferenciaService,
};
