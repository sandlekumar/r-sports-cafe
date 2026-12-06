const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { authMiddleware } = require('../middleware/auth');

// ─── Public Endpoints ─────────────────────────────────────────────────────────

// 1. GET all approved reviews for display on website
router.get('/', reviewController.getReviews);

// 2. POST customer review submission from website
router.post('/submit', reviewController.upload.single('image'), reviewController.submitCustomerReview);

// ─── Admin Endpoints ──────────────────────────────────────────────────────────

// 3. GET all reviews (pending, approved, rejected)
router.get('/admin/all', authMiddleware, reviewController.getAllReviewsAdmin);

// 4. PATCH approve/reject status
router.patch('/:id/status', authMiddleware, reviewController.updateReviewStatus);

// 5. POST manual review by admin
router.post('/', authMiddleware, reviewController.upload.single('image'), reviewController.createReview);

// 6. DELETE a review
router.delete('/:id', authMiddleware, reviewController.deleteReview);

module.exports = router;
