const User = require('../models/User');
const Activity = require('../models/Activity');
const Participation = require('../models/Participation');
const Medal = require('../models/Medal');
exports.getOverview = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalActivities,
      totalParticipations,
      insideActivities,
      outsideActivities,
      certificatesIssued,
    ] = await Promise.all([
      User.countDocuments({ role: 'student', isActive: true }),
      Activity.countDocuments({ isActive: true }),
      Participation.countDocuments({ status: 'approved' }),
      Activity.countDocuments({ type: 'inside', isActive: true }),
      Activity.countDocuments({ type: 'outside', isActive: true }),
      Participation.countDocuments({ certificateIssued: true }),
    ]);
    res.status(200).json({
      success: true,
      data: {
        totalStudents,
        totalActivities,
        totalParticipations,
        insideActivities,
        outsideActivities,
        certificatesIssued,
        avgParticipationsPerStudent: totalStudents
          ? (totalParticipations / totalStudents).toFixed(1)
          : 0,
      },
    });
  } catch (err) {
    next(err);
  }
};
exports.getLeaderboard = async (req, res, next) => {
  try {
    const limit = Number(req.query.limit) || 10;

    const leaderboard = await Participation.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$student', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'student',
        },
      },
      { $unwind: '$student' },
      {
        $lookup: {
          from: 'medals',
          localField: '_id',
          foreignField: 'student',
          as: 'medals',
        },
      },
      {
        $project: {
          _id: 0,
          student: { _id: 1, name: 1, grade: 1 },
          count: 1,
          medals: { type: 1 },
        },
      },
    ]);
    res.status(200).json({ success: true, data: leaderboard });
  } catch (err) {
    next(err);
  }
};
exports.getMonthlyStats = async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const monthly = await Participation.aggregate([
      { $match: { status: 'approved' } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id': 1 } },
    ]);
    const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const result = Array.from({ length: 12 }, (_, i) => {
      const found = monthly.find(m => m._id === i + 1);
      return { month: MONTHS_AR[i], مشاركات: found ? found.count : 0 };
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};
exports.getMedalDistribution = async (req, res, next) => {
  try {
    const dist = await Medal.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]);

    res.status(200).json({ success: true, data: dist });
  } catch (err) {
    next(err);
  }
};
exports.getStudentStats = async (req, res, next) => {
  try {
    const studentId =
      req.user.role === 'student' ? req.user._id : req.params.id;
    const [total, inside, outside, medals] = await Promise.all([
      Participation.countDocuments({ student: studentId, status: 'approved' }),
      Participation.countDocuments({
        student: studentId, status: 'approved',
      }).then(async () => {
        const acts = await Participation.find({ student: studentId, status: 'approved' })
          .populate('activity', 'type');
        return acts.filter(p => p.activity?.type === 'inside').length;
      }),
      Participation.countDocuments({ student: studentId, status: 'approved' }).then(async () => {
        const acts = await Participation.find({ student: studentId, status: 'approved' })
          .populate('activity', 'type');
        return acts.filter(p => p.activity?.type === 'outside').length;
      }),
      Medal.find({ student: studentId }).sort({ earnedAt: 1 }),
    ]);
    res.status(200).json({
      success: true,
      data: { totalParticipations: total, insideActivities: inside, outsideActivities: outside, medals },
    });
  } catch (err) {
    next(err);
  }
};