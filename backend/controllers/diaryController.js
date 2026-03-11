const DailyLog = require('../models/DailyLog');
const User = require('../models/User');

// Helper function to get today's date in YYYY-MM-DD format based on local time
const getTodayDateString = () => {
    const today = new Date();
    // Offset by timezone difference to ensure the string matches the user's actual local day
    const offset = today.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(today - offset)).toISOString().split('T')[0];
    return localISOTime;
};

// @route   GET /api/diary/today
// @desc    Get today's diary log and the user's target goals
// @access  Protected
const getTodayLog = async (req, res) => {
  try {
    const userId = req.user.userId; // Fixed: Extracting correctly from JWT payload
    const todayStr = getTodayDateString();

    // 1. Fetch User Data (Target Calories & Macros)
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 2. Fetch Today's Log
    let dailyLog = await DailyLog.findOne({ userId, date: todayStr });
    
    // If no log exists for today, return an empty template with 0 totals
    if (!dailyLog) {
      dailyLog = {
        userId,
        date: todayStr,
        meals: [],
        totals: {
            calories: 0,
            macros: { protein: 0, carbs: 0, fats: 0 }
        }
      };
    } else {
        // Calculate totals dynamically from existing meals
        const totals = dailyLog.meals.reduce((acc, meal) => {
            acc.calories += meal.calories;
            acc.macros.protein += meal.macros.protein;
            acc.macros.carbs += meal.macros.carbs;
            acc.macros.fats += meal.macros.fats;
            return acc;
        }, { calories: 0, macros: { protein: 0, carbs: 0, fats: 0 } });
        
        // Append totals calculation on the fly before sending
        dailyLog = dailyLog.toObject();
        dailyLog.totals = totals;
    }

    // 3. Return Combined Payload
    res.status(200).json({
        log: dailyLog,
        target: {
            calories: user.targetCalories,
            macros: user.targetMacros
        }
    });

  } catch (error) {
    console.error('getTodayLog Error:', error);
    res.status(500).json({ message: 'Server error fetching diary' });
  }
};

// @route   POST /api/diary
// @desc    Log a new meal to today's diary
// @access  Protected
const logMeal = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { name, calories, macros } = req.body;
        
        if (!name || typeof calories === 'undefined') {
            return res.status(400).json({ message: 'Please provide name and calories' });
        }

        const todayStr = getTodayDateString();

        // Ensure macros structure exists deeply
        const mealMacros = {
            protein: macros?.protein || 0,
            carbs: macros?.carbs || 0,
            fats: macros?.fats || 0,
        };

        const newMeal = { name, calories, macros: mealMacros };

        // 1. Find or Create Document for today
        const updatedLog = await DailyLog.findOneAndUpdate(
            { userId, date: todayStr },                   // Query
            { $push: { meals: newMeal } },                // Action (Push into array)
            { new: true, upsert: true, setDefaultsOnInsert: true } // Options
        );

        res.status(201).json({
            message: 'Meal logged successfully',
            log: updatedLog
        });

    } catch (error) {
        console.error('logMeal Error:', error);
        res.status(500).json({ message: 'Server error saving meal' });
    }
};

module.exports = {
  getTodayLog,
  logMeal
};
