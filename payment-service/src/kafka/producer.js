const { Kafka } = require('kafkajs');
const broker = process.env.KAFKA_BROKER || 'localhost:9092';
const kafka = new Kafka({ clientId: 'payment-service', brokers: [broker] });
const producer = kafka.producer();

let connected = false;

async function connectProducer() {
  if (connected) return;
  await producer.connect();
  connected = true;
  console.log('✅ Kafka producer (payment-service) connected');
}

async function produce(topic, event) {
  await connectProducer();
  const msg = {
    key: event.eventId || require('crypto').randomUUID(),
    value: JSON.stringify(event),
  };
  return producer.send({ topic, messages: [msg] });
}

module.exports = { produce, connectProducer, producer };