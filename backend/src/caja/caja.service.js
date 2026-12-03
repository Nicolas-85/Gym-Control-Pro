const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');

const normalizarFechaUTC = (valorFecha) => {
  const soloFecha = String(valorFecha).split('T')[0];
  const [anio, mes, dia] = soloFecha.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

const registrarEgresoService = async (datosEgreso, usuarioId) => {
  const fechaDate = normalizarFechaUTC(datosEgreso.fecha);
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
    // Paso 1 — Calcular saldo actual del origen elegido (solo movimientos no anulados)
    const consultaIngresos = await tx.movimientoCaja.aggregate({
      _sum: { monto: true },
      where: {
        origen,
        tipo: 'INGRESO',
        anulado: false
      }
    });

    const consultaEgresos = await tx.movimientoCaja.aggregate({
      _sum: { monto: true },
      where: {
        origen,
        tipo: 'EGRESO',
        anulado: false
      }
    });

    const totalIngresos = consultaIngresos._sum.monto || new Prisma.Decimal(0);
    const totalEgresos = consultaEgresos._sum.monto || new Prisma.Decimal(0);
    const saldoDisponible = totalIngresos.minus(totalEgresos);

    // Paso 2 — Validar saldo suficiente
    if (montoDecimal.greaterThan(saldoDisponible)) {
      const error = new Error("Saldo insuficiente en el origen seleccionado.");
      error.status = 400;
      throw error;
    }

    // Paso 3 — Crear el egreso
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

const obtenerFechaHoyArgentina = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
};

const realizarCierreCajaService = async (fechaInput, usuarioId) => {
  const fechaStr =
    fechaInput && String(fechaInput).trim().length > 0
      ? String(fechaInput).trim()
      : obtenerFechaHoyArgentina();

  const inicioDiaUTC = normalizarFechaUTC(fechaStr);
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
      calcularSaldoOrigen('CAJA_OPERATIVA'),
      calcularSaldoOrigen('EFECTIVO_GUARDADO'),
      calcularSaldoOrigen('DIGITAL')
    ]);

    // Paso 4 — Guardar el cierre y sellar los movimientos del día
    const nuevoCierre = await tx.cierreCaja.create({
      data: {
        fecha: inicioDiaUTC,
        usuarioId,
        totalIngresos,
        totalEgresos,
        resultadoNeto,
        saldoCajaOperativa,
        saldoEfectivoGuardado,
        saldoDigital
      }
    });

    const idsMovimientos = movimientosDelDia.map((m) => m.id);

    if (idsMovimientos.length > 0) {
      await tx.movimientoCaja.updateMany({
        where: {
          id: { in: idsMovimientos }
        },
        data: {
          cierreId: nuevoCierre.id
        }
      });
    }

    return {
      cierre: nuevoCierre,
      movimientosSellados: idsMovimientos.length
    };
  });

  return resultado;
};

module.exports = { registrarEgresoService, realizarCierreCajaService };