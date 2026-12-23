const orderService = require('../services/order.service');
const ApiResponse = require('../utils/ApiResponse');

const getAll = async (req, res, next) => {
  try {
    const result = await orderService.getAll(req.query);
    ApiResponse.paginated(res, result.orders, result.pagination, 'تم جلب الطلبات بنجاح');
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const order = await orderService.getById(req.params.id);
    ApiResponse.success(res, order);
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { items, payment_method, payment_reference, discount, tax } = req.body;
    const order = await orderService.create({
      items,
      payment_method,
      payment_reference,
      discount,
      tax,
      created_by: req.user.id,
    });
    ApiResponse.created(res, order, `تم إنشاء الطلب #${order.order_number} بنجاح`);
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await orderService.updateStatus(req.params.id, status);

    const statusLabels = {
      pending: 'قيد الانتظار',
      preparing: 'قيد التحضير',
      ready: 'جاهز',
      completed: 'مكتمل',
      cancelled: 'ملغي',
    };

    ApiResponse.success(
      res,
      order,
      `تم تحديث حالة الطلب #${order.order_number} إلى "${statusLabels[status]}"`
    );
  } catch (error) {
    next(error);
  }
};

const deleteOrder = async (req, res, next) => {
  try {
    const result = await orderService.deleteOrder(req.params.id);
    ApiResponse.success(res, result, `تم حذف الطلب #${result.order_number} بنجاح`);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, getById, create, updateStatus, deleteOrder };
