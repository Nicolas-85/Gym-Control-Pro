const registrarTransferenciaService = async (datosTransferencia, usuarioId) => {
  const fechaDate = normalizarFechaUTC(datosTransferencia.fecha);
  const montoDecimal = new Prisma.Decimal(String(datosTransferencia.monto).trim());
  const origen = datosTransferencia.origen.trim().toUpperCase();
  const destino = datosTransferencia.destino.trim().toUpperCase();
  const concepto = datosTransferencia.concepto.trim();

  const medioPago = origen === 'DIGITAL' || destino === 'DIGITAL' ? 'DIGITAL' : 'FISICO';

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