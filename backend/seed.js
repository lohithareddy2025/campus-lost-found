require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/user');
const Item = require('./models/item');
const Claim = require('./models/claim');

const DEMO_EMAILS = ['student@campus.edu', 'admin@campus.edu'];

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const ITEMS = [
  {
    title: 'Black leather wallet',
    type: 'lost',
    category: 'Accessories',
    description: 'Black leather wallet with an Aadhaar card and two debit cards inside. Small tear on the inner pocket.',
    location: 'Central Library, 2nd floor reading room',
    date: daysAgo(1)
  },
  {
    title: 'Student ID card - B.Tech CSE',
    type: 'found',
    category: 'ID Cards',
    description: 'Found a student ID card near the canteen counter. Name partially visible, roll number starts with 22.',
    location: 'Main Canteen',
    date: daysAgo(2)
  },
  {
    title: 'Blue water bottle',
    type: 'lost',
    category: 'Other',
    description: 'Blue Milton water bottle with a sticker of a mountain on the side. Left it after the morning lecture.',
    location: 'Lecture Hall LH-3',
    date: daysAgo(2)
  },
  {
    title: 'Wireless earbuds (white case)',
    type: 'found',
    category: 'Electronics',
    description: 'White earbuds case found on a bench outside the CS block. Charging case is scratched on the back.',
    location: 'Outside CS Block, bench near the stairs',
    date: daysAgo(3)
  },
  {
    title: 'Data Structures notebook',
    type: 'lost',
    category: 'Books & Notes',
    description: 'Spiral notebook with handwritten DS notes and two unit-test papers folded inside the back cover.',
    location: 'Library issue counter',
    date: daysAgo(4)
  },
  {
    title: 'College hoodie (navy)',
    type: 'found',
    category: 'Clothing',
    description: 'Navy blue hoodie with the university logo, size M, left in the lab after the afternoon session.',
    location: 'Computer Lab 2',
    date: daysAgo(5)
  },
  {
    title: 'Laptop charger (65W USB-C)',
    type: 'lost',
    category: 'Electronics',
    description: 'White 65W USB-C laptop charger with a small blue tape mark near the plug.',
    location: 'Seminar Hall',
    date: daysAgo(6)
  },
  {
    title: 'Silver key ring with two keys',
    type: 'found',
    category: 'Other',
    description: 'Key ring with two keys and a small red tag. Found on the steps of the admin building.',
    location: 'Administrative Building entrance',
    date: daysAgo(7)
  },
  {
    title: 'Scientific calculator (Casio fx-991)',
    type: 'lost',
    category: 'Electronics',
    description: 'Casio fx-991 calculator with my roll number written in black marker on the back.',
    location: 'Physics Lab',
    date: daysAgo(9)
  },
  {
    title: 'Prescription glasses in brown case',
    type: 'found',
    category: 'Accessories',
    description: 'Brown spectacle case with rimless glasses inside, found on a table in the reading area.',
    location: 'Central Library, ground floor',
    date: daysAgo(11)
  }
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');

  await User.deleteMany({ email: { $in: DEMO_EMAILS } });
  await Item.deleteMany({});
  await Claim.deleteMany({});

  const student = await User.create({
    name: 'Demo Student',
    email: 'student@campus.edu',
    password: await bcrypt.hash('student123', 10),
    role: 'student'
  });

  await User.create({
    name: 'Demo Admin',
    email: 'admin@campus.edu',
    password: await bcrypt.hash('admin123', 10),
    role: 'admin'
  });

  const docs = ITEMS.map((item) => ({ ...item, reportedBy: student._id }));
  const created = await Item.insertMany(docs);

  console.log(`Inserted ${created.length} items`);
  console.log('Student login: student@campus.edu / student123');
  console.log('Admin login:   admin@campus.edu / admin123');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
