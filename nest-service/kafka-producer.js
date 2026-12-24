const { Kafka } = require('kafkajs');
const kafka = new Kafka({ clientId: 'worker', brokers: ['localhost:9093'] });
const producer = kafka.producer();

(async () => {
  await producer.connect();
  await producer.send({ topic: 'vacancy.saved', messages: [{ value: JSON.stringify({ source: 'hh.ru', count: 42 }) }] });
  await producer.disconnect();
  console.log('sent');
})();