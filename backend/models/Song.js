const mongoose = require('mongoose');

const songSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    artist: {
      type: String,
      required: true,
    },
    album: String,
    duration: Number, // in seconds
    genre: [String], // ['pop', 'rock']
    mood: [String], // ['happy', 'sad', 'energetic']
    popularity: { type: Number, default: 0 }, // 0-100
    releaseDate: Date,
    coverImage: String,
    audioUrl: String,
    lyrics: String,
    features: {
      danceability: Number, // 0-1
      energy: Number, // 0-1
      acousticness: Number, // 0-1
      instrumentalness: Number, // 0-1
      liveness: Number, // 0-1
      valence: Number, // 0-1 (musical positiveness)
      tempo: Number, // BPM
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Song', songSchema);
