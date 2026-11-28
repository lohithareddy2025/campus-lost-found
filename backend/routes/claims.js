const express = require('express');
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Item = require('../models/item');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/claims
router.post('/', protect, async (req, res) => {
  try {
    const { itemId, proofDescription } = req.body;
    if (!itemId || !proofDescription || !proofDescription.trim()) {
      return res.status(400).json({ message: 'Item ID and proof description are required' });
    }

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ message: 'Invalid item ID format' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const userId = String(req.user.id || req.user._id);
    const claim = await Claim.create({
      item: itemId,
      claimant: userId,
      proofDescription: proofDescription.trim()
    });

    return res.status(201).json({ message: 'Claim submitted successfully', claim });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// GET /api/claims
router.get('/', protect, async (req, res) => {
  try {
    const claims = await Claim.find()
      .populate({ path: 'item', populate: { path: 'reportedBy', select: 'name' } })
      .populate('claimant', 'name email')
      .sort({ createdAt: -1 });

    if (req.user.role === 'admin') {
      return res.json(claims);
    }

    const userId = String(req.user.id || req.user._id);
    const userClaims = claims.filter((c) => {
      const isClaimant = c.claimant && c.claimant._id.toString() === userId;
      const isItemOwner = c.item && c.item.reportedBy && c.item.reportedBy._id.toString() === userId;
      return isClaimant || isItemOwner;
    });

    return res.json(userClaims);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// PATCH /api/claims/:id
router.patch('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid claim ID format' });
    }

    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    const claim = await Claim.findById(req.params.id).populate('item');
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    if (!claim.item) {
      return res.status(404).json({ message: 'Associated item no longer exists' });
    }

    const userId = String(req.user.id || req.user._id);
    const isOwner = claim.item.reportedBy && claim.item.reportedBy.toString() === userId;
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to review this claim' });
    }

    claim.status = status;
    await claim.save();

    if (status === 'approved') {
      await Item.findByIdAndUpdate(claim.item._id, { status: 'resolved' });
    }

    return res.json({ message: `Claim ${status}`, claim });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;
