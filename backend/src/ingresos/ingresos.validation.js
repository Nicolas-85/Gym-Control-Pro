const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const esFechaValida = (fechaStr) => {
  if (!REGEX_FECHA.test(fechaStr)) return false;
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
};

const validarConsultaIngresos = (req, res, next) => {
  const { desde, hasta, socioId } = req.query;

  if (desde !== undefined && desde !== '') {
    if (!esFechaValida(desde)) {
      return res.status(400).json({
        error: 'El parámetro "desde" debe tener formato válido AAAA-MM-DD.',
      });
    }
  }

  if (hasta !== undefined && hasta !== '') {
    if (!esFechaValida(hasta)) {
      return res.status(400).json({
        error: 'El parámetro "hasta" debe tener formato válido AAAA-MM-DD.',
      });
    }
  }

  if (desde && hasta && desde > hasta) {
    return res.status(400).json({
      error: 'La fecha "desde" no puede ser posterior a la fecha "hasta".',
    });
  }

  if (socioId !== undefined && socioId !== '') {
    const idNumero = Number(socioId);
    if (!Number.isInteger(idNumero) || idNumero <= 0) {
      return res.status(400).json({
        error: 'El parámetro "socioId" debe ser un número entero positivo.',
      });
    }
  }

  next();
};

module.exports = { validarConsultaIngresos };