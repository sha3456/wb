const mongoose = require('mongoose');
const medalSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['bronze', 'silver', 'gold'], // 3, 5, 10 participations
      required: true,
    },
    earnedAt: {
      type: Date,
      default: Date.now,
    },
    triggerCount: {
      type: Number, // how many participations triggered this medal
      required: true,
    },
  },
  { timestamps: true }
);
medalSchema.index({ student: 1, type: 1 }, { unique: true });
module.exports = mongoose.model('Medal', medalSchema);