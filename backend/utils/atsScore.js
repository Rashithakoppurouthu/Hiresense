// ============================================================
// atsScore.js — Intelligent Multi-Factor ATS Scoring Engine
// ============================================================
const { extractSkills } = require("../services/skillExtractor");

// ── Section Detection ────────────────────────────────────────
const SECTION_PATTERNS = {
  contact: /\b(email|phone|linkedin|github|portfolio|address|mobile)\b/i,
  summary: /\b(summary|objective|profile|about|overview)\b/i,
  experience: /\b(experience|work history|employment|career|professional)\b/i,
  education: /\b(education|degree|university|college|bachelor|master|phd)\b/i,
  skills: /\b(skills|technologies|tech stack|tools|expertise|competencies)\b/i,
  projects: /\b(projects|portfolio|works|case studies|contributions)\b/i,
  certifications: /\b(certification|certificate|certified|license|credential)\b/i,
  achievements: /\b(achievement|award|honor|accomplishment|recognition)\b/i,
};

// Power words that indicate strong action-oriented writing
const POWER_WORDS = [
  "developed", "built", "designed", "implemented", "led", "managed",
  "optimized", "improved", "increased", "reduced", "launched", "created",
  "architected", "deployed", "delivered", "spearheaded", "collaborated",
  "mentored", "automated", "integrated", "migrated", "scaled", "refactored",
];

// Weak words that reduce ATS score
const WEAK_WORDS = [
  "responsible for", "helped with", "assisted", "worked on",
  "participated in", "involved in", "familiar with", "exposure to",
];

// Quantification indicators
const QUANTIFIER_PATTERN =
  /\b(\d+%|\$[\d,]+|\d+x|[\d,]+ users|[\d,]+ customers|[\d,]+ lines|[\d,]+ projects)\b/gi;

/**
 * Main ATS scoring function
 * Returns a score 0-100 with detailed breakdown
 */
function calculateATSScore(text, extractedSkills = []) {
  if (!text || text.length < 50) {
    return { total: 0, breakdown: {}, feedback: [] };
  }

  const scores = {};
  const feedback = [];

  // 1. Keyword & Skills Score (30 points)
  scores.keyword = scoreKeywords(text, extractedSkills, feedback);

  // 2. Format & Structure Score (25 points)
  scores.format = scoreFormat(text, feedback);

  // 3. Readability Score (20 points)
  scores.readability = scoreReadability(text, feedback);

  // 4. Completeness Score (25 points)
  scores.completeness = scoreCompleteness(text, feedback);

  // Weighted total
  const total = Math.round(
    scores.keyword * 0.30 +
    scores.format * 0.25 +
    scores.readability * 0.20 +
    scores.completeness * 0.25
  );

  return {
    total: Math.min(100, Math.max(0, total)),
    breakdown: {
      keywordScore: Math.round(scores.keyword),
      formatScore: Math.round(scores.format),
      readabilityScore: Math.round(scores.readability),
      completenessScore: Math.round(scores.completeness),
    },
    feedback,
  };
}

// ── Sub-scorers ──────────────────────────────────────────────

function scoreKeywords(text, skills, feedback) {
  let score = 0;

  // Skills count scoring (0-60 points)
  const skillCount = skills.length;
  if (skillCount >= 20) score += 60;
  else if (skillCount >= 15) score += 50;
  else if (skillCount >= 10) score += 40;
  else if (skillCount >= 5) score += 25;
  else score += skillCount * 4;

  if (skillCount < 8) {
    feedback.push("⚠️ Add more technical skills — recruiters scan for 10–20+ keywords.");
  }

  // Power words (0-25 points)
  const foundPowerWords = POWER_WORDS.filter((w) =>
    new RegExp(`\\b${w}\\b`, "i").test(text)
  );
  score += Math.min(25, foundPowerWords.length * 3);

  if (foundPowerWords.length < 5) {
    feedback.push("💡 Use more action verbs (built, developed, optimized) in your bullet points.");
  }

  // Weak words penalty (0 to -15)
  const weakFound = WEAK_WORDS.filter((w) => text.toLowerCase().includes(w));
  score -= weakFound.length * 3;

  if (weakFound.length > 0) {
    feedback.push(`❌ Replace weak phrases like "${weakFound[0]}" with strong action verbs.`);
  }

  // Quantification bonus (0-15 points)
  const quantifiers = (text.match(QUANTIFIER_PATTERN) || []).length;
  score += Math.min(15, quantifiers * 5);

  if (quantifiers === 0) {
    feedback.push("📊 Add measurable achievements (e.g., 'Improved load time by 40%', 'Served 10K+ users').");
  }

  return Math.max(0, Math.min(100, score));
}

function scoreFormat(text, feedback) {
  let score = 0;

  // Section presence (each section = ~10 points, max 70)
  const sectionChecks = Object.entries(SECTION_PATTERNS);
  let sectionsFound = 0;
  sectionChecks.forEach(([section, pattern]) => {
    if (pattern.test(text)) {
      sectionsFound++;
      score += 8;
    } else if (["contact", "experience", "education", "skills"].includes(section)) {
      feedback.push(`⚠️ Missing or unclear "${section}" section — ATS parsers need clear headings.`);
    }
  });

  // Length check (ideal resume: 400-800 words)
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 300 && wordCount <= 900) {
    score += 15;
  } else if (wordCount < 200) {
    score += 5;
    feedback.push("📝 Resume is too short. Add more detail about your experience and projects.");
  } else if (wordCount > 900) {
    score += 8;
    feedback.push("✂️ Resume may be too long for ATS. Keep it concise (400–700 words ideal).");
  }

  // Bullet points indicator
  const bulletCount = (text.match(/[•\-\*]\s|\d+\.\s/g) || []).length;
  if (bulletCount >= 5) {
    score += 15;
  } else {
    feedback.push("📌 Use bullet points to list achievements — ATS handles them better than paragraphs.");
  }

  return Math.min(100, score);
}

function scoreReadability(text, feedback) {
  let score = 50; // baseline

  // Sentence length analysis
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 10);
  const avgWordsPerSentence =
    sentences.reduce((acc, s) => acc + s.split(/\s+/).length, 0) /
    Math.max(sentences.length, 1);

  if (avgWordsPerSentence <= 20) {
    score += 20;
  } else if (avgWordsPerSentence <= 30) {
    score += 10;
  } else {
    score -= 10;
    feedback.push("✂️ Shorten your sentences. ATS prefers concise bullet points (10–20 words).");
  }

  // Consistent formatting signals
  const hasConsistentDates = /\b(20\d{2}|19\d{2})\b/g.test(text);
  if (hasConsistentDates) score += 15;

  // Email presence
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i.test(text);
  if (hasEmail) score += 15;
  else feedback.push("📧 Ensure your email address is clearly visible in the resume.");

  // Phone presence
  const hasPhone = /(\+?\d[\d\s\-()]{7,})/i.test(text);
  if (hasPhone) score += 10;

  return Math.min(100, Math.max(0, score));
}

function scoreCompleteness(text, feedback) {
  let score = 0;
  const lowerText = text.toLowerCase();

  // Contact completeness (20 pts)
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s\-()]{7,})/i.test(text);
  const hasLinkedIn = /linkedin\.com/i.test(text);
  const hasGithub = /github\.com/i.test(text);
  if (hasEmail) score += 5;
  if (hasPhone) score += 5;
  if (hasLinkedIn) { score += 5; } else { feedback.push("🔗 Add your LinkedIn profile URL."); }
  if (hasGithub) { score += 5; } else { feedback.push("💻 Add your GitHub profile URL — especially important for tech roles."); }

  // Experience section depth (30 pts)
  const expMatch = lowerText.match(/(experience|work|employment)/);
  if (expMatch) {
    const companyIndicator = /(inc\.|ltd\.|llc|corp\.|pvt\.|technologies|solutions|systems)/i.test(text);
    if (companyIndicator) score += 15;
    const hasYears = /\b(20\d{2})\b/g.test(text);
    if (hasYears) score += 15;
  }

  // Projects (20 pts)
  const hasProjects = SECTION_PATTERNS.projects.test(text);
  if (hasProjects) { score += 20; } else { feedback.push("🚀 Add a Projects section — critical for showcasing practical skills."); }

  // Education (15 pts)
  const hasEducation = SECTION_PATTERNS.education.test(text);
  if (hasEducation) { score += 15; } else { feedback.push("🎓 Include your education details."); }

  // Certifications bonus (15 pts)
  const hasCerts = SECTION_PATTERNS.certifications.test(text);
  if (hasCerts) score += 15;

  return Math.min(100, score);
}

module.exports = { calculateATSScore };