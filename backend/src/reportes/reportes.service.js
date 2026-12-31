const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { calcularEstadoCuota, normalizarInicioDiaUTC, obtenerHoyISOArgentina } = require('../utils/date.helper');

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

const generarReportePagosService = async (filtros) => {
  const { desde, hasta, socioId, documento, medioPago, estado } = filtros || {};
  const where = {};

  if (
    (desde !== undefined && String(desde).trim() !== '') ||
    (hasta !== undefined && String(hasta).trim() !== '')
  ) {
    where.fechaPago = {};

    if (desde !== undefined && String(desde).trim() !== '') {
      where.fechaPago.gte = normalizarInicioDiaUTC(String(desde));
    }

    if (hasta !== undefined && String(hasta).trim() !== '') {
      const finHastaUTC = normalizarInicioDiaUTC(String(hasta));
      finHastaUTC.setUTCHours(23, 59, 59, 999);
      where.fechaPago.lte = finHastaUTC;
    }
  }

  if (socioId !== undefined && String(socioId).trim() !== '') {
    where.socioId = Number(socioId);
  }

  if (documento !== undefined && String(documento).trim() !== '') {
    where.socio = {
      documento: {
        contains: String(documento).trim(),
      },
    };
  }

  if (medioPago !== undefined && String(medioPago).trim() !== '') {
    where.medioPago = String(medioPago).trim().toUpperCase();
  }

  if (estado !== undefined && String(estado).trim() !== '') {
    where.estado = String(estado).trim().toUpperCase();
  }

  const pagos = await prisma.pago.findMany({
    where,
    include: {
      socio: {
        select: {
          id: true,
          nombre: true,
          apellido: true,
          documento: true,
        },
      },
      usuario: {
        select: {
          id: true,
          nombre: true,
        },
      },
    },
    orderBy: [
      { fechaPago: 'desc' },
      { id: 'desc' },
    ],
  });

  const totales = pagos.reduce(
    (acc, pago) => {
      if (pago.estado === 'VALIDO') {
        acc.cantidadValidos += 1;
        acc.montoTotalValido += Number(pago.monto);
      } else if (pago.estado === 'ANULADO') {
        acc.cantidadAnulados += 1;
      }
      return acc;
    },
    {
      cantidadValidos: 0,
      cantidadAnulados: 0,
      montoTotalValido: 0,
    }
  );

  return {
    pagos,
    totales,
  };
};

const generarReporteAsistenciasService = async (filtros) => {
  const { desde, hasta, socioId, documento, estado, estadoCuota } = filtros || {};
  const where = {};

  if (
    (desde !== undefined && String(desde).trim() !== '') ||
    (hasta !== undefined && String(hasta).trim() !== '')
  ) {
    where.fechaHora = {};

    if (desde !== undefined && String(desde).trim() !== '') {
      where.fechaHora.gte = normalizarInicioDiaUTC(String(desde));
    }

    if (hasta !== undefined && String(hasta).trim() !== '') {
      const finHastaUTC = normalizarInicioDiaUTC(String(hasta));
      finHastaUTC.setUTCHours(23, 59, 59, 999);
      where.fechaHora.lte = finHastaUTC;
    }
  }

  if (socioId !== undefined && String(socioId).trim() !== '') {
    where.socioId = Number(socioId);
  }

  if (documento !== undefined && String(documento).trim() !== '') {
    where.socio = {
      documento: {
        contains: String(documento).trim()
      }
    };
  }

  if (estado !== undefined && String(estado).trim() !== '') {
    where.estadoSocioAlIngresar = String(estado).trim().toUpperCase();
  }

  if (estadoCuota !== undefined && String(estadoCuota).trim() !== '') {
    where.estadoCuotaAlIngresar = String(estadoCuota).trim().toUpperCase();
  }

  const asistencias = await prisma.ingreso.findMany({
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
      { fechaHora: 'desc' },
      { id: 'desc' }
    ]
  });

  const resumen = asistencias.reduce(
      (acc, item) => {
        acc.totalAsistencias += 1;

        if (item.estadoSocioAlIngresar === 'INACTIVO') {
          acc.conSocioInactivo += 1;
        }

        if (item.estadoCuotaAlIngresar === 'VIGENTE') {
          acc.conCuotaVigente += 1;
        } else if (item.estadoCuotaAlIngresar === 'PROXIMO_A_VENCER') {
          acc.conCuotaProximaAVencer += 1;
        } else if (item.estadoCuotaAlIngresar === 'VENCIDO') {
          acc.conCuotaVencida += 1;
        }

        return acc;
      },
      {
        totalAsistencias: 0,
        conCuotaVigente: 0,
        conCuotaProximaAVencer: 0,
        conCuotaVencida: 0,
        conSocioInactivo: 0
      }
    );

    return {
      asistencias,
      resumen
    };
};

const escaparCeldaCSV = (valor) => {
  if (valor === null || valor === undefined) {
    return '';
  }
  const texto = String(valor);
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
};

const formatearFilaCSV = (celdas) => celdas.map(escaparCeldaCSV).join(',');

const formatearFechaSoloISO = (fecha) => {
  if (!fecha) return '';
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

const formatearFechaHoraArgentina = (fecha = new Date()) => {
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(d);
};

const construirResumenFiltrosAplicados = (filtros) => {
  const clavesPermitidas = [
    'desde',
    'hasta',
    'estado',
    'estadoCuota',
    'tipo',
    'categoria',
    'medioPago',
    'socioId',
    'documento'
  ];

  const activos = [];
  for (const clave of clavesPermitidas) {
    if (filtros && filtros[clave] !== undefined && String(filtros[clave]).trim() !== '') {
      activos.push(`${clave}: ${String(filtros[clave]).trim()}`);
    }
  }

  return activos.length > 0 ? activos.join(' | ') : 'Ninguno (todos los registros)';
};

const exportarReporteCSVService = async (tipoReporte, filtros) => {
  const tipoNorm = tipoReporte.trim().toLowerCase();
  const fechaArchivo = obtenerHoyISOArgentina();
  const fechaGeneracion = formatearFechaHoraArgentina(new Date());
  const filtrosTexto = construirResumenFiltrosAplicados(filtros);

  let tituloReporte = '';
  let encabezados = [];
  let filas = [];

  if (tipoNorm === 'socios') {
    tituloReporte = 'Reporte de Socios - Progress Club';
    const socios = await generarReporteSociosService(filtros);
    encabezados = [
      'ID',
      'Apellido',
      'Nombre',
      'Documento',
      'Teléfono',
      'Email',
      'Estado',
      'Estado Cuota',
      'Vencimiento Cuota',
      'Última Frecuencia'
    ];
    filas = socios.map((s) => [
      s.id,
      s.apellido,
      s.nombre,
      s.documento,
      s.telefono || '',
      s.email || '',
      s.estado,
      s.estadoCuota,
      formatearFechaSoloISO(s.fechaVencimiento),
      s.ultimaFrecuenciaPago || ''
    ]);
  } else if (tipoNorm === 'pagos') {
    tituloReporte = 'Reporte de Pagos - Progress Club';
    const reportePagos = await generarReportePagosService(filtros);
    encabezados = [
      'ID',
      'Comprobante',
      'Fecha Pago',
      'Socio',
      'Documento',
      'Monto',
      'Medio de Pago',
      'Frecuencia',
      'Vencimiento Generado',
      'Estado',
      'Registrado Por'
    ];
    filas = reportePagos.pagos.map((p) => [
      p.id,
      p.numeroComprobante,
      formatearFechaSoloISO(p.fechaPago),
      p.socio ? `${p.socio.apellido}, ${p.socio.nombre}` : '',
      p.socio ? p.socio.documento : '',
      p.monto,
      p.medioPago,
      p.frecuencia,
      formatearFechaSoloISO(p.fechaVencimientoGenerada),
      p.estado,
      p.usuario ? p.usuario.nombre : ''
    ]);
  } else if (tipoNorm === 'caja') {
    tituloReporte = 'Reporte de Movimientos de Caja - Progress Club';
    const reporteCaja = await generarReporteCajaService(filtros);
    encabezados = [
      'ID',
      'Fecha',
      'Tipo',
      'Concepto',
      'Categoría',
      'Monto',
      'Medio de Pago',
      'Origen',
      'Destino',
      'Comprobante',
      'Anulado',
      'Registrado Por'
    ];
    filas = reporteCaja.movimientos.map((m) => [
      m.id,
      formatearFechaSoloISO(m.fecha),
      m.tipo,
      m.concepto,
      m.categoria || '',
      m.monto ? m.monto.toString() : '0.00',
      m.medioPago || '',
      m.origen,
      m.destino || '',
      m.numeroComprobante || '',
      m.anulado ? 'SI' : 'NO',
      m.usuario ? m.usuario.nombre : ''
    ]);
  } else if (tipoNorm === 'asistencias') {
    tituloReporte = 'Reporte de Asistencias - Progress Club';
    const reporteAsistencias = await generarReporteAsistenciasService(filtros);
    encabezados = [
      'ID',
      'Fecha y Hora',
      'Socio',
      'Documento',
      'Estado Socio al Ingresar',
      'Estado Cuota al Ingresar',
      'Registrado Por'
    ];
    filas = reporteAsistencias.asistencias.map((a) => [
      a.id,
      formatearFechaHoraArgentina(a.fechaHora),
      a.socio ? `${a.socio.apellido}, ${a.socio.nombre}` : '',
      a.socio ? a.socio.documento : '',
      a.estadoSocioAlIngresar,
      a.estadoCuotaAlIngresar,
      a.usuario ? a.usuario.nombre : ''
    ]);
  }

  const lineasCSV = [
    formatearFilaCSV(['Título del reporte', tituloReporte]),
    formatearFilaCSV(['Fecha y hora de generación', fechaGeneracion]),
    formatearFilaCSV(['Filtros aplicados', filtrosTexto]),
    '',
    formatearFilaCSV(encabezados),
    ...filas.map((fila) => formatearFilaCSV(fila))
  ];

  const contenidoCSV = '\uFEFF' + lineasCSV.join('\r\n');
  const filename = `reporte-${tipoNorm}-${fechaArchivo}.csv`;

  return {
    contenidoCSV,
    filename
  };
};



module.exports = {
  generarReporteSociosService,
  generarReporteCajaService,
  generarReportePagosService,
  generarReporteAsistenciasService,
  exportarReporteCSVService
};