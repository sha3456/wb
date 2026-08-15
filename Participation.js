const mongoose = require('mongoose');
const participationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Activity',
      required: true,
    },
    method: {
      type: String,
      enum: ['qr', 'manual'],
      default: 'qr',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved', // QR registrations auto-approved
    },
    gpsLat: { type: Number },
    gpsLng: { type: Number },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: { type: Date },
    certificateIssued: { type: Boolean, default: false },
    certificateIssuedAt: { type: Date },
    notes: { type: String },
    parentConsent: { type: Boolean, default: false },
    parentConsentAt: { type: Date },
  },
  { timestamps: true }
);
participationSchema.index({ student: 1, activity: 1 }, { unique: true });
module.exports = mongoose.model('Participation', participationSchema);