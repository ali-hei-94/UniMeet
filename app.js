const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
require('./db'); // creates the database tables
const homeRoutes = require('./routes/home');
const authRoutes = require('./routes/auth');
const slotRoutes = require('./routes/slots');

const app = express();
const PORT = process.env.PORT || 3000;

// EJS builds the pages from the views folder
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Images come from the public folder
app.use(express.static(path.join(__dirname, 'public')));

// Read data sent by HTML forms into req.body
app.use(express.urlencoded({ extended: false }));

// Remember who is logged in. Sessions are kept in memory, so a server restart logs everyone out.
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));

// Every page can use "user" (null when nobody is logged in)
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Routes
app.use('/', homeRoutes);
app.use('/', authRoutes);
app.use('/', slotRoutes);

// No route matched the address. This must stay after all the routes.
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page not found' });
});

app.listen(PORT, () => {
  console.log(`UniMeet is running on http://localhost:${PORT}`);
});
