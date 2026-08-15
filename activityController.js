const QRCode = require('qrcode');
const Activity = require('../models/Activity');
const Participation = require('../models/Participation');

// @GET /api/activities
exports.getAllActivities = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };
    if (type) query.type = type;
    const activities = await Activity.find(query)
      .populate('createdBy', 'name')
      .populate('participantCount')
      .sort({ date: -1, startTime: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Activity.countDocuments(query);
    // Filter by virtual status if requested
    let result = activities;
    if (status) result = activities.filter(a => a.status === status);
    res.status(200).json({
      success: true,
      count: result.length,
      total,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// @GET /api/activities/:id
exports.getActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('participantCount');

    if (!activity || !activity.isActive) {
      return res.status(404).json({ success: false, message: 'النشاط غير موجود' });
    }

    res.status(200).json({ success: true, data: activity });
  } catch (err) {
    next(err);
  }
};

// @POST /api/activities  (teacher only)
exports.createActivity = async (req, res, next) => {
  try {
    const { name, description, date, startTime, endTime, type, location, gpsLat, gpsLng, gpsRadius, parentConsentRequired } = req.body;

    const activity = await Activity.create({
      name, description, date, startTime, endTime,
      type, location, gpsLat, gpsLng, gpsRadius,
      parentConsentRequired: type === 'outside' ? (parentConsentRequired ?? true) : false,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: activity });
  } catch (err) {
    next(err);
  }
};

// @PATCH /api/activities/:id  (teacher only)
exports.updateActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!activity) return res.status(404).json({ success: false, message: 'النشاط غير موجود' });

    res.status(200).json({ success: true, data: activity });
  } catch (err) {
    next(err);
  }
};

// @DELETE /api/activities/:id  (teacher only — soft delete)
exports.deleteActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!activity) return res.status(404).json({ success: false, message: 'النشاط غير موجود' });

    res.status(200).json({ success: true, message: 'تم حذف النشاط' });
  } catch (err) {
    next(err);
  }
};

// @GET /api/activities/:id/qr  — generate QR image (base64 PNG)
exports.getActivityQR = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: 'النشاط غير موجود' });

    const payload = JSON.stringify({
      actId: activity._id,
      token: activity.qrToken,
      date: activity.date,
      start: activity.startTime,
      end: activity.endTime,
    });

    const qrDataURL = await QRCode.toDataURL(payload, {
      width: 400,
      margin: 2,
      color: { dark: '#1a1a2e', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    });

    res.status(200).json({ success: true, data: { qr: qrDataURL, token: activity.qrToken } });
  } catch (err) {
    next(err);
  }
};

// @GET /api/activities/:id/participants  (teacher only)
exports.getParticipants = async (req, res, next) => {
  try {
    const participations = await Participation.find({ activity: req.params.id })
      .populate('student', 'name grade studentId avatar')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: participations.length, data: participations });
  } catch (err) {
    next(err);
  }
};
