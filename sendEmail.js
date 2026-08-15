const nodemailer = require('nodemailer');
const sendEmail = async (options) => {
  require('dotenv').config(); // Ensure env vars are loaded

  if (!process.env.EMAIL_USERNAME || !process.env.EMAIL_PASSWORD) {
    console.error('⚠️ تحذير: إعدادات الإيميل (EMAIL_USERNAME أو EMAIL_PASSWORD) مفقودة في ملف .env');
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, 
    auth: {
      user: process.env.EMAIL_USERNAME, 
      pass: process.env.EMAIL_PASSWORD, 
    },
  });

  const mailOptions = {
    from: `Wisam System <${process.env.EMAIL_USERNAME}>`,
    to: options.to,
    subject: options.subject,
    html: options.html,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully to ${options.to}`);
  } catch (error) {
    console.error('❌ Error sending email:');
    console.error(error);
    if (error.code === 'EAUTH') {
      console.error('⚠️ تحذير: فشل تسجيل الدخول للإيميل. تأكد من أنك تستخدم "كلمة مرور تطبيقات" (App Password) وليس كلمة المرور العادية إذا كنت تستخدم Gmail.');
    }
    throw new Error('فشل إرسال الإيميل: ' + error.message);
  }
};
module.exports = sendEmail;