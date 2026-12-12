const prisma = require('../config/prisma');

const normalizarFechaUTC = (valorFecha) => {
  if (valorFecha instanceof Date) {
    return new Date(Date.UTC(
      valorFecha.getUTCFullYear(),
      valorFecha.getUTCMonth(),
      valorFecha.getUTCDate()
    ));
  }
  const soloFecha = String(valorFecha).split('T')[0];
  const [anio, mes, dia] = soloFecha.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

const calcularNuevaFechaVencimiento = (fechaBase, frecuencia) => {
  const nuevaFecha = new Date(fechaBase.getTime());

  switch (frecuencia) {
    case 'DIARIO':
      nuevaFecha.setUTCDate(nuevaFecha.getUTCDate() + 1);
      break;
    case 'SEMANAL':
      nuevaFecha.setUTCDate(nuevaFecha.getUTCDate() + 7);
      break;
    case 'QUINCENAL':
      nuevaFecha.setUTCDate(nuevaFecha.getUTCDate() + 15);
      break;
    case 'MENSUAL': {
      const diaOriginal = nuevaFecha.getUTCDate();
      nuevaFecha.setUTCDate(1);
      nuevaFecha.setUTCMonth(nuevaFecha.getUTCMonth() + 1);
      const ultimoDiaMesDestino = new Date(
        Date.UTC(nuevaFecha.getUTCFullYear(), nuevaFecha.getUTCMonth() + 1, 0)
      ).getUTCDate();
      nuevaFecha.setUTCDate(Math.min(diaOriginal, ultimoDiaMesDestino));
      break;
    }
  }

  return nuevaFecha;
};

const registrarPagoService = async (datosPago, usuarioId) => {
  const socioId = Number(datosPago.socioId);
  const monto = Number(datosPago.monto);
  const medioPago = datosPago.medioPago.trim().toUpperCase();
  const frecuencia = datosPago.frecuencia.trim().toUpperCase();
  const fechaPagoDate = normalizarFechaUTC(datosPago.fechaPago);

  const socio = await prisma.socio.findUnique({
    where: { id: socioId }
  });

  if (!socio) {
    const error = new Error("Socio no encontrado.");
    error.status = 404;
    throw error;
  }

  if (socio.estado !== 'ACTIVO') {
    const error = new Error("No se puede registrar un pago en un socio inactivo.");
    error.status = 400;
    throw error;
  }

  let fechaBase = fechaPagoDate;
  if (socio.fechaVencimientoCuota) {
    const vencimientoActual = normalizarFechaUTC(socio.fechaVencimientoCuota);
    if (vencimientoActual.getTime() >= fechaPagoDate.getTime()) {
      fechaBase = vencimientoActual;
    }
  }

  const nuevaFechaVencimiento = calcularNuevaFechaVencimiento(fechaBase, frecuencia);

  const resultado = await prisma.$transaction(async (tx) => {
    const anio = fechaPagoDate.getUTCFullYear();
    const prefijo = `PAG-${anio}-`;

    const ultimoPagoAnio = await tx.pago.findFirst({
      where: {
        numeroComprobante: { startsWith: prefijo }
      },
      orderBy: {
        numeroComprobante: 'desc'
      }
    });

    let siguienteNumero = 1;
    if (ultimoPagoAnio) {
      const partes = ultimoPagoAnio.numeroComprobante.split('-');
      const ultimoCorrelativo = parseInt(partes[2], 10);
      if (!isNaN(ultimoCorrelativo)) {
        siguienteNumero = ultimoCorrelativo + 1;
      }
    }

    const numeroComprobante = `${prefijo}${String(siguienteNumero).padStart(4, '0')}`;

    const nuevoPago = await tx.pago.create({
      data: {
        socioId,
        fechaPago: fechaPagoDate,
        monto,
        medioPago,
        frecuencia,
        fechaVencimientoGenerada: nuevaFechaVencimiento,
        estado: 'VALIDO',
        numeroComprobante,
        usuarioId
      }
    });

    const socioActualizado = await tx.socio.update({
      where: { id: socioId },
      data: {
        fechaVencimientoCuota: nuevaFechaVencimiento,
        ultimaFrecuenciaPago: frecuencia
      }
    });

    const origenCaja = medioPago === 'FISICO' ? 'CAJA_OPERATIVA' : 'DIGITAL';

    const movimientoCaja = await tx.movimientoCaja.create({
      data: {
        tipo: 'INGRESO',
        monto,
        medioPago,
        concepto: `Pago de cuota - ${socio.nombre} ${socio.apellido}`,
        origen: origenCaja,
        numeroComprobante,
        pagoId: nuevoPago.id,
        usuarioId
      }
    });

    return {
      pago: nuevoPago,
      socio: socioActualizado,
      movimientoCaja
    };
  });

  return resultado;
};

const listarPagosService = async (filtros) => {
  const { socioId } = filtros || {};
  const where = {};

  if (socioId !== undefined && String(socioId).trim() !== '') {
    const socioIdNum = Number(socioId);

    const socioExiste = await prisma.socio.findUnique({
      where: { id: socioIdNum },
      select: { id: true }
    });

    if (!socioExiste) {
      const error = new Error("Socio no encontrado.");
      error.status = 404;
      throw error;
    }

    where.socioId = socioIdNum;
  }

  const pagos = await prisma.pago.findMany({
    where,
    include: {
      socio: {
        select: {
          id: true,
          nombre: true,
          apellido: true,
          documento: true
        }
      },
      usuario: {
        select: {
          id: true,
          nombre: true
        }
      }
    },
    orderBy: [
      { fechaPago: 'desc' },
      { id: 'desc' }
    ]
  });

  return pagos;
};

const anularPagoService = async (pagoIdParam, usuarioId) => {
  const pagoId = Number(pagoIdParam);

  const pago = await prisma.pago.findUnique({
    where: { id: pagoId },
    include: {
      socio: true,
      movimientoCaja: true
    }
  });

  if (!pago) {
    const error = new Error("Pago no encontrado.");
    error.status = 404;
    throw error;
  }

  if (pago.estado === 'ANULADO') {
    const error = new Error("El pago ya se encuentra anulado.");
    error.status = 400;
    throw error;
  }

  if (pago.movimientoCaja && pago.movimientoCaja.cierreId !== null) {
    const error = new Error("No se puede anular un pago cuyo movimiento pertenece a una caja ya cerrada.");
    error.status = 400;
    throw error;
  }

  const pagoPosterior = await prisma.pago.findFirst({
    where: {
      socioId: pago.socioId,
      estado: 'VALIDO',
      id: { not: pago.id },
      OR: [
        { fechaPago: { gt: pago.fechaPago } },
        {
          fechaPago: pago.fechaPago,
          id: { gt: pago.id }
        }
      ]
    }
  });

  if (pagoPosterior) {
    const error = new Error("No se puede anular el pago porque el socio tiene un pago posterior registrado.");
    error.status = 400;
    throw error;
  }

  const resultado = await prisma.$transaction(async (tx) => {
    const pagoAnulado = await tx.pago.update({
      where: { id: pago.id },
      data: { estado: 'ANULADO' }
    });

    const ultimoPagoValidoPrevio = await tx.pago.findFirst({
      where: {
        socioId: pago.socioId,
        estado: 'VALIDO',
        id: { not: pago.id }
      },
      orderBy: [
        { fechaPago: 'desc' },
        { id: 'desc' }
      ]
    });

    const socioActualizado = await tx.socio.update({
      where: { id: pago.socioId },
      data: {
        fechaVencimientoCuota: ultimoPagoValidoPrevio
          ? ultimoPagoValidoPrevio.fechaVencimientoGenerada
          : null,
        ultimaFrecuenciaPago: ultimoPagoValidoPrevio
          ? ultimoPagoValidoPrevio.frecuencia
          : null
      }
    });

    const origenCaja = pago.movimientoCaja
      ? pago.movimientoCaja.origen
      : (pago.medioPago === 'FISICO' ? 'CAJA_OPERATIVA' : 'DIGITAL');

    const movimientoCompensatorio = await tx.movimientoCaja.create({
      data: {
        tipo: 'EGRESO',
        monto: pago.monto,
        medioPago: pago.medioPago,
        concepto: `Anulación de pago ${pago.numeroComprobante} - ${pago.socio.nombre} ${pago.socio.apellido}`,
        categoria: 'ANULACION_PAGO',
        origen: origenCaja,
        numeroComprobante: pago.numeroComprobante,
        usuarioId
      }
    });

    return {
      pago: pagoAnulado,
      socio: socioActualizado,
      movimientoCompensatorio
    };
  });

  return resultado;
};

module.exports = {
  registrarPagoService,
  listarPagosService,
  anularPagoService
};