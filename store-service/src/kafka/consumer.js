const { Kafka } = require('kafkajs');
const broker = process.env.KAFKA_BROKER || 'localhost:9092';

console.log('🔍 KAFKA_BROKER configurado:', broker); // ⬅️ AGREGA ESTE LOG

const kafka = new Kafka({ 
  clientId: 'store-service-consumer', 
  brokers: [broker],
  connectionTimeout: 10000,
  requestTimeout: 30000,
});

const consumer = kafka.consumer({ 
  groupId: 'store-service-group',
  retry: {
    retries: 5,
    initialRetryTime: 300,
    multiplier: 2
  }
});

let connected = false;

async function connectConsumer() {
  if (connected) return;
  
  try {
    console.log(`🔌 Conectando consumer a Kafka en: ${broker}`);
    await consumer.connect();
    connected = true;
    console.log('✅ Kafka consumer (store-service) connected');
  } catch (error) {
    console.error('❌ Error conectando consumer:', error.message);
    throw error;
  }
}

async function subscribeToTopics(topics) {
  await connectConsumer();
  for (const topic of topics) {
    await consumer.subscribe({ topic, fromBeginning: false });
    console.log(`📩 Subscribed to topic: ${topic}`);
  }
}

async function startConsuming(handlers) {
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        console.log(`📨 Received event from topic [${topic}]:`, event);

        if (handlers[topic]) {
          await handlers[topic](event);
        } else {
          console.warn(`⚠️  No handler for topic: ${topic}`);
        }
      } catch (error) {
        console.error(`❌ Error processing message from ${topic}:`, error);
      }
    },
  });
}

async function disconnectConsumer() {
  if (connected) {
    await consumer.disconnect();
    connected = false;
    console.log('🔌 Kafka consumer disconnected');
  }
}

module.exports = {
  connectConsumer,
  subscribeToTopics,
  startConsuming,
  disconnectConsumer,
  consumer
};