const jwt = require('jsonwebtoken');
const User = require('../models/User');
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  user.password = undefined;
  res.status(statusCode).json({
    success: true,
    token,
    data: { user },
  });
};
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني وكلمة المرور مطلوبان' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });

    if (!user.isActive)
      return res.status(401).json({ success: false, message: 'الحساب موقوف، تواصلي مع الإدارة' });

    sendToken(user, 200, res);
  } catch (err) { next(err); }
};
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, role, grade, studentId, subject, parentEmail } = req.body;

    // Validation
    if (!name || !email || !password || !role)
      return res.status(400).json({ success: false, message: 'جميع الحقول الأساسية مطلوبة' });
    if (password !== confirmPassword)
      return res.status(400).json({ success: false, message: 'كلمتا المرور غير متطابقتين' });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    if (!['teacher', 'student'].includes(role))
      return res.status(400).json({ success: false, message: 'الدور يجب أن يكون معلمة أو طالبة' });
    if (role === 'student' && !grade)
      return res.status(400).json({ success: false, message: 'الصف الدراسي مطلوب للطالبة' });
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing)
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مستخدم بالفعل' });
    const userData = { name: name.trim(), email, password, role };
    if (role === 'student') { 
      userData.grade = grade; 
      if (studentId) userData.studentId = studentId; 
      if (parentEmail) userData.parentEmail = parentEmail;
    }
    if (role === 'teacher' && subject) userData.subject = subject;
    const user = await User.create(userData);
    sendToken(user, 201, res);
  } catch (err) { next(err); }
};
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({ success: true, data: { user } });
  } catch (err) { next(err); }
};
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword)))
      return res.status(401).json({ success: false, message: 'كلمة المرور الحالية غير صحيحة' });
    user.password = newPassword;
    await user.save();
    sendToken(user, 200, res);
  } catch (err) { next(err); }
};