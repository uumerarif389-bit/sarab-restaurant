const imageUrl = (name) => `${import.meta.env.BASE_URL}img/menu/${name}.jpg`;

export const demoMenu = [
  {
    _id: 'demo-menu-1',
    name: 'Truffle Mushroom Tart',
    category: 'Starters',
    description: 'Wild mushrooms and truffle cream in a crisp pastry shell.',
    price: 1450,
    image: imageUrl(1),
  },
  {
    _id: 'demo-menu-2',
    name: 'Sarab Signature Steak',
    category: 'Mains',
    description: 'Grilled tenderloin with seasonal vegetables and pepper sauce.',
    price: 4950,
    image: imageUrl(2),
  },
  {
    _id: 'demo-menu-3',
    name: 'Saffron Chicken',
    category: 'Mains',
    description: 'Saffron-marinated chicken served with fragrant rice.',
    price: 2850,
    image: imageUrl(3),
  },
  {
    _id: 'demo-menu-4',
    name: 'Pistachio Kunafa',
    category: 'Desserts',
    description: 'Warm kunafa with pistachio, cream, and floral syrup.',
    price: 1250,
    image: imageUrl(4),
  },
  {
    _id: 'demo-menu-5',
    name: 'Chocolate Fondant',
    category: 'Desserts',
    description: 'Warm dark chocolate cake with a soft center.',
    price: 1100,
    image: imageUrl(5),
  },
  {
    _id: 'demo-menu-6',
    name: 'Sarab Mint Cooler',
    category: 'Beverages',
    description: 'Fresh mint, lime, and sparkling water.',
    price: 650,
    image: imageUrl(6),
  },
];

export const demoTables = [
  { _id: 'demo-table-t1', tableNumber: 'T1', zone: 'Indoor AC', capacity: 2 },
  { _id: 'demo-table-t2', tableNumber: 'T2', zone: 'Indoor AC', capacity: 4 },
  { _id: 'demo-table-t3', tableNumber: 'T3', zone: 'Indoor AC', capacity: 6 },
  { _id: 'demo-table-r1', tableNumber: 'R1', zone: 'Rooftop', capacity: 2 },
  { _id: 'demo-table-r2', tableNumber: 'R2', zone: 'Rooftop', capacity: 4 },
  { _id: 'demo-table-r3', tableNumber: 'R3', zone: 'Rooftop', capacity: 6 },
  { _id: 'demo-table-v1', tableNumber: 'V1', zone: 'VIP Booth', capacity: 4 },
  { _id: 'demo-table-v2', tableNumber: 'V2', zone: 'VIP Booth', capacity: 6 },
];

export const demoTimeSlots = [
  '13:00 - 15:00',
  '15:00 - 17:00',
  '18:00 - 20:00',
  '20:00 - 22:00',
  '22:00 - 00:00',
];
