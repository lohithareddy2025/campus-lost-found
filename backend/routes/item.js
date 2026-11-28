const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/item');
const { protect } = require('../middleware/auth');

const router = express.Router();

const VALID_TYPES = ['lost', 'found'];
const VALID_CATEGORIES = ['Electronics', 'ID Cards', 'Books & Notes', 'Accessories', 'Clothing', 'Other'];
const VALID_STATUSES = ['open', 'claimed', 'resolved'];

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/items
router.get('/', async (req, res) => {
  try {
    const { search, category, location, type, sort } = req.query;
    const query = {};

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (location && location.trim()) {
      query.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
    }

    if (type && type !== 'All') {
      query.type = type;
    }

    const sortOrder = sort === 'oldest' ? { date: 1 } : { date: -1 };
    const items = await Item.find(query)
      .populate('reportedBy', 'name email')
      .sort(sortOrder);

    return res.json(items);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// POST /api/items
router.post('/', protect, async (req, res) => {
  try {
    const { title, type, category, description, location, date, imageUrl } = req.body;

    if (!title || !type || !category || !description || !location || !date) {
      return res.status(400).json({ message: 'Missing required item fields' });
    }

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ message: 'Type must be lost or found' });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Invalid item category' });
    }

    if (Number.isNaN(Date.parse(date))) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    const oppositeType = type === 'lost' ? 'found' : 'lost';
    const possibleMatches = await Item.find({
      type: oppositeType,
      category,
      status: 'open'
    }).select('title location date');

    const userId = req.user.id || req.user._id;

    const newItem = await Item.create({
      title: title.trim(),
      type,
      category,
      description: description.trim(),
      location: location.trim(),
      date: new Date(date),
      imageUrl: imageUrl && imageUrl.trim() ? imageUrl.trim() : undefined,
      reportedBy: userId
    });

    return res.status(201).json({
      message: 'Item reported successfully',
      item: newItem,
      duplicateAlert: possibleMatches.length > 0
        ? `Alert: ${possibleMatches.length} matching ${oppositeType} item(s) exist in ${category}!`
        : null,
      matches: possibleMatches
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

// PATCH /api/items/:id/status
router.patch('/:id/status', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item ID format' });
    }

    const { status } = req.body;
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be open, claimed, or resolved' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const userId = String(req.user.id || req.user._id);
    if ((!item.reportedBy || item.reportedBy.toString() !== userId) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this item' });
    }

    item.status = status;
    await item.save();
    return res.json({ message: 'Status updated', item });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// DELETE /api/items/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid item ID format' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const userId = String(req.user.id || req.user._id);
    if ((!item.reportedBy || item.reportedBy.toString() !== userId) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this item' });
    }

    await item.deleteOne();
    return res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;
