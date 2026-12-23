const express = require('express');
const router = express.Router();
const { getAll, getById, create, update, remove, toggleAvailability } = require('../controllers/product.controller');
const { auth } = require('../middleware/auth');
const { validate, validateQuery } = require('../middleware/validate');
const { createProductSchema, updateProductSchema, productQuerySchema } = require('../validators/product.validator');

router.use(auth);

router.get('/', validateQuery(productQuerySchema), getAll);
router.get('/:id', getById);
router.post('/', validate(createProductSchema), create);
router.put('/:id', validate(updateProductSchema), update);
router.delete('/:id', remove);
router.patch('/:id/toggle', toggleAvailability);

module.exports = router;
