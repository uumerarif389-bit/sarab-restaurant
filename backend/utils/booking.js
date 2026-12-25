const { randomInt } = require('crypto');
const mongoose = require('mongoose');
const MenuItem = require('../models/MenuItem');

const ZONES = ['Indoor AC', 'Rooftop', 'VIP Booth'];
const TIME_SLOTS = [
  '13:00 - 15:00',
  '15:00 - 17:00',
  '18:00 - 20:00',
  '20:00 - 22:00',
  '22:00 - 00:00',
];

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isValidDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date;
}

function generateBookingId(prefix) {
  return `${prefix}-${String(randomInt(0, 1000000)).padStart(6, '0')}`;
}

async function pricePreOrder(items = []) {
  if (!Array.isArray(items)) {
    throw createHttpError(400, 'preOrder must be an array.');
  }

  const requestedItems = items.map((item) => {
    const menuItemId = item?.menuItemId || item?.menuItem;

    if (
      !item ||
      typeof menuItemId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(menuItemId) ||
      !Number.isInteger(item.qty) ||
      item.qty < 1
    ) {
      throw createHttpError(400, 'Each pre-order item needs a valid menuItem and positive qty.');
    }

    return { menuItem: menuItemId, qty: item.qty };
  });

  if (requestedItems.length === 0) {
    return { items: [], total: 0 };
  }

  const menuItems = await MenuItem.find({
    _id: { $in: requestedItems.map((item) => item.menuItem) },
    isAvailable: true,
  });
  const menuById = new Map(menuItems.map((item) => [item._id.toString(), item]));

  if (menuById.size !== new Set(requestedItems.map((item) => item.menuItem)).size) {
    throw createHttpError(400, 'One or more menu items are unavailable.');
  }

  const pricedItems = requestedItems.map(({ menuItem, qty }) => {
    const item = menuById.get(menuItem);
    return {
      menuItem: item._id,
      name: item.name,
      price: item.price,
      qty,
    };
  });

  const total = pricedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  return { items: pricedItems, total };
}

function validateReservationFields(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createHttpError(400, 'Request body must be a JSON object.');
  }

  const tableId = body.tableId || body.table;
  const requiredFields = ['guests', 'date', 'timeSlot', 'customerName', 'phone'];

  const missingField = requiredFields.find((field) => {
    const value = body[field];
    return value === undefined || value === null || String(value).trim() === '';
  });

  if (missingField) {
    throw createHttpError(400, `${missingField} is required.`);
  }

  if (!tableId) {
    throw createHttpError(400, 'tableId is required.');
  }
  if (typeof tableId !== 'string' || !mongoose.Types.ObjectId.isValid(tableId)) {
    throw createHttpError(400, 'table must be a valid table ID.');
  }
  if (body.zone && !ZONES.includes(body.zone)) {
    throw createHttpError(400, 'zone is invalid.');
  }
  if (!Number.isSafeInteger(Number(body.guests)) || Number(body.guests) < 1) {
    throw createHttpError(400, 'guests must be a positive whole number.');
  }
  if (!isValidDate(body.date)) {
    throw createHttpError(400, 'date must be a valid YYYY-MM-DD date.');
  }
  if (!TIME_SLOTS.includes(body.timeSlot)) {
    throw createHttpError(400, 'timeSlot is invalid.');
  }
  const email = body.email === undefined || body.email === null ? '' : String(body.email).trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createHttpError(400, 'email must be valid.');
  }
  const phone = String(body.phone).trim();
  const phoneDigits = phone.replace(/\D/g, '');
  if (
    !/^\+?[0-9][0-9\s()-]*[0-9]$/.test(phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    throw createHttpError(400, 'phone must be a valid phone number.');
  }
  if (
    body.specialRequests !== undefined &&
    (!Array.isArray(body.specialRequests) ||
      body.specialRequests.some((request) => typeof request !== 'string'))
  ) {
    throw createHttpError(400, 'specialRequests must be an array of strings.');
  }

  return {
    table: tableId,
    zone: body.zone || undefined,
    guests: Number(body.guests),
    date: body.date,
    timeSlot: body.timeSlot,
    customerName: String(body.customerName).trim(),
    phone,
    email: email.toLowerCase(),
    specialRequests: body.specialRequests || [],
    notes: typeof body.notes === 'string' ? body.notes.trim() : '',
  };
}

module.exports = {
  TIME_SLOTS,
  ZONES,
  createHttpError,
  generateBookingId,
  isValidDate,
  pricePreOrder,
  validateReservationFields,
};
