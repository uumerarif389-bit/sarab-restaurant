require('dotenv').config();

const mongoose = require('mongoose');
const MenuItem = require('./models/MenuItem');
const Table = require('./models/Table');

const tables = [
  { tableNumber: 'T1', zone: 'Indoor AC', capacity: 2 },
  { tableNumber: 'T2', zone: 'Indoor AC', capacity: 4 },
  { tableNumber: 'T3', zone: 'Indoor AC', capacity: 6 },
  { tableNumber: 'R1', zone: 'Rooftop', capacity: 2 },
  { tableNumber: 'R2', zone: 'Rooftop', capacity: 4 },
  { tableNumber: 'R3', zone: 'Rooftop', capacity: 6 },
  { tableNumber: 'V1', zone: 'VIP Booth', capacity: 4 },
  { tableNumber: 'V2', zone: 'VIP Booth', capacity: 6 },
];

const menuItems = [
  {
    name: 'Truffle Mushroom Tart',
    category: 'Starters',
    description: 'Wild mushrooms and truffle cream in a crisp pastry shell.',
    price: 1450,
    image: '/img/menu/1.jpg',
  },
  {
    name: 'Sarab Signature Steak',
    category: 'Mains',
    description: 'Grilled tenderloin with seasonal vegetables and pepper sauce.',
    price: 4950,
    image: '/img/menu/2.jpg',
  },
  {
    name: 'Saffron Chicken',
    category: 'Mains',
    description: 'Saffron-marinated chicken served with fragrant rice.',
    price: 2850,
    image: '/img/menu/3.jpg',
  },
  {
    name: 'Pistachio Kunafa',
    category: 'Desserts',
    description: 'Warm kunafa with pistachio, cream, and floral syrup.',
    price: 1250,
    image: '/img/menu/4.jpg',
  },
  {
    name: 'Chocolate Fondant',
    category: 'Desserts',
    description: 'Warm dark chocolate cake with a soft center.',
    price: 1100,
    image: '/img/menu/5.jpg',
  },
  {
    name: 'Sarab Mint Cooler',
    category: 'Beverages',
    description: 'Fresh mint, lime, and sparkling water.',
    price: 650,
    image: '/img/menu/6.jpg',
  },
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Table.deleteMany({});
    await MenuItem.deleteMany({});
    await Table.insertMany(tables);
    await MenuItem.insertMany(menuItems);
    console.log(`Seeded ${tables.length} tables and ${menuItems.length} menu items.`);
  } catch (error) {
    console.error('Database seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
