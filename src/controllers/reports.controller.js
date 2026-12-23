const reportsService = require('../services/reports.service');
const ApiResponse = require('../utils/ApiResponse');

const getReports = async (req, res, next) => {
  try {
    const { period = 'today' } = req.query;
    
    if (!['today', 'week', 'month'].includes(period)) {
      return ApiResponse.error(res, 'الفترة غير صالحة. استخدم: today, week, month', 400);
    }

    const reports = await reportsService.getReports(period);
    ApiResponse.success(res, reports, 'تم جلب التقارير بنجاح');
  } catch (error) {
    next(error);
  }
};

module.exports = { getReports };
