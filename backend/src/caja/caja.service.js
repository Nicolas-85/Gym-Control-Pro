const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');

const normalizarFechaUTC = (valorFecha) => {
  const soloFecha = String(valorFecha).split('T')[0];
  const [anio, mes, dia] = soloFecha.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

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
    const saldoDisponible = await calcularSaldoUbicacion(tx, origen);

    if (montoDecimal.greaterThan(saldoDisponible)) {
      const error = new Error("Saldo insuficiente en el origen seleccionado.");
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

const obtenerAnioMesActualArgentina = () => {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit'
  }).formatToParts(new Date());

  const anio = Number(partes.find((p) => p.type === 'year').value);
  const mes = Number(partes.find((p) => p.type === 'month').value);

  return { anio, mes };
};

const realizarCierreCajaService = async (fechaInput, usuarioId) => {
  const fechaStr =
    fechaInput && String(fechaInput).trim().length > 0
      ? String(fechaInput).trim()
      : obtenerFechaHoyArgentina();

  const inicioDiaUTC = normalizarFechaUTC(fechaStr);
  const finDiaUTC = new Date(inicioDiaUTC.getTime() + 24 * 60 * 60 * 1000);

  const resultado = await prisma.$transaction(async (tx) => {
    const cierreExistente = await tx.cierreCaja.findUnique({
      where: { fecha: inicioDiaUTC }
    });

    if (cierreExistente) {
      const error = new Error("Ya existe un cierre para esta fecha.");
      error.status = 409;
      throw error;
    }

    const movimientosDelDia = await tx.movimientoCaja.findMany({
      where: {
        fecha: {
          gte: inicioDiaUTC,
          lt: finDiaUTC
        },
        cierreId: null
      }
    });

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

    const [saldoCajaOperativa, saldoEfectivoGuardado, saldoDigital] = await Promise.all([
      calcularSaldoUbicacion(tx, 'CAJA_OPERATIVA', { lt: finDiaUTC }),
      calcularSaldoUbicacion(tx, 'EFECTIVO_GUARDADO', { lt: finDiaUTC }),
      calcularSaldoUbicacion(tx, 'DIGITAL', { lt: finDiaUTC })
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
      total: total.toFixed(2)
    }))
    .sort((a, b) => Number(b.total) - Number(a.total));

  return {
    periodo: {
      anio,
      mes
    },
    totales: {
      totalIngresos: totalIngresos.toFixed(2),
      totalEgresos: totalEgresos.toFixed(2),
      resultadoNeto: resultadoNeto.toFixed(2)
    },
    desglosePorCategoria,
    desglosePorMedioPago: {
      fisico: {
        ingresos: fisicoIngresos.toFixed(2),
        egresos: fisicoEgresos.toFixed(2),
        neto: fisicoNeto.toFixed(2)
      },
      digital: {
        ingresos: digitalIngresos.toFixed(2),
        egresos: digitalEgresos.toFixed(2),
        neto: digitalNeto.toFixed(2)
      }
    },
    cantidadCierresDiarios
  };
};

module.exports = {
  registrarEgresoService,
  realizarCierreCajaService,
  obtenerCierreMensualService
};