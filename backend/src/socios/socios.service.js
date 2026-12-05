const prisma = require('../config/prisma');

const crearSocioService = async (datosSocio, usuarioId) => {
  const { nombre, apellido, documento, telefono, email, fechaNacimiento } = datosSocio;
  const documentoLimpio = documento.trim();

  const socioExistente = await prisma.socio.findUnique({
    where: { documento: documentoLimpio }
  });

  if (socioExistente) {
    const error = new Error("Ya existe un socio con ese documento");
    error.status = 409;
    throw error;
  }

  const nuevoSocio = await prisma.socio.create({
    data: {
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      documento: documentoLimpio,
      telefono: String(telefono).trim(),
      email: email ? email.trim() : null,
      fechaNacimiento: new Date(fechaNacimiento),
      estado: 'ACTIVO',
      creadoPorId: usuarioId
    }
  });

  return nuevoSocio;
};

const actualizarSocioService = async (id, datosActualizados) => {
  const socioId = Number(id);

  const socioExistente = await prisma.socio.findUnique({
    where: { id: socioId }
  });

  if (!socioExistente) {
    const error = new Error("Socio no encontrado");
    error.status = 404;
    throw error; 
  }

  const {nombre, apellido, telefono, email, fechaNacimiento} = datosActualizados || {};
  const camposActualizar = {};
  
  if (nombre !== undefined) camposActualizar.nombre = nombre.trim();
  if (apellido !== undefined) camposActualizar.apellido = apellido.trim();
  if (telefono !== undefined) camposActualizar.telefono = telefono.trim();
  if (email !== undefined) camposActualizar.email = email ? email.trim() : null;
  if (fechaNacimiento !== undefined) camposActualizar.fechaNacimiento = new Date(fechaNacimiento);

  if(Object.keys(camposActualizar).length === 0){
    return socioExistente;
  }

  const socioActualizado = await prisma.socio.update({
    where: { id: socioId },
    data: camposActualizar
  });

  return socioActualizado;
};

const darDeBajaSocioService = async (id)=>{
  const socioId = Number(id);

  if(!Number.isInteger(socioId) || socioId <= 0){
    const error = new Error('El id del socio debe ser un número entero válido');
    error.status = 400;
    throw error;
  }

  const socio = await prisma.socio.findUnique({
    where: {id: socioId}
  });

  if(!socio){
    const error = new Error('Socio no encontrado');
    error.status = 404;
    throw error;
  }

  if(socio.estado === 'INACTIVO'){
    return{
      yaInactivo: true,
      socio
    };
  }

  const socioActualizado = await prisma.socio.update({
    where: {id: socioId},
    data: {estado: 'INACTIVO'}
  });

  return{
    yaInactivo: false,
    socio: socioActualizado
  };
};

const obtenerHoyUTCHoraArgentina = () => {
  const hoyStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

  const [anio, mes, dia] = hoyStr.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
};

const calcularEstadoApto = (aptoFechaVencimiento) => {
  if (!aptoFechaVencimiento) {
    return "NO_PRESENTADO";
  }

  const hoyUTC = obtenerHoyUTCHoraArgentina();
  const vencimientoUTC = new Date(aptoFechaVencimiento);

  if (vencimientoUTC < hoyUTC) {
    return "VENCIDO";
  }

  return "VIGENTE";
};

const listarSociosService = async (filtros) => {
  const { nombre, documento, estado } = filtros || {};
  const where = {};

  if (nombre && String(nombre).trim().length > 0) {
    const termino = String(nombre).trim();
    where.OR = [
      { nombre: { contains: termino, mode: 'insensitive' } },
      { apellido: { contains: termino, mode: 'insensitive' } }
    ];
  }

  if (documento && String(documento).trim().length > 0) {
    where.documento = {
      contains: String(documento).trim()
    };
  }

  if (estado && String(estado).trim().length > 0) {
    where.estado = String(estado).trim().toUpperCase();
  }

  const socios = await prisma.socio.findMany({
    where,
    orderBy: [
      { apellido: 'asc' },
      { nombre: 'asc' }
    ]
  });

  return socios;
};

const obtenerSocioPorIdService = async (id) => {
  const socio = await prisma.socio.findUnique({
    where: { id: Number(id) }
  });

  if (!socio) {
    return null;
  }

  return {
    ...socio,
    estadoApto: calcularEstadoApto(socio.aptoFechaVencimiento)
  };
};

const reactivarSocioService = async (id) => {
  const idNum = Number(id);

  const socio = await prisma.socio.findUnique({
    where: { id: idNum }
  });

  if (!socio) {
    const error = new Error("Socio no encontrado.");
    error.status = 404;
    throw error;
  }

  if (socio.estado === 'ACTIVO') {
    return {
      yaActivo: true,
      socio
    };
  }

  const socioActualizado = await prisma.socio.update({
    where: { id: idNum },
    data: { estado: 'ACTIVO' }
  });

  return {
    yaActivo: false,
    socio: socioActualizado
  };
};

module.exports = { 
  crearSocioService, 
  darDeBajaSocioService,
  actualizarSocioService,
  listarSociosService, 
  obtenerSocioPorIdService, 
  reactivarSocioService 
};