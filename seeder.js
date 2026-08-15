require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User          = require('../models/User');
const Activity      = require('../models/Activity');
const Participation = require('../models/Participation');
const Medal         = require('../models/Medal');

const connectDB = require('../config/db');

const TEACHER = {
  name: 'أ. فاطمة العمري',
  email: 'teacher@school.sa',
  password: '123456',
  role: 'teacher',
  subject: 'النشاط المدرسي',
};

const STUDENTS = [
  { name: 'سارة أحمد',    email: 'sara@school.sa',   grade: 'الصف العاشر',       studentId: 'S001' },
  { name: 'منى خالد',     email: 'mona@school.sa',   grade: 'الصف الحادي عشر',  studentId: 'S002' },
  { name: 'ريم محمد',     email: 'reem@school.sa',   grade: 'الصف التاسع',       studentId: 'S003' },
  { name: 'لينا عبدالله', email: 'lina@school.sa',   grade: 'الصف العاشر',       studentId: 'S004' },
  { name: 'نورة سالم',    email: 'noura@school.sa',  grade: 'الصف الثاني عشر',  studentId: 'S005' },
  { name: 'هنا يوسف',     email: 'hana@school.sa',   grade: 'الصف التاسع',       studentId: 'S006' },
  { name: 'دانا عمر',     email: 'dana@school.sa',   grade: 'الصف العاشر',       studentId: 'S007' },
  { name: 'شهد علي',      email: 'shahad@school.sa', grade: 'الصف الحادي عشر',  studentId: 'S008' },
];

const makeActivities = (teacherId) => {
  const today = new Date();
  const fmt = (d) => d.toISOString().split('T')[0];
  const past  = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return fmt(d); };
  const future = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };

  return [
    { name: 'معرض العلوم السنوي',        date: past(20),   startTime: '09:00', endTime: '12:00', type: 'inside',  location: 'قاعة الاجتماعات', createdBy: teacherId },
    { name: 'رحلة المتحف الوطني',        date: past(14),   startTime: '08:00', endTime: '14:00', type: 'outside', location: 'المتحف الوطني',   createdBy: teacherId },
    { name: 'ورشة البرمجة الإبداعية',    date: past(7),    startTime: '11:00', endTime: '13:00', type: 'inside',  location: 'مختبر الحاسوب',   createdBy: teacherId },
    { name: 'بطولة كرة القدم المدرسية',  date: past(3),    startTime: '10:00', endTime: '15:00', type: 'outside', location: 'ملعب المدينة',    createdBy: teacherId },
    { name: 'ندوة القيادة والتميز',       date: future(5),  startTime: '09:00', endTime: '11:00', type: 'inside',  location: 'قاعة المحاضرات', createdBy: teacherId },
    { name: 'مخيم الطبيعة الصيفي',       date: future(10), startTime: '07:00', endTime: '18:00', type: 'outside', location: 'منتزه الملك فهد', createdBy: teacherId },
  ];
};

const seed = async () => {
  await connectDB();

  console.log('🌱 Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Activity.deleteMany({}),
    Participation.deleteMany({}),
    Medal.deleteMany({}),
  ]);

  console.log('👩‍🏫 Creating teacher...');
  const teacher = await User.create(TEACHER);

  console.log('👩‍🎓 Creating students...');
  const students = await User.insertMany(
    STUDENTS.map(s => ({ ...s, password: '123456', role: 'student' }))
  );

  console.log('🎯 Creating activities...');
  const activities = await Activity.insertMany(makeActivities(teacher._id));

  // Participations — first 4 activities (past/completed)
  console.log('✅ Creating participations...');
  const pastActivities = activities.slice(0, 4);
  const parts = [];

  students.forEach((student, si) => {
    const count = Math.min(si + 1, pastActivities.length);
    for (let i = 0; i < count; i++) {
      parts.push({
        student: student._id,
        activity: pastActivities[i]._id,
        method: i % 3 === 0 ? 'manual' : 'qr',
        status: 'approved',
        approvedBy: teacher._id,
        approvedAt: new Date(),
      });
    }
  });

  await Participation.insertMany(parts);

  console.log('🏅 Awarding medals...');
  for (const student of students) {
    const count = await Participation.countDocuments({ student: student._id, status: 'approved' });
    const thresholds = [{ c: 3, t: 'bronze' }, { c: 5, t: 'silver' }, { c: 10, t: 'gold' }];
    for (const { c, t } of thresholds) {
      if (count >= c) {
        await Medal.findOneAndUpdate(
          { student: student._id, type: t },
          { $setOnInsert: { student: student._id, type: t, triggerCount: c } },
          { upsert: true }
        ).catch(() => {});
      }
    }
  }

  console.log('\n✅ Seed complete!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔑 Demo accounts (password: 123456)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`👩‍🏫 Teacher:  teacher@school.sa`);
  STUDENTS.forEach(s => console.log(`👩‍🎓 Student:  ${s.email}`));
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
