const dashboardService = require('../services/dashboard.service');
const ApiResponse = require('../utils/ApiResponse');

const getStats = async (req, res, next) => {
  try {
    const stats = await dashboardService.getStats();
    ApiResponse.success(res, stats, 'تم جلب الإحصائيات بنجاح');
  } catch (error) {
    next(error);
  }
};

const getChartData = async (req, res, next) => {
  try {
    const chartData = await dashboardService.getChartData();
    ApiResponse.success(res, chartData, 'تم جلب بيانات الرسوم البيانية بنجاح');
  } catch (error) {
    next(error);
  }
};

module.exports = { getStats, getChartData };
