const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const diaryController = require('../controllers/diaryController');

// All diary routes require authentication
router.use(authMiddleware);

// @route   GET /api/diary/today
// @desc    Get today's diary log and the user's target goals
// @access  Protected
router.get('/today', diaryController.getTodayLog);

// @route   POST /api/diary
// @desc    Log a new meal to today's diary
// @access  Protected
router.post('/', diaryController.logMeal);

module.exports = router;
