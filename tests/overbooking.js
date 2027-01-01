// 20 students book the last 5 seats at the same time.
// Correct result: 5 bookings work and 15 are refused.
const { db, startServer, stopServer, addStudents, addSlot, login, book } = require('./helpers');

const STUDENTS = 20;
const SEATS = 5;

async function run() {
  await startServer();
  const slotId = addSlot('Overbooking test', SEATS);
  const cookies = await Promise.all(addStudents(STUDENTS).map(login));

  const results = await Promise.all(cookies.map((cookie) => book(slotId, cookie)));
  if (results.every((status) => status === 404)) {
    throw new Error('The booking route (POST /slots/:id/book) does not exist yet.');
  }

  const worked = results.filter((status) => status === 302).length;
  const refused = results.filter((status) => status === 409).length;
  const { booked } = db.prepare('SELECT booked FROM slots WHERE slot_id = ?').get(slotId);
  const { saved } = db.prepare('SELECT COUNT(*) AS saved FROM bookings WHERE slot_id = ?').get(slotId);

  console.log(`Bookings that worked:    ${worked} (expected ${SEATS})`);
  console.log(`Bookings refused:        ${refused} (expected ${STUDENTS - SEATS})`);
  console.log(`Seats taken in slots:    ${booked} (expected ${SEATS})`);
  console.log(`Rows saved in bookings:  ${saved} (expected ${SEATS})`);

  const passed = worked === SEATS && refused === STUDENTS - SEATS && booked === SEATS && saved === SEATS;
  console.log(passed ? 'PASSED' : 'FAILED');
  if (!passed) process.exitCode = 1;
}

run()
  .catch((err) => {
    console.error(`FAILED: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(stopServer);
