const express = require('express');
const router = express.Router();
const { getAll, getById, create, updateStatus, deleteOrder } = require('../controllers/order.controller');
const { auth } = require('../middleware/auth');
const { validate, validateQuery } = require('../middleware/validate');
const { createOrderSchema, updateOrderStatusSchema, orderQuerySchema } = require('../validators/order.validator');

router.use(auth);

router.get('/', validateQuery(orderQuerySchema), getAll);
router.get('/:id', getById);
router.post('/', validate(createOrderSchema), create);
router.patch('/:id/status', validate(updateOrderStatusSchema), updateStatus);
router.delete('/:id', deleteOrder);

module.exports = router;
