const express = require('express');
const Song = require('../models/Song');
const Rating = require('../models/Rating');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Middleware to verify token (optional for some endpoints)
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.userId = decoded.id;
    } catch (error) {
      // Token invalid, continue without user
    }
  }

  next();
};

// Get all songs with filtering
router.get('/', verifyToken, async (req, res) => {
  try {
    const { genre, artist, search, page = 1, limit = 20 } = req.query;
    let filter = {};

    if (genre) {
      filter.genre = genre;
    }

    if (artist) {
      filter.artist = { $regex: artist, $options: 'i' };
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { artist: { $regex: search, $options: 'i' } },
      ];
    }

    const songs = await Song.find(filter)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Song.countDocuments(filter);

    res.json({
      songs,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single song
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const song = await Song.findById(req.params.id);

    if (!song) {
      return res.status(404).json({ message: 'Song not found' });
    }

    // Get user's rating if authenticated
    let userRating = null;
    if (req.userId) {
      userRating = await Rating.findOne({
        userId: req.userId,
        songId: req.params.id,
      });
    }

    res.json({ song, userRating });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get genres
router.get('/data/genres', async (req, res) => {
  try {
    const genres = await Song.distinct('genre');
    res.json({ genres });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get artists
router.get('/data/artists', async (req, res) => {
  try {
    const artists = await Song.distinct('artist');
    res.json({ artists });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get genres list from Genre model (public)
router.get('/data/genre-list', async (req, res) => {
  try {
    const Genre = require('../models/Genre');
    const genres = await Genre.find({ isActive: true }).sort({ name: 1 });
    res.json({ genres });
  } catch (error) {
    // Fallback to distinct genres from songs if Genre model has issues
    const genres = await Song.distinct('genre');
    res.json({ genres: genres.map(g => ({ name: g, displayName: g, icon: '🎵' })) });
  }
});

module.exports = router;
