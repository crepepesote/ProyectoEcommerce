require('dotenv').config();
const app = require('./src/app');
const { subscribeToTopics, startConsuming } = require('./src/kafka/consumer');
const { 
  handleOrderCreated,
  handlePaymentCompleted,
  handleUserRegistered 
} = require('./src/kafka/eventHandlers');

const PORT = process.env.PORT || 3004;

async function startServer() {
  try {
    // Configurar consumer de Kafka
    const topics = [
      'order.created',
      'payment-completed',
      'user-registered'
    ];
    
    await subscribeToTopics(topics);
    
    const handlers = {
      'order.created': handleOrderCreated,
      'payment-completed': handlePaymentCompleted,
      'user-registered': handleUserRegistered
    };
    
    await startConsuming(handlers);
    
    // Iniciar servidor HTTP
    app.listen(PORT, () => {
      console.log(`🚀 Notification Service running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error starting notification-service:', error);
    process.exit(1);
  }
}

startServer();

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  const { disconnectConsumer } = require('./src/kafka/consumer');
  await disconnectConsumer();
  process.exit(0);
});