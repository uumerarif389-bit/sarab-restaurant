const express = require('express');
const MenuItem = require('../models/MenuItem');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const emitDashboardUpdate = require('../utils/emitDashboardUpdate');
const {
  TIME_SLOTS,
  ZONES,
  createHttpError,
  generateBookingId,
  isValidDate,
  pricePreOrder,
  validateReservationFields,
} = require('../utils/booking');

const router = express.Router();

router.get('/availability', async (req, res, next) => {
  try {
    const { date, zone } = req.query;
    const guests = req.query.guests === undefined ? undefined : Number(req.query.guests);

    if (!isValidDate(date)) {
      throw createHttpError(400, 'date must be a valid YYYY-MM-DD date.');
    }
    if (zone !== undefined && !ZONES.includes(zone)) {
      throw createHttpError(400, 'zone is invalid.');
    }
    if (guests !== undefined && (!Number.isInteger(guests) || guests < 1)) {
      throw createHttpError(400, 'guests must be a positive whole number.');
    }

    const tableFilter = { isActive: true };
    if (zone) tableFilter.zone = zone;
    if (guests !== undefined) tableFilter.capacity = { $gte: guests };

    const [tables, reservations] = await Promise.all([
      Table.find(tableFilter).sort({ tableNumber: 1 }).lean(),
      Reservation.find({
        date,
        status: { $in: ['Pending', 'Confirmed', 'Seated'] },
        ...(zone ? { zone } : {}),
      })
        .select('table timeSlot zone')
        .populate('table', 'tableNumber zone')
        .lean(),
    ]);

    const booked = reservations.map((reservation) => ({
      table: reservation.table?._id,
      tableNumber: reservation.table?.tableNumber,
      zone: reservation.zone,
      timeSlot: reservation.timeSlot,
    }));

    return res.json({ date, timeSlots: TIME_SLOTS, tables, booked });
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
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
      bookingId: generateBookingId('SRB'),
      table: table._id,
      zone: table.zone,
      preOrder: items,
      totalPreOrderAmount: total,
      source: 'Online',
    });

    emitDashboardUpdate(req, 'reservation:created');
    return res.status(201).json(reservation);
  } catch (error) {
    return next(error);
  }
});

router.get('/:bookingId', async (req, res, next) => {
  try {
    const reservation = await Reservation.findOne({ bookingId: req.params.bookingId })
      .populate('table', 'tableNumber zone capacity status')
      .populate('preOrder.menuItem', 'name category image')
      .lean();

    if (!reservation) {
      throw createHttpError(404, 'Reservation not found.');
    }

    return res.json(reservation);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
