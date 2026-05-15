const path = require("path");
const fs = require("fs");
const pdfParse = require("pdf-parse");

const Resume = require("../models/Resume");
const User = require("../models/User");

const {
  extractSkills,
  getMissingSkillsForRole,
} = require("../services/skillExtractor");

const { calculateATSScore } = require("../utils/atsScore");

const {
  predictJobRoles,
  generateLearningRoadmap,
  generateCareerRecommendations,
} = require("../utils/predictJob");

const {
  analyzeResumeQuality,
  matchJobDescription,
} = require("../services/resumeQuality");

// ─────────────────────────────────────────────
// POST /api/resume/upload
// ─────────────────────────────────────────────
const uploadAndAnalyze = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: "Unauthorized user" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;

    let rawText = "";

    try {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      rawText = pdfData.text || "";
    } catch (err) {
      console.error("PDF parse error:", err);
      return res.status(422).json({
        message: "Could not extract text from PDF. Use text-based PDF.",
      });
    }

    if (rawText.trim().length < 50) {
      return res.status(422).json({
        message: "Resume too short or image-based PDF",
      });
    }

    // Skills
    const skillData = extractSkills(rawText) || {};
    const extractedSkills = skillData.skills || [];

    // AI analysis
    const atsResult = calculateATSScore(rawText, extractedSkills);
    const predictedRoles = predictJobRoles(extractedSkills, rawText, 3);
    const qualityFeedback = analyzeResumeQuality(rawText);

    // Skill gap
    const topRole = predictedRoles[0]?.role || "Full Stack Developer";

    const gapData = getMissingSkillsForRole(extractedSkills, topRole) || {};

    // Normalize to plain strings in case skillExtractor returns objects
    const missingSkills = (gapData.missing || []).map((s) =>
      typeof s === "string" ? s : s?.name || s?.skill || String(s)
    );
    const presentSkills = (gapData.present || []).map((s) =>
      typeof s === "string" ? s : s?.name || s?.skill || String(s)
    );

    const gapScore =
      missingSkills.length + presentSkills.length > 0
        ? Math.round(
            (missingSkills.length /
              (missingSkills.length + presentSkills.length)) *
              100
          )
        : 0;

const rawRoadmap = generateLearningRoadmap(missingSkills, topRole);

// 🔥 FIX: force proper object structure (very important)
const learningRoadmap = rawRoadmap.map(item => ({
  skill: item.skill,
  priority: item.priority,
  estimatedHours: item.estimatedHours,
  resources: Array.isArray(item.resources)
    ? item.resources.map(r => ({
        title: r.title,
        url: r.url,
        type: r.type
      }))
    : []
}));
    const careerRecommendations = generateCareerRecommendations(
      extractedSkills,
      predictedRoles
    );

    // Save DB
    const resume = await Resume.create({
      user: req.user._id,
      fileName,
      filePath,
      rawText,
      atsScore: atsResult.total,
      atsBreakdown: atsResult.breakdown,
      extractedSkills,
      predictedRoles,
      skillGapAnalysis: {
        targetRole: topRole,
        missingSkills,
        presentSkills,
        gapScore,
      },
      learningRoadmap,
      qualityFeedback,
      careerRecommendations,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $push: { resumes: resume._id },
    });

    return res.status(201).json({
      success: true,
      message: "Resume analyzed successfully",
      data: {
        resumeId: resume._id,
        fileName,
        atsScore: atsResult.total,
        atsBreakdown: atsResult.breakdown,
        atsFeedback: atsResult.feedback,
        extractedSkills,
        skillCategories: skillData.categorized || {},
        predictedRoles,
        skillGapAnalysis: resume.skillGapAnalysis,
        learningRoadmap,
        qualityFeedback,
        careerRecommendations,
      },
    });
  } catch (error) {
    console.error("UPLOAD ERROR:", error);
    return res
      .status(500)
      .json({ message: "Server error during resume analysis" });
  }
};

// ─────────────────────────────────────────────
// POST /match-jd
// ─────────────────────────────────────────────
const matchWithJobDescription = async (req, res) => {
  try {
    const { resumeId, jobTitle, jobDescription } = req.body;

    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!resumeId || !jobDescription) {
      return res
        .status(400)
        .json({ message: "resumeId and jobDescription required" });
    }

    const resume = await Resume.findOne({
      _id: resumeId,
      user: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }

    const matchResult = matchJobDescription(resume.rawText, jobDescription);

    if (!resume.jobMatches) {
      resume.jobMatches = [];
    }

    resume.jobMatches.push({
      jobTitle: jobTitle || "Untitled Position",
      jobDescription,
      ...matchResult,
    });

    await resume.save();

    return res.json({ success: true, data: matchResult });
  } catch (error) {
    console.error("JD MATCH ERROR:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// HISTORY
// ─────────────────────────────────────────────
const getResumeHistory = async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user._id })
      .select(
        "fileName atsScore predictedRoles qualityFeedback.overallScore createdAt"
      )
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ success: true, data: resumes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// GET BY ID
// ─────────────────────────────────────────────
const getResumeById = async (req, res) => {
  try {
    const includeRawText = req.query.raw === "true";
    const selectFields = includeRawText ? "-filePath" : "-rawText -filePath";

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).select(selectFields);

    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }

    res.json({ success: true, data: resume });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
const deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }

    if (resume.filePath && fs.existsSync(resume.filePath)) {
      fs.unlinkSync(resume.filePath);
    }

    await resume.deleteOne();

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { resumes: resume._id },
    });

    res.json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  uploadAndAnalyze,
  matchWithJobDescription,
  getResumeHistory,
  getResumeById,
  deleteResume,
};