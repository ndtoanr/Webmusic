const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    songId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Song',
      required: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },
    review: String,
    liked: Boolean, // thumbs up/down
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Index to prevent duplicate ratings from same user on same song
ratingSchema.index({ userId: 1, songId: 1 }, { unique: true });

module.exports = mongoose.model('Rating', ratingSchema);
