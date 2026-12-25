process.env.TZ = 'Asia/Karachi';

require('dotenv').config();

const cors = require('cors');
const compression = require('compression');
const express = require('express');
const http = require('http');
const { rateLimit } = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { Server: SocketServer } = require('socket.io');
const adminRoutes = require('./routes/adminRoutes');
const menuRoutes = require('./routes/menuRoutes');
const reservationRoutes = require('./routes/reservationRoutes');

const app = express();
const port = process.env.PORT || 5000;
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const httpServer = http.createServer(app);
const io = new SocketServer(httpServer, {
  cors: {
    origin: clientUrl,
    methods: ['GET', 'POST'],
  },
});

app.set('io', io);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token || !process.env.JWT_SECRET) {
    return next(new Error('Unauthorized'));
  }

  try {
    const admin = jwt.verify(token, process.env.JWT_SECRET);
    if (admin.role !== 'admin') {
      return next(new Error('Unauthorized'));
    }
    socket.data.admin = admin;
    return next();
  } catch (_error) {
    return next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  socket.join('admin-dashboard');
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many bookings. Please try again in 15 minutes.' },
});

app.use(helmet());
app.use(cors({ origin: clientUrl }));
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use(mongoSanitize());
app.use('/api', apiLimiter);
app.use('/api/admin/login', (req, res, next) => {
  if (req.method !== 'POST') return next();
  return loginLimiter(req, res, next);
});
app.use('/api/reservations', (req, res, next) => {
  if (req.method !== 'POST' || req.path !== '/') return next();
  return bookingLimiter(req, res, next);
});

app.get('/api/health', (req, res) => {
  return res.json({ status: 'ok', timezone: process.env.TZ });
});
app.use('/api/menu', menuRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  return res.status(404).json({ message: 'Route not found.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error.';

  if (error.code === 11000) {
    statusCode = 409;
    message = 'A reservation or booking with these details already exists.';
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
  } else if (statusCode >= 500) {
    message = 'Internal server error.';
    console.error(error);
  }

  return res.status(statusCode).json({ message });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    httpServer.listen(port, () => {
      console.log(`Sarab API listening on port ${port}`);
    });
  } catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    process.exitCode = 1;
  }
}

startServer();
