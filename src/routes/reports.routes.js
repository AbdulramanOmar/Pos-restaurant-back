const express = require('express');
const router = express.Router();
const { getReports } = require('../controllers/reports.controller');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/', getReports);

module.exports = router;
