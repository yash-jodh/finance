const express = require("express");
const router = express.Router();

const {
  createRecord,
  getAllRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  getRecordOptions,
} = require("../controllers/recordController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const {
  createRecordValidation,
  updateRecordValidation,
  recordFilterValidation,
  mongoIdParamValidation,
} = require("../validations/recordValidation");

// ─── All routes require authentication ───────────────────────────────────────
router.use(protect);

// GET /api/records/meta/options — must be before /:id to avoid conflict
router.get("/meta/options", getRecordOptions);

// GET /api/records  — Viewer, Analyst, Admin
router.get("/", authorize("viewer"), recordFilterValidation, getAllRecords);

// POST /api/records  — Admin only
router.post("/", authorize("admin"), createRecordValidation, createRecord);

// GET /api/records/:id  — Viewer, Analyst, Admin
router.get("/:id", authorize("viewer"), mongoIdParamValidation("id"), getRecordById);

// PATCH /api/records/:id  — Admin only
router.patch(
  "/:id",
  authorize("admin"),
  mongoIdParamValidation("id"),
  updateRecordValidation,
  updateRecord
);

// DELETE /api/records/:id  — Admin only (soft delete)
router.delete("/:id", authorize("admin"), mongoIdParamValidation("id"), deleteRecord);

module.exports = router;