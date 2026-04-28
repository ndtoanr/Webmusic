const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const Song = require('../models/Song');

const router = express.Router();

// Ensure uploads/covers directory exists
const coversDir = path.join(__dirname, '..', 'uploads', 'covers');
if (!fs.existsSync(coversDir)) {
  fs.mkdirSync(coversDir, { recursive: true });
}

// Multer config for audio files
const audioStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, 'audio-' + uniqueSuffix + ext);
  },
});

const audioFilter = (req, file, cb) => {
  const allowedTypes = [
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/mp4',
    'audio/m4a', 'audio/x-m4a', 'audio/ogg',
    'audio/flac', 'audio/x-flac', 'audio/aac', 'audio/webm',
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file nhạc (mp3, wav, m4a, ogg, flac, aac, webm)'), false);
  }
};

const uploadAudio = multer({
  storage: audioStorage,
  fileFilter: audioFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
});

// Multer config for cover images
const coverStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, coversDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, 'cover-' + uniqueSuffix + ext);
  },
});

const coverFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận ảnh (jpg, png, webp)'), false);
  }
};

const uploadCover = multer({
  storage: coverStorage,
  fileFilter: coverFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});

// Auth middleware
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Cần đăng nhập để upload' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token không hợp lệ' });
  }
};

// POST /api/upload/audio/:songId - Upload audio file for a song
router.post('/audio/:songId', verifyToken, uploadAudio.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn file nhạc' });
    }

    const song = await Song.findById(req.params.songId);
    if (!song) {
      return res.status(404).json({ message: 'Không tìm thấy bài hát' });
    }

    song.audioUrl = `/uploads/${req.file.filename}`;
    await song.save();

    res.json({
      message: 'Upload thành công',
      audioUrl: song.audioUrl,
      song,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi upload', error: error.message });
  }
});

// POST /api/upload/cover/:songId - Upload cover image for a song
router.post('/cover/:songId', verifyToken, uploadCover.single('cover'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn ảnh bìa' });
    }

    const song = await Song.findById(req.params.songId);
    if (!song) {
      return res.status(404).json({ message: 'Không tìm thấy bài hát' });
    }

    song.coverImage = `/uploads/covers/${req.file.filename}`;
    await song.save();

    res.json({
      message: 'Upload ảnh bìa thành công',
      coverImage: song.coverImage,
      song,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi upload ảnh bìa', error: error.message });
  }
});

module.exports = router;
