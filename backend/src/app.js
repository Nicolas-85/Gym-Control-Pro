const express = require('express');
const cors = require('cors');
const usuariosRoutes = require('./usuarios/usuarios.routes');
require('dotenv').config();

const authRoutes = require('./auth/auth.routes');
const sociosRoutes = require('./socios/socios.routes');
const ingresosRoutes = require('./ingresos/ingresos.routes');
const pagosRoutes = require('./pagos/pagos.routes');
const cajaRoutes = require('./caja/caja.routes');
const reportesRoutes = require('./reportes/reportes.routes');

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());

// Ruta de chequeo de estado de la API
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Registro de endpoints por módulo
app.use('/api/auth', authRoutes);
app.use('/api/ingresos', ingresosRoutes);
app.use('/api/socios', sociosRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/caja', cajaRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/usuarios', usuariosRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
});

module.exports = app;