require('dotenv').config();
const app = require('./src/app');
const { connectProducer } = require('./src/kafka/producer');
const { subscribeToTopics, startConsuming } = require('./src/kafka/consumer');
const { 
  handleUserRegistered, 
  handleUserUpdated, 
  handleUserDeleted,
  handlePaymentCompleted
} = require('./src/kafka/eventHandlers');

const PORT = process.env.PORT || 3002;

async function startServer() {
  try {
    // Conectar producer
    await connectProducer();
    
    // Configurar consumer
    const topics = ['user-registered', 'user-updated', 'user-deleted', 'payment-completed'];
    await subscribeToTopics(topics);
    
    // Definir handlers por topic
    const handlers = {
      'user-registered': handleUserRegistered,
      'user-updated': handleUserUpdated,
      'user-deleted': handleUserDeleted,
      'payment-completed': handlePaymentCompleted,
    };
    
    // Iniciar consumo de eventos
    await startConsuming(handlers);
    
    // Iniciar servidor HTTP
    app.listen(PORT, () => {
      console.log(`🚀 Store Service running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error starting store-service:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  const { disconnectConsumer } = require('./src/kafka/consumer');
  await disconnectConsumer();
  process.exit(0);
});