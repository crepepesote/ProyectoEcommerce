require('dotenv').config();
const app = require('./src/app');
const sequelize = require('./src/config/db.config');
const { connectProducer } = require('./src/kafka/producer');
const { subscribeToTopics, startConsuming } = require('./src/kafka/consumer');
const { handleOrderCreated } = require('./src/kafka/eventHandlers');

const PORT = process.env.PORT || 3003;

async function startServer() {
  try {
    // Conectar a la base de datos
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Sincronizar modelos (solo en desarrollo)
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: false });
      console.log('✅ Models synchronized');
    }

    // Conectar producer de Kafka
    let kafkaConnected = false;
    try {
      await connectProducer();
      kafkaConnected = true;
    } catch (err) {
      console.warn('⚠️  Kafka producer no disponible, continuando sin eventos');
    }

    // Configurar consumer de Kafka
    if (kafkaConnected) {
      try {
        const topics = ['order.created'];
        await subscribeToTopics(topics);
        
        const handlers = {
          'order.created': handleOrderCreated
        };
        
        await startConsuming(handlers);
      } catch (err) {
        console.warn('⚠️  Kafka consumer no disponible:', err.message);
      }
    }

    // Iniciar servidor HTTP
    app.listen(PORT, () => {
      console.log(`🚀 Payment Service running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error starting payment-service:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  try {
    const { disconnectConsumer } = require('./src/kafka/consumer');
    await disconnectConsumer();
  } catch (err) {
    console.error('Error disconnecting consumer:', err);
  }
  process.exit(0);
});