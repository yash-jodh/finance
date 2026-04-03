const express = require("express");
const router = express.Router();

const {
  getOverview,
  getByCategory,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
} = require("../controllers/summaryController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// All summary routes require authentication
router.use(protect);

// ─── Viewer+ (all roles can access) ──────────────────────────────────────────

// GET /api/summary/overview
// Returns total income, total expense, net balance, savings rate
router.get("/overview", authorize("viewer"), getOverview);

// GET /api/summary/by-category
// Returns income/expense totals grouped by category
router.get("/by-category", authorize("viewer"), getByCategory);

// GET /api/summary/recent
// Returns the most recent N transactions (default 10, max 50)
router.get("/recent", authorize("viewer"), getRecentActivity);

// ─── Analyst+ (analyst and admin only) ────────────────────────────────────────

// GET /api/summary/monthly-trends
// Returns monthly income/expense aggregations for charting (?months=12)
router.get("/monthly-trends", authorize("analyst"), getMonthlyTrends);

// GET /api/summary/weekly-trends
// Returns weekly income/expense aggregations (?weeks=8)
router.get("/weekly-trends", authorize("analyst"), getWeeklyTrends);

// GET /api/summary/top-categories
// Returns top N categories by amount 
router.get("/top-categories", authorize("analyst"), getTopCategories);

module.exports = router;