require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/item');
const claimRoutes = require('./routes/claims');

const app = express();

app.use(cors());
app.use(express.json());

// serve the frontend page (backend/frontend/index.html)
app.use(express.static(require('path').join(__dirname, 'frontend')));

app.get('/api', (req, res) => {
  res.json({
    message: 'Campus Lost & Found API is running',
    endpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET  /api/items',
      'POST /api/items',
      'PATCH /api/items/:id/status',
      'DELETE /api/items/:id',
      'GET  /api/claims',
      'POST /api/claims',
      'PATCH /api/claims/:id'
    ]
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/claims', claimRoutes);

// anything that didn't match a route
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
