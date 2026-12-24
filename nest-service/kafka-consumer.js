const { Kafka } = require('kafkajs');
const kafka = new Kafka({ clientId: 'worker', brokers: ['localhost:9093'] });
const consumer = kafka.consumer({ groupId: 'worker-group' });

(async () => {
  await consumer.connect();
  await consumer.subscribe({ topic: 'vacancy.saved', fromBeginning: true });
  await consumer.run({ eachMessage: async ({ message }) => console.log(JSON.parse(message.value.toString())) });
})();