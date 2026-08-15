const Participation = require('../models/Participation');
const { generateCertificateHTML } = require('../utils/certificate');
exports.downloadCertificate = async (req, res, next) => {
  try {
    const participation = await Participation.findById(req.params.participationId)
      .populate('student',  'name grade')
      .populate('activity', 'name date type location startTime endTime')
      .populate('approvedBy', 'name');
    if (!participation)
      return res.status(404).json({ success: false, message: 'المشاركة غير موجودة' });
    if (
      req.user.role === 'student' &&
      participation.student._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'ليس لديكِ صلاحية لهذه الشهادة' });
    }
    if (participation.status !== 'approved')
      return res.status(400).json({ success: false, message: 'المشاركة غير معتمدة بعد' });
    const teacherName = participation.approvedBy?.name || 'المعلمة المسؤولة';
    const html = generateCertificateHTML(
      participation.student,
      participation.activity,
      teacherName
    );
    await Participation.findByIdAndUpdate(req.params.participationId, {
      certificateIssued: true,
      certificateIssuedAt: new Date(),
    });
    res.set({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
    res.send(html);
  } catch (err) {
    next(err);
  }
};
exports.getStudentCertificates = async (req, res, next) => {
  try {
    const studentId =
      req.user.role === 'student' ? req.user._id : req.params.studentId;

    const participations = await Participation.find({
      student: studentId,
      status: 'approved',
    })
      .populate('activity', 'name date type location')
      .sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: participations.length,
      data: participations,
    });
  } catch (err) {
    next(err);
  }
};