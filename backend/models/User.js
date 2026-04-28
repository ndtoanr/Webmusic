const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    fullName: String,
    avatar: String,
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    // Thông tin cá nhân (Hướng 1 - Explicit)
    profile: {
      age: Number,
      gender: { type: String, enum: ['male', 'female', 'other'] },
      occupation: String,
      country: String,
    },
    preferences: {
      favoriteGenres: [String], // ['pop', 'rock', 'jazz']
      favoriteArtists: [String],
      favoriteSongs: [mongoose.Schema.Types.ObjectId],
    },
    listeningHistory: [
      {
        songId: mongoose.Schema.Types.ObjectId,
        listenedAt: { type: Date, default: Date.now },
        duration: Number, // seconds listened
      },
    ],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare passwords
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
