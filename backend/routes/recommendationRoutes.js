const express = require('express');
const RecommendationService = require('../services/RecommendationService');
const { verifyToken, optionalToken } = require('../middleware/auth');
const User = require('../models/User');
const ListeningHistory = require('../models/ListeningHistory');
const Rating = require('../models/Rating');

const router = express.Router();

const HABITS_MIN_SONGS = 10; // Số bài nghe tối thiểu để kích hoạt tab Thói quen

// Get user recommendation status - which tabs should be available
router.get('/user-status', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.json({ error: 'User not found' });

    const historyCount = await ListeningHistory.countDocuments({ userId: req.userId });
    const ratingCount = await Rating.countDocuments({ userId: req.userId });
    const hasGenres = (user.preferences?.favoriteGenres?.length || 0) > 0;
    const hasArtists = (user.preferences?.favoriteArtists?.length || 0) > 0;
    const hasProfile = !!(user.profile && (user.profile.age || user.profile.gender || user.profile.country));

    res.json({
      hasProfile,
      hasPreferences: hasGenres || hasArtists,
      hasGenres,
      hasArtists,
      hasHistory: historyCount > 0,
      hasRatings: ratingCount > 0,
      hasEnoughForHabits: historyCount >= HABITS_MIN_SONGS,
      historyCount,
      ratingCount,
      habitsMinSongs: HABITS_MIN_SONGS,
      favoriteGenres: user.preferences?.favoriteGenres || [],
      favoriteArtists: user.preferences?.favoriteArtists || [],
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get smart recommendations (auto-select best method)
router.get('/smart', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 20;
    const recommendations = await RecommendationService.getSmartRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get hybrid recommendations
router.get('/hybrid', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 20;
    const recommendations = await RecommendationService.getHybridRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get demographic-based recommendations (Hướng 1)
router.get('/demographic', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const recommendations = await RecommendationService.getDemographicRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get behavior-based recommendations (Hướng 2)
router.get('/behavior', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const recommendations = await RecommendationService.getBehaviorBasedRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get content-based recommendations
router.get('/content-based', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const recommendations = await RecommendationService.getContentBasedRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get collaborative recommendations
router.get('/collaborative', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const recommendations = await RecommendationService.getCollaborativeRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get genre-based recommendations
router.get('/genres', verifyToken, async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const recommendations = await RecommendationService.getGenreBasedRecommendations(
      req.userId,
      limit
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get trending recommendations
router.get('/trending', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const recommendations = await RecommendationService.getTrendingRecommendations(limit);
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get next song suggestions (when playing a song)
router.get('/next/:songId', optionalToken, async (req, res) => {
  try {
    const limit = req.query.limit || 5;
    const suggestions = await RecommendationService.getNextSongSuggestions(
      req.params.songId,
      req.userId,
      limit
    );
    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user embedding vector (for AI habits visualization)
router.get('/user-embedding', async (req, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: 'Cần đăng nhập để xem embedding' });
    }
    const embedding = await RecommendationService.buildUserEmbedding(req.userId);
    const featureKeys = ['danceability', 'energy', 'acousticness', 'instrumentalness', 'liveness', 'valence'];
    const featureLabels = {
      danceability: 'Mức độ dễ nhảy',
      energy: 'Năng lượng',
      acousticness: 'Acoustic (mộc)',
      instrumentalness: 'Nhạc không lời',
      liveness: 'Thu live',
      valence: 'Cảm xúc tích cực',
    };

    const embeddingMap = {};
    featureKeys.forEach((key, i) => {
      embeddingMap[key] = {
        value: Number(embedding[i].toFixed(3)),
        label: featureLabels[key],
        percent: Math.round(embedding[i] * 100),
      };
    });

    res.json({
      userId: req.userId,
      embedding: embeddingMap,
      rawVector: embedding.map(v => Number(v.toFixed(3))),
      description: 'Embedding vector được tính từ lịch sử nghe + đánh giá. Mỗi feature từ 0.0 đến 1.0.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
