require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');

const categories = ['Books and Study Materials','Electronics','Bicycles','Furniture','Hostel Essentials','Clothing','Sports Equipment','Others'];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-cart');
  await Promise.all([User.deleteMany({}), Product.deleteMany({})]);
  const seller = await User.create({ name: 'Campus Demo', email: process.env.INITIAL_ADMIN_EMAIL || 'demo@campuscart.edu', password: process.env.INITIAL_ADMIN_PASSWORD || 'Demo1234!', college: 'National Institute of Technology', department: 'Computer Science', year: 3, role: 'admin' });
  const products = [
    ['Engineering Mathematics', 'Complete set of first-year mathematics notes with solved examples.', 450, categories[0], 'Good', 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c'],
    ['MacBook Air M1', 'Well maintained laptop, battery health 92%, original charger included.', 52999, categories[1], 'Like New', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8'],
    ['Campus Bicycle', 'Comfortable city bicycle, serviced recently and ready to ride.', 3200, categories[2], 'Good', 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91'],
    ['Study Desk', 'Compact wooden desk with drawer, ideal for hostel rooms.', 2800, categories[3], 'Good', 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd'],
    ['Table Lamp', 'Warm LED study lamp with USB charging and three brightness levels.', 650, categories[4], 'Like New', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c']
  ];
  await Product.insertMany(products.map(([title,description,price,category,condition,image]) => ({ title, description, price, category, condition, images:[`${image}?auto=format&fit=crop&w=900&q=80`], seller:seller._id, college:seller.college, location:'Central Library Area' })));
  console.log('Seeded demo admin and 5 listings');
  await mongoose.disconnect();
}
seed().catch((error) => { console.error(error); process.exit(1); });
