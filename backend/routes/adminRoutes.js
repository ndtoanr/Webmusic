const express = require('express');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const Genre = require('../models/Genre');
const Song = require('../models/Song');
const User = require('../models/User');
const ListeningHistory = require('../models/ListeningHistory');
const Rating = require('../models/Rating');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Ensure uploads/covers directory exists
const coversDir = path.join(__dirname, '..', 'uploads', 'covers');
if (!fs.existsSync(coversDir)) {
    fs.mkdirSync(coversDir, { recursive: true });
}

// All admin routes require token + admin role
router.use(verifyToken, requireAdmin);

// ========== STATS ==========

// GET /api/admin/stats - Dashboard statistics
router.get('/stats', async (req, res) => {
    try {
        const [totalUsers, totalSongs, totalGenres, totalListens, totalRatings] =
            await Promise.all([
                User.countDocuments(),
                Song.countDocuments(),
                Genre.countDocuments(),
                ListeningHistory.countDocuments(),
                Rating.countDocuments(),
            ]);

        // Recent activity
        const recentListens = await ListeningHistory.find()
            .sort({ listenedAt: -1 })
            .limit(10)
            .populate('songId', 'title artist')
            .populate('userId', 'username fullName');

        // Top songs by listen count
        const topSongs = await ListeningHistory.aggregate([
            { $group: { _id: '$songId', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
        ]);

        const topSongIds = topSongs.map((s) => s._id);
        const topSongDetails = await Song.find({ _id: { $in: topSongIds } }).select(
            'title artist genre'
        );

        const topSongsWithDetails = topSongs.map((s) => {
            const song = topSongDetails.find(
                (d) => d._id.toString() === s._id.toString()
            );
            return { song, listenCount: s.count };
        });

        res.json({
            stats: { totalUsers, totalSongs, totalGenres, totalListens, totalRatings },
            recentListens,
            topSongs: topSongsWithDetails,
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// ========== GENRE MANAGEMENT ==========

// GET /api/admin/genres
router.get('/genres', async (req, res) => {
    try {
        const genres = await Genre.find().sort({ name: 1 });
        res.json(genres);
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// POST /api/admin/genres
router.post('/genres', async (req, res) => {
    try {
        const { name, displayName, description, icon } = req.body;
        if (!name || !displayName) {
            return res.status(400).json({ message: 'Tên thể loại là bắt buộc' });
        }

        const existing = await Genre.findOne({ name: name.toLowerCase() });
        if (existing) {
            return res.status(400).json({ message: 'Thể loại này đã tồn tại' });
        }

        const genre = new Genre({ name: name.toLowerCase(), displayName, description, icon });
        await genre.save();
        res.status(201).json(genre);
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// PUT /api/admin/genres/:id
router.put('/genres/:id', async (req, res) => {
    try {
        const { displayName, description, icon, isActive } = req.body;
        const genre = await Genre.findByIdAndUpdate(
            req.params.id,
            { displayName, description, icon, isActive },
            { new: true }
        );
        if (!genre) {
            return res.status(404).json({ message: 'Không tìm thấy thể loại' });
        }
        res.json(genre);
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// DELETE /api/admin/genres/:id
router.delete('/genres/:id', async (req, res) => {
    try {
        const genre = await Genre.findByIdAndDelete(req.params.id);
        if (!genre) {
            return res.status(404).json({ message: 'Không tìm thấy thể loại' });
        }
        res.json({ message: 'Đã xóa thể loại' });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// ========== SONG MANAGEMENT ==========

// Multer config for audio + cover upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'cover') {
            cb(null, coversDir);
        } else {
            cb(null, path.join(__dirname, '..', 'uploads'));
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        const prefix = file.fieldname === 'cover' ? 'cover-' : 'audio-';
        cb(null, prefix + uniqueSuffix + ext);
    },
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.fieldname === 'audio') {
            const allowedAudio = [
                'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/mp4',
                'audio/m4a', 'audio/x-m4a', 'audio/ogg',
                'audio/flac', 'audio/x-flac', 'audio/aac', 'audio/webm',
            ];
            if (allowedAudio.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new Error('Chỉ chấp nhận file nhạc (mp3, wav, m4a, ogg, flac, aac, webm)'), false);
            }
        } else if (file.fieldname === 'cover') {
            const allowedImage = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
            if (allowedImage.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new Error('Chỉ chấp nhận ảnh (jpg, png, webp)'), false);
            }
        } else {
            cb(null, false);
        }
    },
    limits: { fileSize: 20 * 1024 * 1024 },
});

const uploadFields = upload.fields([
    { name: 'audio', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
]);

// GET /api/admin/songs
router.get('/songs', async (req, res) => {
    try {
        const { page = 1, limit = 20, search } = req.query;
        let filter = {};

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { artist: { $regex: search, $options: 'i' } },
            ];
        }

        const songs = await Song.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Song.countDocuments(filter);

        res.json({
            songs,
            totalPages: Math.ceil(total / limit),
            currentPage: Number(page),
            total,
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// POST /api/admin/songs - Create song with optional audio + cover upload
router.post('/songs', uploadFields, async (req, res) => {
    try {
        const { title, artist, album, duration, genre, mood, popularity, features } = req.body;

        if (!title || !artist) {
            return res.status(400).json({ message: 'Tên bài hát và nghệ sĩ là bắt buộc' });
        }

        const songData = {
            title,
            artist,
            album,
            duration: duration ? Number(duration) : undefined,
            genre: genre ? (typeof genre === 'string' ? JSON.parse(genre) : genre) : [],
            mood: mood ? (typeof mood === 'string' ? JSON.parse(mood) : mood) : [],
            popularity: popularity ? Number(popularity) : 0,
        };

        if (features) {
            songData.features = typeof features === 'string' ? JSON.parse(features) : features;
        }

        if (req.files?.audio?.[0]) {
            songData.audioUrl = `/uploads/${req.files.audio[0].filename}`;
        }

        if (req.files?.cover?.[0]) {
            songData.coverImage = `/uploads/covers/${req.files.cover[0].filename}`;
        }

        const song = new Song(songData);
        await song.save();
        res.status(201).json(song);
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// PUT /api/admin/songs/:id
router.put('/songs/:id', uploadFields, async (req, res) => {
    try {
        const { title, artist, album, duration, genre, mood, popularity, features } = req.body;

        const updateData = {};
        if (title) updateData.title = title;
        if (artist) updateData.artist = artist;
        if (album !== undefined) updateData.album = album;
        if (duration) updateData.duration = Number(duration);
        if (genre) updateData.genre = typeof genre === 'string' ? JSON.parse(genre) : genre;
        if (mood) updateData.mood = typeof mood === 'string' ? JSON.parse(mood) : mood;
        if (popularity !== undefined) updateData.popularity = Number(popularity);
        if (features) updateData.features = typeof features === 'string' ? JSON.parse(features) : features;

        if (req.files?.audio?.[0]) {
            updateData.audioUrl = `/uploads/${req.files.audio[0].filename}`;
        }

        if (req.files?.cover?.[0]) {
            updateData.coverImage = `/uploads/covers/${req.files.cover[0].filename}`;
        }

        const song = await Song.findByIdAndUpdate(req.params.id, updateData, { new: true });
        if (!song) {
            return res.status(404).json({ message: 'Không tìm thấy bài hát' });
        }
        res.json(song);
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// DELETE /api/admin/songs/:id
router.delete('/songs/:id', async (req, res) => {
    try {
        const song = await Song.findByIdAndDelete(req.params.id);
        if (!song) {
            return res.status(404).json({ message: 'Không tìm thấy bài hát' });
        }
        // Also delete related ratings and listening history
        await Rating.deleteMany({ songId: req.params.id });
        await ListeningHistory.deleteMany({ songId: req.params.id });
        res.json({ message: 'Đã xóa bài hát' });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// ========== USER MANAGEMENT ==========

// GET /api/admin/users
router.get('/users', async (req, res) => {
    try {
        const { page = 1, limit = 20, search } = req.query;
        let filter = {};

        if (search) {
            filter.$or = [
                { username: { $regex: search, $options: 'i' } },
                { fullName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }

        const users = await User.find(filter)
            .select('-password')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await User.countDocuments(filter);

        res.json({
            users,
            totalPages: Math.ceil(total / limit),
            currentPage: Number(page),
            total,
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// GET /api/admin/users/:id/history - User listening history
router.get('/users/:id/history', async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;

        const history = await ListeningHistory.find({ userId: req.params.id })
            .sort({ listenedAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('songId', 'title artist genre duration');

        const total = await ListeningHistory.countDocuments({ userId: req.params.id });

        // Stats
        const stats = await ListeningHistory.aggregate([
            { $match: { userId: require('mongoose').Types.ObjectId(req.params.id) } },
            {
                $group: {
                    _id: null,
                    totalListens: { $sum: 1 },
                    totalDuration: { $sum: '$duration' },
                    avgDuration: { $avg: '$duration' },
                },
            },
        ]);

        // Time of day distribution
        const timeDistribution = await ListeningHistory.aggregate([
            { $match: { userId: require('mongoose').Types.ObjectId(req.params.id) } },
            { $group: { _id: '$timeOfDay', count: { $sum: 1 } } },
        ]);

        res.json({
            history,
            totalPages: Math.ceil(total / limit),
            currentPage: Number(page),
            total,
            stats: stats[0] || { totalListens: 0, totalDuration: 0, avgDuration: 0 },
            timeDistribution,
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});
// ========== AUTO-GENERATE FEATURES ==========

// Genre-based feature profiles (đặc trưng âm thanh theo thể loại)
const GENRE_FEATURE_PROFILES = {
    'pop': { danceability: 0.72, energy: 0.68, acousticness: 0.18, instrumentalness: 0.03, liveness: 0.15, valence: 0.65, tempo: 118 },
    'rock': { danceability: 0.52, energy: 0.85, acousticness: 0.15, instrumentalness: 0.08, liveness: 0.22, valence: 0.55, tempo: 130 },
    'ballad': { danceability: 0.30, energy: 0.28, acousticness: 0.75, instrumentalness: 0.05, liveness: 0.12, valence: 0.25, tempo: 75 },
    'electronic': { danceability: 0.88, energy: 0.82, acousticness: 0.05, instrumentalness: 0.45, liveness: 0.18, valence: 0.60, tempo: 128 },
    'r&b': { danceability: 0.68, energy: 0.55, acousticness: 0.30, instrumentalness: 0.04, liveness: 0.14, valence: 0.52, tempo: 95 },
    'hip-hop': { danceability: 0.80, energy: 0.72, acousticness: 0.10, instrumentalness: 0.06, liveness: 0.20, valence: 0.48, tempo: 105 },
    'jazz': { danceability: 0.48, energy: 0.40, acousticness: 0.72, instrumentalness: 0.35, liveness: 0.28, valence: 0.45, tempo: 110 },
    'classical': { danceability: 0.22, energy: 0.25, acousticness: 0.92, instrumentalness: 0.85, liveness: 0.10, valence: 0.30, tempo: 90 },
    'country': { danceability: 0.55, energy: 0.58, acousticness: 0.62, instrumentalness: 0.02, liveness: 0.20, valence: 0.62, tempo: 112 },
    'latin': { danceability: 0.82, energy: 0.72, acousticness: 0.22, instrumentalness: 0.03, liveness: 0.25, valence: 0.72, tempo: 105 },
    'metal': { danceability: 0.38, energy: 0.95, acousticness: 0.02, instrumentalness: 0.12, liveness: 0.30, valence: 0.35, tempo: 145 },
    'indie': { danceability: 0.55, energy: 0.58, acousticness: 0.48, instrumentalness: 0.15, liveness: 0.18, valence: 0.50, tempo: 115 },
    'disco': { danceability: 0.85, energy: 0.78, acousticness: 0.12, instrumentalness: 0.08, liveness: 0.22, valence: 0.78, tempo: 120 },
    'funk': { danceability: 0.82, energy: 0.75, acousticness: 0.18, instrumentalness: 0.10, liveness: 0.25, valence: 0.70, tempo: 108 },
    'soul': { danceability: 0.58, energy: 0.50, acousticness: 0.45, instrumentalness: 0.05, liveness: 0.18, valence: 0.55, tempo: 95 },
    'reggae': { danceability: 0.72, energy: 0.50, acousticness: 0.35, instrumentalness: 0.08, liveness: 0.20, valence: 0.68, tempo: 85 },
    'blues': { danceability: 0.45, energy: 0.48, acousticness: 0.65, instrumentalness: 0.10, liveness: 0.22, valence: 0.35, tempo: 88 },
    'default': { danceability: 0.55, energy: 0.55, acousticness: 0.35, instrumentalness: 0.10, liveness: 0.18, valence: 0.50, tempo: 110 },
};

// Thêm random nhỏ để mỗi bài hát khác nhau (±0.1)
function addVariation(value, range = 0.1) {
    const variation = (Math.random() - 0.5) * 2 * range;
    return Math.max(0, Math.min(1, Number((value + variation).toFixed(2))));
}

function addTempoVariation(baseTempo, range = 15) {
    return Math.round(baseTempo + (Math.random() - 0.5) * 2 * range);
}

// POST /api/admin/generate-features - Auto-generate features cho tất cả bài hát
router.post('/generate-features', async (req, res) => {
    try {
        const { overwrite = false } = req.body;
        const filter = overwrite ? {} : { $or: [{ features: null }, { features: { $exists: false } }] };
        const songs = await Song.find(filter);

        const results = [];
        for (const song of songs) {
            // Tìm genre profile phù hợp nhất
            let profile = GENRE_FEATURE_PROFILES['default'];
            const songGenres = (song.genre || []).map(g => g.toLowerCase().trim());

            if (songGenres.length > 0) {
                // Tính trung bình features từ tất cả genre
                const matchedProfiles = songGenres
                    .map(g => GENRE_FEATURE_PROFILES[g])
                    .filter(Boolean);

                if (matchedProfiles.length > 0) {
                    profile = {};
                    const keys = Object.keys(matchedProfiles[0]);
                    keys.forEach(key => {
                        profile[key] = matchedProfiles.reduce((sum, p) => sum + p[key], 0) / matchedProfiles.length;
                    });
                }
            }

            // Gán features với variation nhỏ
            const features = {
                danceability: addVariation(profile.danceability),
                energy: addVariation(profile.energy),
                acousticness: addVariation(profile.acousticness),
                instrumentalness: addVariation(profile.instrumentalness),
                liveness: addVariation(profile.liveness),
                valence: addVariation(profile.valence),
                tempo: addTempoVariation(profile.tempo),
            };

            song.features = features;
            await song.save();

            results.push({
                _id: song._id,
                title: song.title,
                artist: song.artist,
                genre: song.genre,
                features,
                matchedGenres: songGenres.filter(g => GENRE_FEATURE_PROFILES[g]),
            });
        }

        res.json({
            message: `Đã gán features cho ${results.length} bài hát`,
            total: results.length,
            genreProfiles: Object.keys(GENRE_FEATURE_PROFILES).filter(k => k !== 'default'),
            songs: results,
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

// GET /api/admin/features-overview - Xem tổng quan features đã gán
router.get('/features-overview', async (req, res) => {
    try {
        const allSongs = await Song.find({}).select('title artist genre features');
        const withFeatures = allSongs.filter(s => s.features && Object.keys(s.features).length > 0);
        const withoutFeatures = allSongs.filter(s => !s.features || Object.keys(s.features).length === 0);

        // Tính giá trị trung bình toàn bộ
        const featureKeys = ['danceability', 'energy', 'acousticness', 'instrumentalness', 'liveness', 'valence'];
        const averages = {};
        featureKeys.forEach(key => {
            const values = withFeatures.map(s => s.features[key]).filter(v => v !== undefined);
            averages[key] = values.length > 0 ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(3)) : 0;
        });

        res.json({
            total: allSongs.length,
            withFeatures: withFeatures.length,
            withoutFeatures: withoutFeatures.length,
            averageFeatures: averages,
            genreProfiles: GENRE_FEATURE_PROFILES,
            songs: withFeatures.map(s => ({
                _id: s._id,
                title: s.title,
                artist: s.artist,
                genre: s.genre,
                features: s.features,
            })),
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});
// ========== USER HABITS (AI ANALYSIS) ==========

const HABITS_MIN_SONGS = 10;
const RecommendationService = require('../services/RecommendationService');

// GET /api/admin/user-habits - Phân tích thói quen AI của tất cả users
router.get('/user-habits', async (req, res) => {
    try {
        const featureKeys = ['danceability', 'energy', 'acousticness', 'instrumentalness', 'liveness', 'valence'];
        const featureLabels = {
            danceability: 'Nhảy/Groove',
            energy: 'Năng lượng',
            acousticness: 'Acoustic',
            instrumentalness: 'Nhạc cụ',
            liveness: 'Trực tiếp',
            valence: 'Vui/Tích cực',
        };

        const users = await User.find().select('-password');
        const results = [];

        for (const user of users) {
            const historyCount = await ListeningHistory.countDocuments({ userId: user._id });
            const ratingCount = await Rating.countDocuments({ userId: user._id });
            const hasEnoughForHabits = historyCount >= HABITS_MIN_SONGS;

            const userData = {
                _id: user._id,
                username: user.username,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                historyCount,
                ratingCount,
                hasEnoughForHabits,
                habitsMinSongs: HABITS_MIN_SONGS,
                // Profile preferences (thủ công)
                profileGenres: user.preferences?.favoriteGenres || [],
                profileArtists: user.preferences?.favoriteArtists || [],
            };

            if (hasEnoughForHabits) {
                try {
                    // Tính embedding vector
                    const embedding = await RecommendationService.buildUserEmbedding(user._id);
                    const hasEmbedding = embedding.some(v => v !== 0);

                    if (hasEmbedding) {
                        // Map embedding sang feature names
                        const embeddingMap = {};
                        featureKeys.forEach((key, i) => {
                            embeddingMap[key] = {
                                value: Number(embedding[i].toFixed(3)),
                                label: featureLabels[key],
                            };
                        });

                        // Tìm top features (cao nhất)
                        const sortedFeatures = featureKeys
                            .map((key, i) => ({ key, value: embedding[i], label: featureLabels[key] }))
                            .sort((a, b) => b.value - a.value);

                        // So sánh với genre profiles → tìm genre ưa thích nhất (AI detected)
                        const genreScores = [];
                        for (const [genre, profile] of Object.entries(GENRE_FEATURE_PROFILES)) {
                            if (genre === 'default') continue;
                            const genreVec = featureKeys.map(key => profile[key] || 0);
                            // Cosine similarity
                            let dot = 0, normA = 0, normB = 0;
                            for (let i = 0; i < embedding.length; i++) {
                                dot += embedding[i] * genreVec[i];
                                normA += embedding[i] * embedding[i];
                                normB += genreVec[i] * genreVec[i];
                            }
                            normA = Math.sqrt(normA);
                            normB = Math.sqrt(normB);
                            const similarity = (normA && normB) ? dot / (normA * normB) : 0;
                            genreScores.push({ genre, similarity: Number(similarity.toFixed(3)) });
                        }
                        genreScores.sort((a, b) => b.similarity - a.similarity);

                        userData.embedding = embeddingMap;
                        userData.topFeatures = sortedFeatures.slice(0, 3).map(f => `${f.label}: ${(f.value * 100).toFixed(0)}%`);
                        userData.aiDetectedGenres = genreScores.slice(0, 5); // Top 5 genres
                        userData.aiTopGenre = genreScores[0]?.genre || null;
                    }
                } catch (e) {
                    console.error(`Error building embedding for ${user.username}:`, e.message);
                }
            }

            results.push(userData);
        }

        // Sort: users có habits lên trước
        results.sort((a, b) => {
            if (a.hasEnoughForHabits && !b.hasEnoughForHabits) return -1;
            if (!a.hasEnoughForHabits && b.hasEnoughForHabits) return 1;
            return b.historyCount - a.historyCount;
        });

        res.json({
            total: results.length,
            habitsMinSongs: HABITS_MIN_SONGS,
            usersWithHabits: results.filter(u => u.hasEnoughForHabits).length,
            users: results,
        });
    } catch (error) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
});

module.exports = router;
