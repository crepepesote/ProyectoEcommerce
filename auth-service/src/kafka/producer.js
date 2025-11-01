const { Kafka } = require('kafkajs');
const broker = process.env.KAFKA_BROKER || '127.0.0.1:9092';
const kafka = new Kafka({ clientId: 'auth-service', brokers: [broker] });
const producer = kafka.producer();
let connected = false;

async function connectProducer() {
  if (connected) return;
  await producer.connect();
  connected = true;
  console.log('✅ Kafka producer (auth-service) connected');
}

async function produce(topic, event) {
  await connectProducer();
  return producer.send({
    topic,
    messages: [{ key: event.eventId || event.payload?.email || null, value: JSON.stringify(event) }],
  });
}

module.exports = { produce, connectProducer, producer };
	
