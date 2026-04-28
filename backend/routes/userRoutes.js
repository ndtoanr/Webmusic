const express = require('express');
const User = require('../models/User');
const ListeningHistory = require('../models/ListeningHistory');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update user profile (including personal info)
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { fullName, avatar, preferences, profile } = req.body;

    const updateData = { updatedAt: new Date() };
    if (fullName !== undefined) updateData.fullName = fullName;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (preferences !== undefined) updateData.preferences = preferences;
    if (profile !== undefined) updateData.profile = profile;

    const user = await User.findByIdAndUpdate(
      req.userId,
      updateData,
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update personal profile (age, gender, occupation, country)
router.put('/profile/personal', verifyToken, async (req, res) => {
  try {
    const { age, gender, occupation, country } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        'profile.age': age,
        'profile.gender': gender,
        'profile.occupation': occupation,
        'profile.country': country,
      },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add favorite song
router.post('/favorite-song/:songId', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user.preferences.favoriteSongs.includes(req.params.songId)) {
      user.preferences.favoriteSongs.push(req.params.songId);
      await user.save();
    }

    res.json({ message: 'Song added to favorites', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Remove favorite song
router.delete('/favorite-song/:songId', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    user.preferences.favoriteSongs = user.preferences.favoriteSongs.filter(
      (id) => id.toString() !== req.params.songId
    );

    await user.save();

    res.json({ message: 'Song removed from favorites', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update favorite genres
router.put('/preferences/genres', verifyToken, async (req, res) => {
  try {
    const { genres } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      { 'preferences.favoriteGenres': genres },
      { new: true }
    );

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update favorite artists
router.put('/preferences/artists', verifyToken, async (req, res) => {
  try {
    const { artists } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      { 'preferences.favoriteArtists': artists },
      { new: true }
    );

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ========== LISTENING HISTORY ==========

// POST /api/users/listening-history - Track a song play
router.post('/listening-history', verifyToken, async (req, res) => {
  try {
    const { songId, duration = 0, completed = false } = req.body;

    if (!songId) {
      return res.status(400).json({ message: 'songId là bắt buộc' });
    }

    const entry = new ListeningHistory({
      userId: req.userId,
      songId,
      duration,
      completed,
    });

    await entry.save();
    res.status(201).json(entry);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/users/listening-history/:id - Update listening duration
router.put('/listening-history/:id', verifyToken, async (req, res) => {
  try {
    const { duration, completed } = req.body;

    const entry = await ListeningHistory.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { duration, completed },
      { new: true }
    );

    if (!entry) {
      return res.status(404).json({ message: 'Không tìm thấy bản ghi' });
    }

    res.json(entry);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/users/listening-history - Get user's own listening history
router.get('/listening-history', verifyToken, async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;

    const history = await ListeningHistory.find({ userId: req.userId })
      .sort({ listenedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('songId', 'title artist album genre duration coverImage');

    const total = await ListeningHistory.countDocuments({ userId: req.userId });

    res.json({
      history,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      total,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
