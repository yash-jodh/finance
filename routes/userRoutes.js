const express = require("express");
const router = express.Router();

const {
  register,
  login,
  getMe,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const {
  registerValidation,
  loginValidation,
  updateUserValidation,
  mongoIdValidation,
} = require("../validations/userValidation");

// ─── Public Routes ────────────────────────────────────────────────────────────

// POST /api/users/register
router.post("/register", registerValidation, register);

// POST /api/users/login
router.post("/login", loginValidation, login);

// ─── Protected Routes (any authenticated user) ───────────────────────────────

// GET /api/users/me
router.get("/me", protect, getMe);

// ─── Admin-only Routes ────────────────────────────────────────────────────────

// GET /api/users
router.get("/", protect, authorize("admin"), getAllUsers);

// GET /api/users/:id
router.get("/:id", protect, authorize("admin"), mongoIdValidation("id"), getUserById);

// PATCH /api/users/:id
router.patch(
  "/:id",
  protect,
  authorize("admin"),
  mongoIdValidation("id"),
  updateUserValidation,
  updateUser
);

// DELETE /api/users/:id  (soft-deactivates)
router.delete("/:id", protect, authorize("admin"), mongoIdValidation("id"), deleteUser);

module.exports = router;