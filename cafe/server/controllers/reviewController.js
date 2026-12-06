const path = require('path');
const fs = require('fs');
const multer = require('multer');
const sharp = require('sharp');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const { saveImage } = require('../services/cloudinaryService');

// ─── Multer Config ────────────────────────────────────────────────────────────
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (/^image\/(jpeg|png|webp|gif|jpg)$/i.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, or WebP images are allowed'), false);
  }
};

exports.upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * GET /api/reviews
 * Public: Returns approved reviews (or legacy reviews without status field)
 */
exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      status: { $ne: 'REJECTED', $in: ['APPROVED', 'approved', null, undefined] }
    }).sort({ order: 1, createdAt: -1 });

    res.json({ success: true, data: reviews });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ success: false, error: { message: 'Server error fetching reviews' } });
  }
};

/**
 * POST /api/reviews/submit
 * Public: Customer submits a review from website (sets status: PENDING)
 */
exports.submitCustomerReview = async (req, res) => {
  try {
    const { name, text, rating, tag } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ success: false, error: { message: 'Please enter your name.' } });
    }
    if (!text || text.trim().length < 5) {
      return res.status(400).json({ success: false, error: { message: 'Please write at least a few words about your experience.' } });
    }

    let imageUrl = '';
    if (req.file) {
      const filename = `customer-review-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
      const optimizedBuffer = await sharp(req.file.buffer)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      imageUrl = await saveImage({
        buffer: optimizedBuffer,
        folder: 'reviews',
        filename,
        fallbackSubdir: 'reviews',
      });
    }

    const numericRating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));

    const newReview = new Review({
      name: name.trim(),
      text: text.trim(),
      rating: numericRating,
      tag: tag || 'Cafe Dining',
      imageUrl,
      status: 'PENDING',
      isVerified: true,
    });

    const saved = await newReview.save();

    // Create Notification record for Admin Dashboard
    try {
      await Notification.create({
        type: 'REVIEW_SUBMITTED',
        refModel: 'Review',
        ref: saved._id,
        message: `⭐ New ${numericRating}-Star Review from ${saved.name} ("${saved.tag}") - Awaiting Approval`,
      });
    } catch (notifErr) {
      console.warn('Review notification warning:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      data: saved,
      message: 'Thank you! Your review has been submitted and will appear on the website once approved by our team.',
    });
  } catch (error) {
    console.error('Error submitting customer review:', error);
    res.status(500).json({ success: false, error: { message: error.message || 'Error submitting review' } });
  }
};

/**
 * GET /api/reviews/admin/all
 * Admin: Returns all reviews (including pending and rejected)
 */
exports.getAllReviewsAdmin = async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
};

/**
 * PATCH /api/reviews/:id/status
 * Admin: Approve or Reject a review
 */
exports.updateReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'APPROVED' or 'REJECTED'

    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
      return res.status(400).json({ success: false, error: { message: 'Invalid status' } });
    }

    const review = await Review.findByIdAndUpdate(id, { status }, { new: true });
    if (!review) {
      return res.status(404).json({ success: false, error: { message: 'Review not found' } });
    }

    res.json({ success: true, data: review, message: `Review marked as ${status}` });
  } catch (error) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
};

/**
 * POST /api/reviews
 * Admin: Manually create/publish a review
 */
exports.createReview = async (req, res) => {
  try {
    const { name, order, text, rating, tag } = req.body;
    
    if (!name) {
      return res.status(400).json({ success: false, error: { message: 'Name is required' } });
    }

    let imageUrl = '';
    if (req.file) {
      const filename = `review-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
      const optimizedBuffer = await sharp(req.file.buffer)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();

      imageUrl = await saveImage({
        buffer: optimizedBuffer,
        folder: 'reviews',
        filename,
        fallbackSubdir: 'reviews',
      });
    }

    const newReview = new Review({
      name,
      imageUrl,
      text: text || '',
      rating: rating ? parseInt(rating, 10) : 5,
      tag: tag || 'Dining Experience',
      order: order || 0,
      status: 'APPROVED',
    });

    const savedReview = await newReview.save();
    res.status(201).json({ success: true, data: savedReview });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ success: false, error: { message: 'Server error creating review' } });
  }
};

/**
 * DELETE /api/reviews/:id
 * Admin: Delete a review
 */
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, error: { message: 'Review not found' } });
    }

    if (review.imageUrl && review.imageUrl.startsWith('/uploads/')) {
      const filename = path.basename(review.imageUrl);
      const filepath = path.join(__dirname, '../uploads/reviews', filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    }

    await review.deleteOne();
    res.json({ success: true, message: 'Review removed' });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ success: false, error: { message: 'Server error deleting review' } });
  }
};
