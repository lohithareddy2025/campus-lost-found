require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mongoose = require('mongoose');

const REMOVE_TITLES = [
  'Data Structures notebook',
  'College hoodie (navy)',
  'Silver key ring with two keys',
  'Scientific calculator (Casio fx-991)',
  'Prescription glasses in brown case'
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');

    const items = mongoose.connection.collection('items');
    const claims = mongoose.connection.collection('claims');

    const targets = await items.find({ title: { $in: REMOVE_TITLES } }).toArray();
    const ids = targets.map((t) => t._id);

    const claimResult = await claims.deleteMany({ item: { $in: ids } });
    const itemResult = await items.deleteMany({ _id: { $in: ids } });

    console.log('Matched items:', targets.length);
    targets.forEach((t) => console.log('  -', t.title, '(' + t.type + ')'));
    console.log('Deleted items:', itemResult.deletedCount);
    console.log('Deleted related claims:', claimResult.deletedCount);
    console.log('Items left in database:', await items.countDocuments());

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Cleanup failed:', err.message);
    process.exit(1);
  }
})();

