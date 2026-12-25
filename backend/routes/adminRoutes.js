const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const { protectAdmin } = require('../middleware/auth');
const emitDashboardUpdate = require('../utils/emitDashboardUpdate');
const {
  createHttpError,
  generateBookingId,
  isValidDate,
  pricePreOrder,
  validateReservationFields,
} = require('../utils/booking');

const router = express.Router();
const TABLE_STATUSES = ['Available', 'Reserved', 'Occupied'];
const RESERVATION_STATUSES = [
  'Pending',
  'Confirmed',
  'Seated',
  'Completed',
  'Cancelled',
];

const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH
  ? Promise.resolve(process.env.ADMIN_PASSWORD_HASH)
  : process.env.ADMIN_PASSWORD
    ? bcrypt.hash(process.env.ADMIN_PASSWORD, 12)
    : Promise.resolve('');

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const passwordHash = await adminPasswordHash;

    if (!process.env.JWT_SECRET || !process.env.ADMIN_EMAIL || !passwordHash) {
      return next(new Error('Admin login environment variables are not configured.'));
    }

    const passwordMatches =
      typeof password === 'string' && await bcrypt.compare(password, passwordHash);
    if (email !== process.env.ADMIN_EMAIL || !passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    return res.json({ token, expiresIn: '1d' });
  } catch (error) {
    return next(error);
  }
});

router.use(protectAdmin);

router.get('/tables', async (req, res, next) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 }).lean();
    return res.json(tables);
  } catch (error) {
    return next(error);
  }
});

router.patch('/tables/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw createHttpError(400, 'Table ID is invalid.');
    }
    if (!TABLE_STATUSES.includes(req.body.status)) {
      throw createHttpError(400, 'Table status is invalid.');
    }

    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    );

    if (!table) {
      throw createHttpError(404, 'Table not found.');
    }

    emitDashboardUpdate(req, 'table:updated');
    return res.json(table);
  } catch (error) {
    return next(error);
  }
});

router.get('/reservations', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.date !== undefined) {
      if (!isValidDate(req.query.date)) {
        throw createHttpError(400, 'date must be a valid YYYY-MM-DD date.');
      }
      filter.date = req.query.date;
    }

    const reservations = await Reservation.find(filter)
      .populate('table', 'tableNumber zone capacity status')
      .sort({ date: 1, timeSlot: 1, createdAt: -1 })
      .lean();

    return res.json(reservations);
  } catch (error) {
    return next(error);
  }
});

router.patch('/reservations/:id/status', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw createHttpError(400, 'Reservation ID is invalid.');
    }
    const { status } = req.body;
    if (!RESERVATION_STATUSES.includes(status)) {
      throw createHttpError(400, 'Reservation status is invalid.');
    }

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      throw createHttpError(404, 'Reservation not found.');
    }

    const tableStatus = {
      Confirmed: 'Reserved',
      Seated: 'Occupied',
      Completed: 'Available',
      Cancelled: 'Available',
    }[status];

    const table = tableStatus ? await Table.findById(reservation.table) : null;
    if (tableStatus && !table) {
      throw createHttpError(404, 'Reservation table not found.');
    }

    reservation.status = status;
    await reservation.save();

    if (tableStatus) {
      table.status = tableStatus;
      await table.save();
    }

    emitDashboardUpdate(req, 'reservation:updated');
    return res.json(reservation);
  } catch (error) {
    return next(error);
  }
});

router.post('/walk-in', async (req, res, next) => {
  try {
    const fields = validateReservationFields(req.body);
    const table = await Table.findById(fields.table);

    if (!table || !table.isActive) {
      throw createHttpError(404, 'Active table not found.');
    }
    if (fields.zone && table.zone !== fields.zone) {
      throw createHttpError(400, 'The selected table does not belong to this zone.');
    }
    if (fields.guests > table.capacity) {
      throw createHttpError(400, 'Guest count exceeds the table capacity.');
    }

    const { items, total } = await pricePreOrder(req.body.preOrder);
    const reservation = await Reservation.create({
      ...fields,
      bookingId: generateBookingId('WLK'),
      table: table._id,
      zone: table.zone,
      preOrder: items,
      totalPreOrderAmount: total,
      source: 'Walk-in',
      status: 'Seated',
    });

    table.status = 'Occupied';
    await table.save();

    emitDashboardUpdate(req, 'reservation:created');
    return res.status(201).json(reservation);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
