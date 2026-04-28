const express = require('express');
const Rating = require('../models/Rating');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Middleware to verify token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Create or update rating
router.post('/', verifyToken, async (req, res) => {
  try {
    const { songId, rating, review, liked } = req.body;

    if (!songId || !rating) {
      return res.status(400).json({ message: 'songId and rating are required' });
    }

    // Check if rating exists
    let existingRating = await Rating.findOne({
      userId: req.userId,
      songId,
    });

    if (existingRating) {
      existingRating.rating = rating;
      existingRating.review = review;
      existingRating.liked = liked;
      await existingRating.save();
      return res.json(existingRating);
    }

    // Create new rating
    const newRating = new Rating({
      userId: req.userId,
      songId,
      rating,
      review,
      liked,
    });

    await newRating.save();

    res.status(201).json(newRating);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's ratings
router.get('/user/:userId', async (req, res) => {
  try {
    const ratings = await Rating.find({ userId: req.params.userId })
      .populate('songId')
      .sort({ createdAt: -1 });

    res.json(ratings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get song's ratings
router.get('/song/:songId', async (req, res) => {
  try {
    const ratings = await Rating.find({ songId: req.params.songId })
      .populate('userId', 'username fullName avatar')
      .sort({ createdAt: -1 });

    const averageRating =
      ratings.length > 0
        ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
        : 0;

    res.json({ ratings, averageRating, totalRatings: ratings.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete rating
router.delete('/:ratingId', verifyToken, async (req, res) => {
  try {
    const rating = await Rating.findById(req.params.ratingId);

    if (!rating) {
      return res.status(404).json({ message: 'Rating not found' });
    }

    if (rating.userId.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Rating.findByIdAndDelete(req.params.ratingId);

    res.json({ message: 'Rating deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
