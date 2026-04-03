const mongoose = require("mongoose");

const RECORD_TYPES = ["income", "expense"];

const CATEGORIES = [
  "salary",
  "freelance",
  "investment",
  "rental",
  "business",
  "food",
  "transport",
  "utilities",
  "entertainment",
  "healthcare",
  "education",
  "shopping",
  "travel",
  "insurance",
  "taxes",
  "other",
];

const recordSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },
    type: {
      type: String,
      required: [true, "Type is required"],
      enum: {
        values: RECORD_TYPES,
        message: `Type must be one of: ${RECORD_TYPES.join(", ")}`,
      },
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(", ")}`,
      },
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false, // Soft delete support
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient dashboard queries
recordSchema.index({ date: -1 });
recordSchema.index({ type: 1, category: 1 });
recordSchema.index({ createdBy: 1 });
recordSchema.index({ isDeleted: 1 });

// Default filter: exclude soft-deleted records
recordSchema.pre(/^find/, function () {
  if (!this.getOptions().includeSoftDeleted) {
    this.where({ isDeleted: false });
  }
});

// Static: list valid enums for API docs / validation
recordSchema.statics.getTypes = () => RECORD_TYPES;
recordSchema.statics.getCategories = () => CATEGORIES;

const Record = mongoose.model("Record", recordSchema);

module.exports = Record;