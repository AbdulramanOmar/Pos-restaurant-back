const express = require('express');
const router = express.Router();
const { getStats, getChartData } = require('../controllers/dashboard.controller');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/stats', getStats);
router.get('/charts', getChartData);

module.exports = router;
