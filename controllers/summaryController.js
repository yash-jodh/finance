const Record = require("../models/Record");
const { sendSuccess, buildDateFilter, roundCurrency } = require("../utils/helpers");

/**
 * @route   GET /api/summary/overview
 * @access  Viewer+
 * @desc    Total income, total expense, net balance
 */
const getOverview = async (req, res, next) => {
  try {
    const dateFilter = buildDateFilter(req.query);

    const result = await Record.aggregate([
      { $match: { isDeleted: false, ...dateFilter } },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
          avgAmount: { $avg: "$amount" },
        },
      },
    ]);

    const summary = { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
    result.forEach(({ _id, total, count }) => {
      if (_id === "income") {
        summary.income = roundCurrency(total);
        summary.incomeCount = count;
      } else if (_id === "expense") {
        summary.expense = roundCurrency(total);
        summary.expenseCount = count;
      }
    });

    summary.netBalance = roundCurrency(summary.income - summary.expense);
    summary.savingsRate =
      summary.income > 0
        ? `${roundCurrency((summary.netBalance / summary.income) * 100)}%`
        : "0%";

    return sendSuccess(res, { overview: summary }, "Overview fetched successfully.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/summary/by-category
 * @access  Viewer+
 * @desc    Income and expense totals broken down by category
 */
const getByCategory = async (req, res, next) => {
  try {
    const dateFilter = buildDateFilter(req.query);
    const typeFilter = req.query.type ? { type: req.query.type } : {};

    const result = await Record.aggregate([
      { $match: { isDeleted: false, ...dateFilter, ...typeFilter } },
      {
        $group: {
          _id: { category: "$category", type: "$type" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    // Reshape into a cleaner structure
    const categoryMap = {};
    result.forEach(({ _id, total, count }) => {
      const { category, type } = _id;
      if (!categoryMap[category]) categoryMap[category] = { category };
      categoryMap[category][type] = roundCurrency(total);
      categoryMap[category][`${type}Count`] = count;
    });

    const categories = Object.values(categoryMap);

    return sendSuccess(res, { categories }, "Category summary fetched successfully.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/summary/monthly-trends
 * @access  Analyst+
 * @desc    Monthly aggregated income and expense for charting
 */
const getMonthlyTrends = async (req, res, next) => {
  try {
    const months = Math.min(24, parseInt(req.query.months) || 12);

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months + 1);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const result = await Record.aggregate([
      {
        $match: {
          isDeleted: false,
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    // Reshape for easy chart consumption
    const monthMap = {};
    result.forEach(({ _id, total, count }) => {
      const key = `${_id.year}-${String(_id.month).padStart(2, "0")}`;
      if (!monthMap[key]) {
        monthMap[key] = { period: key, year: _id.year, month: _id.month, income: 0, expense: 0 };
      }
      monthMap[key][_id.type] = roundCurrency(total);
    });

    const trends = Object.values(monthMap).map((m) => ({
      ...m,
      net: roundCurrency(m.income - m.expense),
    }));

    return sendSuccess(res, { trends, monthsIncluded: months });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/summary/weekly-trends
 * @access  Analyst+
 * @desc    Weekly aggregated income and expenses for the last N weeks
 */
const getWeeklyTrends = async (req, res, next) => {
  try {
    const weeks = Math.min(52, parseInt(req.query.weeks) || 8);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - weeks * 7);
    startDate.setHours(0, 0, 0, 0);

    const result = await Record.aggregate([
      {
        $match: {
          isDeleted: false,
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $isoWeekYear: "$date" },
            week: { $isoWeek: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.week": 1 } },
    ]);

    const weekMap = {};
    result.forEach(({ _id, total }) => {
      const key = `${_id.year}-W${String(_id.week).padStart(2, "0")}`;
      if (!weekMap[key]) {
        weekMap[key] = { period: key, year: _id.year, week: _id.week, income: 0, expense: 0 };
      }
      weekMap[key][_id.type] = roundCurrency(total);
    });

    const trends = Object.values(weekMap).map((w) => ({
      ...w,
      net: roundCurrency(w.income - w.expense),
    }));

    return sendSuccess(res, { trends, weeksIncluded: weeks });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/summary/recent
 * @access  Viewer+
 * @desc    Most recent N financial records
 */
const getRecentActivity = async (req, res, next) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit) || 10);

    const records = await Record.find()
      .populate("createdBy", "name")
      .sort({ date: -1 })
      .limit(limit);

    return sendSuccess(res, { records, count: records.length }, "Recent activity fetched.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/summary/top-categories
 * @access  Analyst+
 * @desc    Top spending / earning categories ranked by total amount
 */
const getTopCategories = async (req, res, next) => {
  try {
    const type = req.query.type || "expense";
    const topN = Math.min(10, parseInt(req.query.top) || 5);
    const dateFilter = buildDateFilter(req.query);

    const result = await Record.aggregate([
      { $match: { isDeleted: false, type, ...dateFilter } },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
          avgAmount: { $avg: "$amount" },
        },
      },
      { $sort: { total: -1 } },
      { $limit: topN },
      {
        $project: {
          _id: 0,
          category: "$_id",
          total: { $round: ["$total", 2] },
          count: 1,
          avgAmount: { $round: ["$avgAmount", 2] },
        },
      },
    ]);

    // Add percentage share
    const grandTotal = result.reduce((sum, r) => sum + r.total, 0);
    const topCategories = result.map((r) => ({
      ...r,
      percentage: grandTotal > 0 ? `${roundCurrency((r.total / grandTotal) * 100)}%` : "0%",
    }));

    return sendSuccess(res, { type, topCategories }, "Top categories fetched.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getByCategory,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
};