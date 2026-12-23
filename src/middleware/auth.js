const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const ApiError = require("../utils/ApiError");

const auth = async (req, res, next) => {
  try {
    let token;

    // استخراج التوكن من الهيدر
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      throw new ApiError(401, "غير مصرح لك بالوصول. يرجى تسجيل الدخول");
    }

    // التحقق من التوكن
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // التحقق من وجود المستخدم
    const { rows } = await pool.query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [decoded.id],
    );

    if (rows.length === 0) {
      throw new ApiError(401, "المستخدم غير موجود");
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return next(new ApiError(401, "رمز المصادقة غير صالح"));
    }
    if (error.name === "TokenExpiredError") {
      return next(
        new ApiError(
          401,
          "انتهت صلاحية رمز المصادقة. يرجى تسجيل الدخول مرة أخرى",
        ),
      );
    }
    next(error);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "ليس لديك صلاحية للقيام بهذا الإجراء"));
    }
    next();
  };
};

module.exports = { auth, authorize };
