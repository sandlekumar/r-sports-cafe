const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const newsletterController = require('../controllers/newsletterController');
const availabilityController = require('../controllers/availabilityController');
const tableBookingController = require('../controllers/tableBookingController');
const eventController = require('../controllers/eventController');
const menuController = require('../controllers/menuController');
const reelController = require('../controllers/reelController');

// Table booking (new system)
router.get('/availability', availabilityController.getAvailability);
router.get('/areas', tableBookingController.getAreas);
router.post('/table-bookings/cancel', tableBookingController.cancelBooking);
router.post('/table-bookings', tableBookingController.createTableBooking);

// Public events (admin-managed event cards)
router.get('/events', eventController.getPublicEvents);

// Public menu items (with video motion loops)
router.get('/menu', menuController.getPublicMenuItems);

// Public reels (Instagram-style video clips)
router.get('/reels', reelController.getPublicReels);

// Legacy routes (general enquiry form + newsletter)
router.post('/bookings', bookingController.createBooking);
router.post('/newsletter', newsletterController.subscribeNewsletter);

// Theme settings (Christmas / Seasonal theme state)
router.get('/theme', async (req, res) => {
  try {
    const Settings = require('../models/Settings');
    const settings = await Settings.getSettings();
    res.json({
      success: true,
      data: {
        christmasThemeEnabled: settings.christmasThemeEnabled ?? true,
        christmasTargetDate: settings.christmasTargetDate || '2026-12-25T00:00:00',
      },
    });
  } catch (err) {
    res.json({ success: true, data: { christmasThemeEnabled: true, christmasTargetDate: '2026-12-25T00:00:00' } });
  }
});

// Email diagnostics endpoint (for verifying Gmail SMTP)
router.get('/test-email', async (req, res) => {
  const { testEmailConnection } = require('../utils/emailService');
  const targetEmail = req.query.to || process.env.ADMIN_EMAIL || process.env.SMTP_USER;
  const result = await testEmailConnection(targetEmail);
  if (result.success) {
    return res.json({ success: true, message: result.message, details: result.details });
  } else {
    return res.status(500).json({ success: false, error: result.error, code: result.code, config: result.config });
  }
});

module.exports = router;

