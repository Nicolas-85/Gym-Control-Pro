const {obtenerHoyISOArgentina, esFechaValidaISO} = require('../utils/date.helper');

const validarConsultaIngresos = ({ desde, hasta, socioId }) => {
  if (desde !== undefined && desde !== '') {
    if (!esFechaValidaISO(desde)) {
      return "La fecha 'Desde' debe ser correcta y tener un formato válido AAAA-MM-DD.";
    }
  }

  if (hasta !== undefined && hasta !== '') {
    if (!esFechaValidaISO(hasta)) {
      return "La fecha 'Hasta' debe ser correcta y tener un formato válido AAAA-MM-DD.";
    }
  }

  if (desde && hasta && desde > hasta) {
    return "La fecha 'Desde' no puede ser posterior a la fecha 'Hasta'.";
  }

  if (socioId !== undefined && socioId !== '') {
    const idNumero = Number(socioId);
    if (!Number.isInteger(idNumero) || idNumero <= 0) {
      return 'El ID del socio debe ser un número entero positivo.';
    }
  }

  return null;
};

module.exports = { validarConsultaIngresos };