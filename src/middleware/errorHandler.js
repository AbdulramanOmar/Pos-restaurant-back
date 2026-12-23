const ApiError = require('../utils/ApiError');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.stack = err.stack;

  // خطأ في قاعدة البيانات - قيمة مكررة
  if (err.code === '23505') {
    const message = 'هذه القيمة موجودة مسبقاً';
    error = new ApiError(400, message);
  }

  // خطأ في قاعدة البيانات - مفتاح أجنبي
  if (err.code === '23503') {
    const message = 'لا يمكن حذف هذا العنصر لأنه مرتبط ببيانات أخرى';
    error = new ApiError(400, message);
  }

  // خطأ في قاعدة البيانات - قيد التحقق
  if (err.code === '23514') {
    const message = 'البيانات المدخلة غير صالحة';
    error = new ApiError(400, message);
  }

  // خطأ في قاعدة البيانات - معرّف أو نوع بيانات غير صالح (مثل إرسال نص كمعرف رقمي)
  if (err.code === '22P02') {
    const message = 'المعرف أو نوع البيانات المدخلة غير صالح';
    error = new ApiError(400, message);
  }

  // طباعة الخطأ في السجل
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ خطأ:', err);
  } else if (!error.statusCode || error.statusCode === 500) {
    console.error('❌ خطأ غير متوقع في الخادم:', err);
  }

  const statusCode = error.statusCode || 500;
  
  // في بيئة الإنتاج: إخفاء رسائل أخطاء 500 غير التشغيلية لمنع تسريب الـ SQL أو مسارات الملفات
  let clientMessage = error.message;
  if (statusCode === 500 && process.env.NODE_ENV === 'production' && !(err instanceof ApiError)) {
    clientMessage = 'حدث خطأ داخلي في الخادم';
  }

  res.status(statusCode).json({
    success: false,
    message: clientMessage,
  });
};

module.exports = errorHandler;
