const express = require('express');
const router = express.Router();
const { getAll, getById, create, update, remove } = require('../controllers/category.controller');
const { auth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createCategorySchema, updateCategorySchema } = require('../validators/category.validator');

router.use(auth);

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', validate(createCategorySchema), create);
router.put('/:id', validate(updateCategorySchema), update);
router.delete('/:id', remove);

module.exports = router;
