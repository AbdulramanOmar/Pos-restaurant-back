const categoryService = require('../services/category.service');
const ApiResponse = require('../utils/ApiResponse');

const getAll = async (req, res, next) => {
  try {
    const categories = await categoryService.getAll();
    ApiResponse.success(res, categories, 'تم جلب التصنيفات بنجاح');
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const category = await categoryService.getById(req.params.id);
    ApiResponse.success(res, category);
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const category = await categoryService.create(req.body);
    ApiResponse.created(res, category, 'تم إنشاء التصنيف بنجاح');
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const category = await categoryService.update(req.params.id, req.body);
    ApiResponse.success(res, category, 'تم تحديث التصنيف بنجاح');
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await categoryService.delete(req.params.id);
    ApiResponse.success(res, null, 'تم حذف التصنيف بنجاح');
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, getById, create, update, remove };
