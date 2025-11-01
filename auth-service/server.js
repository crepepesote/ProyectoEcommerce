require('dotenv').config();
const app = require('./src/app');
const sequelize = require('./src/config/db.config');

const PORT = process.env.PORT || 3001;

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la DB desde auth-service');

    // Opcional: sync solo si quieres crear/ajustar tablas automáticamente.
    // No usar en producción tal cual, es para facilitar la migración.
    await sequelize.sync(); // <- usa { alter: true } si quieres ajustar columnas

    app.listen(PORT, () => {
      console.log(`Auth service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('No se pudo iniciar auth-service:', err);
    process.exit(1);
  }
})();
