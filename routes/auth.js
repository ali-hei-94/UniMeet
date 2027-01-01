const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');

const router = express.Router();

// Returns an error message, or null when the form is correct
function checkRegisterForm(name, email, password) {
  if (!name || name.length > 100) return 'Please enter your name (100 letters at most).';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a correct email address.';
  }
  if (password.length < 8) return 'The password must have at least 8 characters.';
  // bcrypt reads only the first 72 bytes of a password
  if (Buffer.byteLength(password) > 72) return 'The password is too long.';
  return null;
}

router.get('/register', (req, res) => {
  res.render('register', { title: 'Register', error: null, name: '', email: '' });
});

router.post('/register', async (req, res) => {
  const form = req.body || {};
  const name = String(form.name || '').trim();
  const email = String(form.email || '').trim().toLowerCase();
  const password = String(form.password || '');

  // Shows the form again with a message; the user types only the password again
  const showError = (status, error) =>
    res.status(status).render('register', { title: 'Register', error, name, email });

  const error = checkRegisterForm(name, email, password);
  if (error) return showError(400, error);

  const hash = await bcrypt.hash(password, 10);

  try {
    // The role is not taken from the form, so every new user is a student
    db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hash);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return showError(409, 'This email already has an account.');
    }
    throw err;
  }

  res.redirect('/login?registered=1');
});

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('login', {
    title: 'Log in',
    registered: req.query.registered === '1',
    error: null,
    email: '',
  });
});

router.post('/login', async (req, res, next) => {
  const form = req.body || {};
  const email = String(form.email || '').trim().toLowerCase();
  const password = String(form.password || '');

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const correct = user && (await bcrypt.compare(password, user.password));

  if (!correct) {
    // The same message for both cases, so it does not tell which one is wrong
    return res.status(401).render('login', {
      title: 'Log in',
      registered: false,
      error: 'The email or password is wrong.',
      email,
    });
  }

  // A new session id after login stops an attacker from using an old one
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = { user_id: user.user_id, name: user.name, role: user.role };
    res.redirect('/');
  });
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.redirect('/');
  });
});

module.exports = router;
