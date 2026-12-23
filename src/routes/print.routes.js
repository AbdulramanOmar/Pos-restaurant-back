const express = require('express');
const router = express.Router();
const {
  printOrder,
  testPrint,
  getPrinters,
  getSettings,
  updateSettings,
} = require('../controllers/print.controller');
const { auth } = require('../middleware/auth');

router.use(auth);

// Print a specific order (customer receipt + kitchen ticket)
router.post('/order/:id', printOrder);

// Test print
router.post('/test', testPrint);

// Get available system printers
router.get('/printers', getPrinters);

// Get / Update print settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

module.exports = router;
