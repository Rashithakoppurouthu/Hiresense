const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const {
  uploadAndAnalyze,
  matchWithJobDescription,
  getResumeHistory,
  getResumeById,
  deleteResume,
} = require("../controllers/resumeController");
const { protect } = require("../middleware/auth");

// ── Multer Config ─────────────────────────────────────────────
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = `${req.user._id}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});

// ── Routes ─────────────────────────────────────────────────────
router.post("/upload", protect, upload.single("resume"), uploadAndAnalyze);
router.post("/match-jd", protect, matchWithJobDescription);
router.get("/history", protect, getResumeHistory);
router.get("/:id", protect, getResumeById);
router.delete("/:id", protect, deleteResume);

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }
  if (err.message === "Only PDF files are allowed") {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

module.exports = router;