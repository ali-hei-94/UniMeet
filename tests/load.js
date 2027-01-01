// Measures the slots page and the booking route with 10, 50 and 100 connections.
// Each test takes 20 seconds, so everything takes about 2 minutes.
const autocannon = require('autocannon');
const { URL, startServer, stopServer, addStudents, addSlot, login, book } = require('./helpers');

const CONNECTIONS = [10, 50, 100];
const SECONDS = Number(process.env.SECONDS) || 20;

async function measure(name, options) {
  const table = [];
  for (const connections of CONNECTIONS) {
    const result = await autocannon({ connections, duration: SECONDS, ...options });
    table.push({
      'Connections': connections,
      'Requests per second': Math.round(result.requests.average),
      'Average latency (ms)': result.latency.average,
      '99th percentile (ms)': result.latency.p99,
      'Errors': result.errors,
      'Status codes': Object.entries(result.statusCodeStats)
        .map(([code, { count }]) => `${code}: ${count}`).join(', '),
    });
  }
  console.log(`\n${name}`);
  console.table(table);
}

async function run() {
  await startServer();
  for (let i = 1; i <= 10; i++) addSlot(`Meeting ${i}`, 5);
  const slotId = addSlot('Load test', 1);
  const [email] = addStudents(1);
  const cookie = await login(email);

  console.log(`Please wait. Each test takes ${SECONDS} seconds.`);
  await measure('Slots page (GET /slots)', { url: `${URL}/slots` });

  // The first booking takes the only seat, so the server refuses all the others (409)
  if ((await book(slotId, cookie)) === 404) {
    console.log('\nBooking route: not tested, because POST /slots/:id/book does not exist yet.');
    return;
  }
  await measure('Booking route (POST /slots/:id/book)', {
    url: `${URL}/slots/${slotId}/book`,
    method: 'POST',
    headers: { cookie },
  });
}

run()
  .catch((err) => {
    console.error(`FAILED: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(stopServer);
