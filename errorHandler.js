// Central error handler
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'خطأ في الخادم';
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const fieldMap = { email: 'البريد الإلكتروني', studentId: 'رقم الطالبة' };
    message = `${fieldMap[field] || field} مستخدم بالفعل`;
    statusCode = 400;
  }
  if (err.name === 'ValidationError') {
    message = Object.values(err.errors).map(e => e.message).join(', ');
    statusCode = 400;
  }
  if (err.name === 'JsonWebTokenError') {
    message = 'رمز المصادقة غير صالح';
    statusCode = 401;
  }
  if (err.name === 'TokenExpiredError') {
    message = 'انتهت صلاحية رمز المصادقة';
    statusCode = 401;
  }
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err);
  }
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
module.exports = errorHandler;