const Participation = require('../models/Participation');
const Activity = require('../models/Activity');
const { checkAndAwardMedals } = require('../utils/medals');
const haversineDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
exports.scanQR = async (req, res, next) => {
  try {
    const { activityId, qrToken, gpsLat, gpsLng } = req.body;
    const studentId = req.user._id;
    const activity = await Activity.findById(activityId);
    if (!activity || !activity.isActive) {
      return res.status(404).json({ success: false, message: 'النشاط غير موجود' });
    }
    if (activity.qrToken !== qrToken) {
      return res.status(400).json({ success: false, message: 'رمز QR غير صالح' });
    }
    const now = new Date();
    const actStart = new Date(`${activity.date}T${activity.startTime}`);
    const actEnd   = new Date(`${activity.date}T${activity.endTime}`);
    if (now < actStart) {
      return res.status(400).json({
        success: false,
        message: `النشاط لم يبدأ بعد، يبدأ الساعة ${activity.startTime}`,
      });
    }
    if (now > actEnd) {
      return res.status(400).json({
        success: false,
        message: 'انتهى وقت التسجيل في هذا النشاط',
      });
    }
    const existing = await Participation.findOne({ student: studentId, activity: activityId });
    if (existing) {
      if (existing.status === 'pending') {
        return res.status(400).json({ success: false, message: 'مشاركتك في هذا النشاط في انتظار موافقة ولي الأمر' });
      } else if (existing.status === 'rejected') {
        return res.status(400).json({ success: false, message: 'تم إعلامنا بعدم موافقة ولي الأمر على هذا النشاط' });
      } else {
        return res.status(400).json({ success: false, message: 'لقد سجّلتِ مشاركتك في هذا النشاط مسبقاً' });
      }
    }
    if (activity.gpsLat && activity.gpsLng && gpsLat && gpsLng) {
      const dist = haversineDistance(gpsLat, gpsLng, activity.gpsLat, activity.gpsLng);
      if (dist > activity.gpsRadius) {
        return res.status(400).json({
          success: false,
          message: `أنتِ خارج نطاق النشاط (${Math.round(dist)} متر من الموقع)`,
        });
      }
    }
    const participation = await Participation.create({
      student: studentId,
      activity: activityId,
      method: 'qr',
      status: activity.type === 'outside' && activity.parentConsentRequired ? 'pending' : 'approved',
      gpsLat,
      gpsLng,
      parentConsent: false,
    });
    let newMedals = [];
    if (participation.status === 'approved') {
      const totalCount = await Participation.countDocuments({
        student: studentId,
        status: 'approved',
      });
      newMedals = await checkAndAwardMedals(studentId, totalCount);
    }
    const message = participation.status === 'pending'
      ? 'تم تسجيل مشاركتك ✅ — في انتظار موافقة ولي الأمر للخروج من المدرسة'
      : 'تم تسجيل مشاركتك بنجاح 🎉';

    res.status(201).json({
      success: true,
      message,
      data: { participation, newMedals, requiresParentConsent: participation.status === 'pending' },
    });
  } catch (err) {
    next(err);
  }
};
exports.addManual = async (req, res, next) => {
  try {
    const { studentId, activityId, notes } = req.body;
    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'النشاط غير موجود' });
    const existing = await Participation.findOne({ student: studentId, activity: activityId });
    if (existing) {
      if (existing.status === 'pending') {
        return res.status(400).json({ success: false, message: 'في انتظار موافقة ولي الأمر على هذا النشاط' });
      } else if (existing.status === 'rejected') {
        return res.status(400).json({ success: false, message: 'تم رفض المشاركة في هذا النشاط من قبل ولي الأمر' });
      } else {
        return res.status(400).json({ success: false, message: 'الطالبة مسجلة بالفعل في هذا النشاط' });
      }
    }
    const User = require('../models/User');
    const student = await User.findById(studentId);
    if (!student) return res.status(404).json({ success: false, message: 'الطالبة غير موجودة' });
    if (activity.type === 'outside' && activity.parentConsentRequired) {
      if (!student.parentEmail) {
        return res.status(400).json({ success: false, message: 'لا يوجد بريد إلكتروني لولي أمر الطالبة لإرسال طلب الموافقة' });
      }
      const participation = await Participation.create({
        student: studentId,
        activity: activityId,
        method: 'manual',
        status: 'pending',
        parentConsent: false,
        notes,
      });
      const sendEmail = require('../utils/sendEmail');
      const backendUrl = process.env.API_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5000');
      const approveUrl = `${backendUrl}/api/participations/consent-link?id=${participation._id}&decision=approve`;
      const rejectUrl = `${backendUrl}/api/participations/consent-link?id=${participation._id}&decision=reject`;
      const htmlContent = `
        <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6; color: #333;">
          <h2 style="color: #2c3e50;">طلب موافقة على نشاط خارجي</h2>
          <p>السيد/السيدة ولي أمر الطالبة: <strong>${student.name}</strong></p>
          <p>تود المدرسة إشراك ابنتكم في نشاط خارجي بعنوان: <strong>${activity.name}</strong></p>
          <ul>
            <li>تاريخ النشاط: ${activity.date}</li>
            <li>الوقت: ${activity.startTime} - ${activity.endTime}</li>
            ${activity.location ? `<li>المكان: ${activity.location}</li>` : ''}
          </ul>
          <p>نرجو منكم اختيار قراركم بالموافقة أو الرفض على مشاركة ابنتكم بالضغط على أحد الروابط التالية:</p>
          <div style="margin-top: 20px;">
            <a href="${approveUrl}" style="background-color: #27ae60; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-left: 10px; font-weight: bold;">أوافق على المشاركة</a>
            <a href="${rejectUrl}" style="background-color: #e74c3c; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">لا أوافق</a>
          </div>
          <p style="margin-top: 30px; font-size: 12px; color: #7f8c8d;">شكراً لتعاونكم,<br>إدارة المدرسة</p>
        </div>
      `;
      try {
        await sendEmail({
          to: student.parentEmail,
          subject: `موافقة ولي الأمر لنشاط خارجي - ${activity.name}`,
          html: htmlContent
        });
      } catch (emailError) {
        await Participation.findByIdAndDelete(participation._id);
        return res.status(500).json({ success: false, message: 'تعذر إرسال الإيميل لولي الأمر، يرجى التحقق من إعدادات البريد. تم إلغاء تسجيل المشاركة.' });
      }
      const populated = await participation.populate('student', 'name grade parentEmail');
      return res.status(201).json({ 
        success: true, 
        message: 'تم إرسال رسالة إلى ولي الأمر لطلب الموافقة على النشاط الخارجي',
        data: populated 
      });
    }
    const participation = await Participation.create({
      student: studentId,
      activity: activityId,
      method: 'manual',
      status: 'approved',
      approvedBy: req.user._id,
      approvedAt: new Date(),
      notes,
    });
    const totalCount = await Participation.countDocuments({ student: studentId, status: 'approved' });
    await checkAndAwardMedals(studentId, totalCount);
    const populated = await participation.populate('student', 'name grade');
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};
exports.recordParentConsent = async (req, res, next) => {
  try {
    const { consent } = req.body; // true = موافق، false = رفض
    const participation = await Participation.findById(req.params.id)
      .populate('activity')
      .populate('student', 'name grade');
    if (!participation) {
      return res.status(404).json({ success: false, message: 'المشاركة غير موجودة' });
    }
    if (participation.activity.type !== 'outside') {
      return res.status(400).json({ success: false, message: 'هذا النشاط داخل المدرسة ولا يحتاج موافقة ولي أمر' });
    }
    participation.parentConsent = consent;
    participation.parentConsentAt = new Date();
    if (consent) {
      participation.status = 'approved';
      participation.approvedBy = req.user._id;
      participation.approvedAt = new Date();
      await participation.save();
      const totalCount = await Participation.countDocuments({
        student: participation.student._id,
        status: 'approved',
      });
      await checkAndAwardMedals(participation.student._id, totalCount);
    } else {
      participation.status = 'rejected';
      await participation.save();
    }
    res.status(200).json({
      success: true,
      message: consent
        ? 'تم تسجيل موافقة ولي الأمر ✅ — يُسمح للطالب بالخروج'
        : 'تم تسجيل رفض ولي الأمر — لن يُسمح للطالب بالخروج',
      data: participation,
    });
  } catch (err) {
    next(err);
  }
};
exports.getPendingConsent = async (req, res, next) => {
  try {
    const participations = await Participation.find({
      status: 'pending',
      parentConsent: false,
    })
      .populate('student', 'name grade studentId avatar')
      .populate({
        path: 'activity',
        match: { type: 'outside' },
        select: 'name date startTime endTime location type parentConsentRequired',
      })
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    const filtered = participations.filter(p => p.activity !== null);
    res.status(200).json({ success: true, count: filtered.length, data: filtered });
  } catch (err) {
    next(err);
  }
};
exports.approve = async (req, res, next) => {
  try {
    const participation = await Participation.findByIdAndUpdate(
      req.params.id,
      { status: 'approved', approvedBy: req.user._id, approvedAt: new Date() },
      { new: true }
    ).populate('student', 'name grade');
    if (!participation) return res.status(404).json({ success: false, message: 'المشاركة غير موجودة' });
    const totalCount = await Participation.countDocuments({
      student: participation.student._id,
      status: 'approved',
    });
    await checkAndAwardMedals(participation.student._id, totalCount);
    res.status(200).json({ success: true, data: participation });
  } catch (err) {
    next(err);
  }
};
exports.reject = async (req, res, next) => {
  try {
    const participation = await Participation.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected' },
      { new: true }
    );
    if (!participation) return res.status(404).json({ success: false, message: 'المشاركة غير موجودة' });
    res.status(200).json({ success: true, data: participation });
  } catch (err) {
    next(err);
  }
};
exports.getParticipations = async (req, res, next) => {
  try {
    const { activityId, status, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (req.user.role === 'student') filter.student = req.user._id;
    if (activityId) filter.activity = activityId;
    if (status) filter.status = status;
    const participations = await Participation.find(filter)
      .populate('student', 'name grade studentId avatar')
      .populate('activity', 'name date type startTime endTime')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Participation.countDocuments(filter);
    res.status(200).json({ success: true, count: participations.length, total, data: participations });
  } catch (err) {
    next(err);
  }
};
exports.handleConsentLink = async (req, res, next) => {
  try {
    const { id, decision } = req.query; // decision = 'approve' or 'reject'
    if (!id || !decision) {
      return res.status(400).send('<div dir="rtl" style="text-align:center; padding: 50px; font-family: sans-serif;"><h2>رابط غير صحيح</h2></div>');
    }
    const participation = await Participation.findById(id).populate('student', 'name');
    if (!participation) {
      return res.status(404).send('<div dir="rtl" style="text-align:center; padding: 50px; font-family: sans-serif;"><h2>المشاركة غير موجودة</h2></div>');
    }
    if (participation.status !== 'pending') {
      return res.status(400).send('<div dir="rtl" style="text-align:center; padding: 50px; font-family: sans-serif;"><h2>تم تسجيل الرد مسبقاً لهذه المشاركة</h2></div>');
    }
    if (decision === 'approve') {
      participation.parentConsent = true;
      participation.parentConsentAt = new Date();
      participation.status = 'approved';
      participation.approvedAt = new Date();
      await participation.save();
      const totalCount = await Participation.countDocuments({
        student: participation.student._id,
        status: 'approved',
      });
      await checkAndAwardMedals(participation.student._id, totalCount);
      return res.send(`
        <div dir="rtl" style="text-align:center; padding: 50px; font-family: sans-serif; color: #27ae60;">
          <h2>شكراً لك!</h2>
          <p>تم تسجيل موافقتك على مشاركة الطالبة ${participation.student?.name} بنجاح.</p>
        </div>
      `);
    } else if (decision === 'reject') {
      participation.parentConsent = false;
      participation.parentConsentAt = new Date();
      participation.status = 'rejected';
      await participation.save();
      return res.send(`
        <div dir="rtl" style="text-align:center; padding: 50px; font-family: sans-serif; color: #e74c3c;">
          <h2>شكراً لك!</h2>
          <p>تم تسجيل رفضك لمشاركة الطالبة ${participation.student?.name} بنجاح.</p>
        </div>
      `);
    } else {
      return res.status(400).send('<div dir="rtl" style="text-align:center; padding: 50px; font-family: sans-serif;"><h2>قرار غير صالح</h2></div>');
    }
  } catch (err) {
    next(err);
  }
};