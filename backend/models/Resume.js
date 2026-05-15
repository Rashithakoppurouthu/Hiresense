const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema({
  title: { type: String, default: "" },
  url:   { type: String, default: "" },
  type:  { type: String, default: "" },
}, { _id: false });

const roadmapItemSchema = new mongoose.Schema({
  skill:          { type: String },
  priority:       { type: String, enum: ["high", "medium", "low"] },
  estimatedHours: { type: Number },
  resources:      { type: [resourceSchema], default: [] },
}, { _id: false });

const resumeSchema = new mongoose.Schema(
  {
    user:     { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    rawText:  { type: String, default: "" },

    atsScore: { type: Number, default: 0 },
    atsBreakdown: {
      keywordScore:        { type: Number, default: 0 },
      formatScore:         { type: Number, default: 0 },
      readabilityScore:    { type: Number, default: 0 },
      completenessScore:   { type: Number, default: 0 },
    },

    extractedSkills: [String],
    missingSkills:   [String],

    predictedRoles: [
      {
        role:          String,
        confidence:    Number,
        matchedSkills: [String],
      },
    ],

    skillGapAnalysis: {
      targetRole:    { type: String, default: "" },
      missingSkills: [String],
      presentSkills: [String],
      gapScore:      { type: Number, default: 0 },
    },

    // ✅ Using proper subdocument schema
    learningRoadmap: { type: [roadmapItemSchema], default: [] },

    qualityFeedback: {
      overallScore: { type: Number, default: 0 },
      sections: {
        contactInfo: { score: Number, feedback: String },
        summary:     { score: Number, feedback: String },
        experience:  { score: Number, feedback: String },
        education:   { score: Number, feedback: String },
        skills:      { score: Number, feedback: String },
      },
      suggestions: [String],
      strengths:   [String],
      weaknesses:  [String],
    },

    jobMatches: [
      {
        jobTitle:        String,
        jobDescription:  String,
        matchScore:      Number,
        matchedKeywords: [String],
        missingKeywords: [String],
        recommendation:  String,
      },
    ],

    careerRecommendations: [
      {
        role:               String,
        reason:             String,
        requiredUpskilling: [String],
        salaryRange:        String,
        demandLevel:        String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", resumeSchema);