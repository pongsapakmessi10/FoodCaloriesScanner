const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const uploadMiddleware = require('../middleware/uploadMiddleware');
const { analyzeFood } = require('../controllers/foodController');

// @route   POST /api/food/analyze
// @desc    Upload food image to analyze calories & macros via Gemini AI
// @access  Protected
router.post(
  '/analyze', 
  authMiddleware,               // 1. Verify standard JWT token
  uploadMiddleware.single('image'), // 2. Handle image upload (max 5MB, jpeg/png/webp) 
  analyzeFood                   // 3. Process with AI and return JSON
);

module.exports = router;
