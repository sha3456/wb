const mongoose = require('mongoose');
const { randomUUID } = require('crypto');
const activitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'اسم النشاط مطلوب'],
      trim: true,
    },
    description: { type: String, trim: true },
    date: {
      type: String, // "YYYY-MM-DD"
      required: [true, 'تاريخ النشاط مطلوب'],
    },
    startTime: {
      type: String, // "HH:MM"
      required: [true, 'وقت بداية النشاط مطلوب'],
    },
    endTime: {
      type: String, // "HH:MM"
      required: [true, 'وقت نهاية النشاط مطلوب'],
    },
    type: {
      type: String,
      enum: ['inside', 'outside'],
      required: true,
    },
    location: { type: String, trim: true },
    // GPS center for optional geo-fencing
    gpsLat: { type: Number },
    gpsLng: { type: Number },
    gpsRadius: { type: Number, default: 200 }, // meters
    // QR Code
    qrToken: {
      type: String,
      unique: true,
      default: () => randomUUID(),
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: { type: Boolean, default: true },
    parentConsentRequired: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);
activitySchema.virtual('status').get(function () {
  const now = new Date();
  const actDate = new Date(`${this.date}T${this.startTime}`);
  const actEnd  = new Date(`${this.date}T${this.endTime}`);
  if (now < actDate) return 'upcoming';
  if (now >= actDate && now <= actEnd) return 'active';
  return 'completed';
});
activitySchema.virtual('participantCount', {
  ref: 'Participation',
  localField: '_id',
  foreignField: 'activity',
  count: true,
});
module.exports = mongoose.model('Activity', activitySchema);