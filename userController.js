const User = require('../models/User');
const Participation = require('../models/Participation');
const Medal = require('../models/Medal');
exports.getAllStudents = async (req, res, next) => {
  try {
    const { search, grade, page = 1, limit = 30 } = req.query;
    const filter = { role: 'student', isActive: true };
    if (search) filter.name = { $regex: search, $options: 'i' };
    if (grade)  filter.grade = grade;
    const students = await User.find(filter)
      .select('-password')
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const enriched = await Promise.all(
      students.map(async (s) => {
        const [count, medals] = await Promise.all([
          Participation.countDocuments({ student: s._id, status: 'approved' }),
          Medal.find({ student: s._id }),
        ]);
        return { ...s.toObject(), participationCount: count, medals };
      })
    );
    const total = await User.countDocuments(filter);
    res.status(200).json({ success: true, count: enriched.length, total, data: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getStudent = async (req, res, next) => {
  try {
    const id = req.user.role === 'student' ? req.user._id : req.params.id;
    const student = await User.findById(id).select('-password');
    if (!student) return res.status(404).json({ success: false, message: 'الطالبة غير موجودة' });
    const [count, medals, recentParticipations] = await Promise.all([
      Participation.countDocuments({ student: id, status: 'approved' }),
      Medal.find({ student: id }).sort({ earnedAt: 1 }),
      Participation.find({ student: id, status: 'approved' })
        .populate('activity', 'name date type')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);
    res.status(200).json({
      success: true,
      data: { ...student.toObject(), participationCount: count, medals, recentParticipations },
    });
  } catch (err) {
    next(err);
  }
};
exports.createStudent = async (req, res, next) => {
  try {
    const { name, email, password, grade, studentId, parentEmail } = req.body;
    const student = await User.create({
      name, email, password,
      role: 'student',
      grade, studentId, parentEmail,
    });
    student.password = undefined;
    res.status(201).json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
};
exports.updateUser = async (req, res, next) => {
  try {
    delete req.body.password;
    delete req.body.role;
    const id = req.user.role === 'student' ? req.user._id : req.params.id;
    const user = await User.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};
exports.deleteStudent = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { isActive: false });
    res.status(200).json({ success: true, message: 'تم حذف حساب الطالبة' });
  } catch (err) {
    next(err);
  }
};