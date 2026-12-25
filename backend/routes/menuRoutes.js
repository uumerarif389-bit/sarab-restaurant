const express = require('express');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const menuItems = await MenuItem.find({ isAvailable: true })
      .sort({ category: 1, name: 1 })
      .lean();

    res.set('Cache-Control', 'public, max-age=300');
    return res.json(menuItems);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
