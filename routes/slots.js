const express = require('express');
const db = require('../db');

const router = express.Router();

// slot_time is saved in UTC, for example "2027-01-11 08:00:00"
function formatTime(slotTime) {
  const date = new Date(slotTime.replace(' ', 'T') + 'Z');
  return date.toLocaleString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
  });
}

// Everybody can see the open slots in the future, the nearest first
router.get('/slots', (req, res) => {
  const rows = db.prepare(`
    SELECT slot_id, title, slot_time, room, capacity, booked
    FROM slots
    WHERE status = 'open' AND slot_time > datetime('now')
    ORDER BY slot_time
  `).all();

  const slots = rows.map((slot) => ({
    ...slot,
    time: formatTime(slot.slot_time),
    seatsLeft: slot.capacity - slot.booked,
  }));

  res.render('slots', { title: 'Meeting slots', slots });
});

module.exports = router;
