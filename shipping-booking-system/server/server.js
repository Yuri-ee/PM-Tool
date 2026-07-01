const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const authRoutes = require('./routes/auth');
const masterdataRoutes = require('./routes/masterdata');
const bookingRoutes = require('./routes/bookings');
const dispatchingRoutes = require('./routes/dispatching');
const documentationRoutes = require('./routes/documentation');
const equipmentControlRoutes = require('./routes/equipment-control');
const billingRoutes = require('./routes/billing');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    httpOnly: true,
    maxAge: 8 * 60 * 60 * 1000,
  },
}));

app.use('/api/auth', authRoutes);
app.use('/api/masterdata', masterdataRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/dispatching', dispatchingRoutes);
app.use('/api/documentation', documentationRoutes);
app.use('/api/equipment-control', equipmentControlRoutes);
app.use('/api/billing', billingRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Liners Booking Monitoring System' });
});

app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Liners Booking Monitoring System running on http://localhost:${PORT}`);
});
