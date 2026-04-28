const mongoose = require('mongoose');

const listeningHistorySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        songId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Song',
            required: true,
        },
        listenedAt: {
            type: Date,
            default: Date.now,
        },
        duration: {
            type: Number, // seconds listened
            default: 0,
        },
        completed: {
            type: Boolean,
            default: false,
        },
        timeOfDay: {
            type: String,
            enum: ['morning', 'afternoon', 'evening', 'night'],
        },
    },
    { timestamps: true }
);

// Index for efficient queries
listeningHistorySchema.index({ userId: 1, listenedAt: -1 });
listeningHistorySchema.index({ userId: 1, songId: 1 });

// Auto-set timeOfDay before saving
listeningHistorySchema.pre('save', function (next) {
    if (!this.timeOfDay) {
        const hour = new Date(this.listenedAt).getHours();
        if (hour >= 5 && hour < 12) this.timeOfDay = 'morning';
        else if (hour >= 12 && hour < 17) this.timeOfDay = 'afternoon';
        else if (hour >= 17 && hour < 21) this.timeOfDay = 'evening';
        else this.timeOfDay = 'night';
    }
    next();
});

module.exports = mongoose.model('ListeningHistory', listeningHistorySchema);
