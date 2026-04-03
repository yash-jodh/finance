const { validationResult } = require("express-validator");
const Record = require("../models/Record");
const {
  createError,
  sendSuccess,
  getPagination,
  buildDateFilter,
  paginationMeta,
} = require("../utils/helpers");

/**
 * Build MongoDB filter object from query string params
 */
const buildRecordFilter = (query) => {
  const filter = { ...buildDateFilter(query) };

  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;

  if (query.minAmount || query.maxAmount) {
    filter.amount = {};
    if (query.minAmount) filter.amount.$gte = parseFloat(query.minAmount);
    if (query.maxAmount) filter.amount.$lte = parseFloat(query.maxAmount);
  }

  if (query.search) {
    filter.description = { $regex: query.search, $options: "i" };
  }

  return filter;
};

/**
 * @route   POST /api/records
 * @access  Admin
 * @desc    Create a new financial record
 */
const createRecord = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { amount, type, category, date, description } = req.body;

    const record = await Record.create({
      amount,
      type,
      category,
      date: date || new Date(),
      description,
      createdBy: req.user._id,
    });

    await record.populate("createdBy", "name email role");

    return sendSuccess(res, { record }, "Financial record created successfully.", 201);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/records
 * @access  Viewer, Analyst, Admin
 * @desc    List all records with filtering, sorting, and pagination
 */
const getAllRecords = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { page, limit, skip } = getPagination(req.query);
    const filter = buildRecordFilter(req.query);

    // Sorting
    const sortField = req.query.sortBy || "date";
    const sortOrder = req.query.order === "asc" ? 1 : -1;
    const sort = { [sortField]: sortOrder };

    const [records, total] = await Promise.all([
      Record.find(filter)
        .populate("createdBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Record.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      records,
      pagination: paginationMeta(total, page, limit),
      filters: { ...req.query },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/records/:id
 * @access  Viewer, Analyst, Admin
 * @desc    Get a single record by ID
 */
const getRecordById = async (req, res, next) => {
  try {
    const record = await Record.findById(req.params.id).populate("createdBy", "name email");
    if (!record) return next(createError("Financial record not found.", 404));

    return sendSuccess(res, { record });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/records/:id
 * @access  Admin
 * @desc    Update a financial record
 */
const updateRecord = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { amount, type, category, date, description } = req.body;

    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { amount, type, category, date, description },
      { new: true, runValidators: true, omitUndefined: true }
    ).populate("createdBy", "name email");

    if (!record) return next(createError("Financial record not found.", 404));

    return sendSuccess(res, { record }, "Record updated successfully.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/records/:id
 * @access  Admin
 * @desc    Soft delete a financial record
 */
const deleteRecord = async (req, res, next) => {
  try {
    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );

    if (!record) return next(createError("Financial record not found.", 404));

    return sendSuccess(res, {}, "Record deleted successfully.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/records/meta/options
 * @access  All authenticated users
 * @desc    Return valid types and categories for frontend dropdowns
 */
const getRecordOptions = async (req, res, next) => {
  try {
    return sendSuccess(res, {
      types: Record.getTypes(),
      categories: Record.getCategories(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRecord,
  getAllRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  getRecordOptions,
};