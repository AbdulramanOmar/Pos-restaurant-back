const productService = require('../services/product.service');
const ApiResponse = require('../utils/ApiResponse');

const getAll = async (req, res, next) => {
  try {
    const result = await productService.getAll(req.query);
    ApiResponse.paginated(res, result.products, result.pagination, 'تم جلب المنتجات بنجاح');
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const product = await productService.getById(req.params.id);
    ApiResponse.success(res, product);
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const product = await productService.create(req.body);
    ApiResponse.created(res, product, 'تم إنشاء المنتج بنجاح');
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const product = await productService.update(req.params.id, req.body);
    ApiResponse.success(res, product, 'تم تحديث المنتج بنجاح');
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await productService.delete(req.params.id);
    ApiResponse.success(res, null, 'تم حذف المنتج بنجاح');
  } catch (error) {
    next(error);
  }
};

const toggleAvailability = async (req, res, next) => {
  try {
    const product = await productService.toggleAvailability(req.params.id);
    const status = product.is_available ? 'متاح' : 'غير متاح';
    ApiResponse.success(res, product, `تم تغيير حالة المنتج إلى ${status}`);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, getById, create, update, remove, toggleAvailability };
