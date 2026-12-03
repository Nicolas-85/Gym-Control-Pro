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

module.exports = { registrarEgresoService };