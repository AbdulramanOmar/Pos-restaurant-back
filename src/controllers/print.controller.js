const printService = require('../services/print.service');
const orderService = require('../services/order.service');
const ApiResponse = require('../utils/ApiResponse');

/**
 * POST /api/print/order/:id — Print a specific order
 */
const printOrder = async (req, res, next) => {
  try {
    const order = await orderService.getById(req.params.id);
    const overrideSettings = req.body || {};
    const result = await printService.printOrder(order, overrideSettings);

    if (result.success) {
      ApiResponse.success(res, result.results, result.message);
    } else {
      return res.status(500).json({
        success: false,
        message: result.message,
        data: result.results,
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/print/test — Test print
 */
const testPrint = async (req, res, next) => {
  try {
    const { printerName } = req.body;
    const result = await printService.testPrint(printerName);

    if (result.success) {
      ApiResponse.success(res, null, result.message);
    } else {
      return res.status(500).json({
        success: false,
        message: result.message,
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/print/printers — Get available printers
 */
const getPrinters = async (req, res, next) => {
  try {
    const printers = await printService.getAvailablePrinters();
    ApiResponse.success(res, printers, 'تم جلب قائمة الطابعات');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/print/settings — Get print settings
 */
const getSettings = async (req, res, next) => {
  try {
    const settings = printService.getSettings();
    ApiResponse.success(res, settings, 'تم جلب إعدادات الطباعة');
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/print/settings — Update print settings
 */
const updateSettings = async (req, res, next) => {
  try {
    const settings = printService.saveSettings(req.body);
    ApiResponse.success(res, settings, 'تم حفظ إعدادات الطباعة بنجاح');
  } catch (error) {
    next(error);
  }
};

module.exports = { printOrder, testPrint, getPrinters, getSettings, updateSettings };
