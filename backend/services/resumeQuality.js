// ============================================================
// resumeQuality.js — Resume Quality Feedback Engine
// ============================================================

/**
 * Analyze resume quality across multiple dimensions
 */
function analyzeResumeQuality(text) {
  const sections = {
    contactInfo: scoreContactInfo(text),
    summary: scoreSummary(text),
    experience: scoreExperience(text),
    education: scoreEducation(text),
    skills: scoreSkillsSection(text),
  };

  const scores = Object.values(sections).map((s) => s.score);
  const overallScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  const suggestions = generateSuggestions(text, sections);
  const { strengths, weaknesses } = categorizeFindings(sections);

  return {
    overallScore,
    sections,
    suggestions,
    strengths,
    weaknesses,
  };
}

function scoreContactInfo(text) {
  let score = 0;
  const feedback = [];

  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s\-()]{7,})/i.test(text);
  const hasLinkedIn = /linkedin\.com/i.test(text);
  const hasGithub = /github\.com/i.test(text);
  const hasName = /^[A-Z][a-z]+ [A-Z][a-z]+/m.test(text);

  if (hasName) score += 20;
  if (hasEmail) { score += 25; } else { feedback.push("Add email address"); }
  if (hasPhone) { score += 20; } else { feedback.push("Add phone number"); }
  if (hasLinkedIn) { score += 20; } else { feedback.push("Add LinkedIn URL"); }
  if (hasGithub) { score += 15; } else { feedback.push("Add GitHub profile"); }

  return {
    score: Math.min(100, score),
    feedback: feedback.join("; ") || "Contact info looks good!",
  };
}

function scoreSummary(text) {
  const hasSummary = /\b(summary|objective|profile|about|overview)\b/i.test(text);
  if (!hasSummary) {
    return { score: 20, feedback: "Missing professional summary — add a 3-4 line overview of your career goals." };
  }

  const summaryMatch = text.match(/(summary|objective|profile|about|overview)[:\s\n]*([\s\S]{50,400})/i);
  if (!summaryMatch) return { score: 40, feedback: "Summary section found but seems too brief." };

  const summaryText = summaryMatch[2];
  const wordCount = summaryText.split(/\s+/).length;

  if (wordCount >= 30 && wordCount <= 80) {
    return { score: 90, feedback: "Well-structured summary with appropriate length." };
  } else if (wordCount < 30) {
    return { score: 60, feedback: "Summary is too brief. Expand to 3-4 sentences highlighting your key strengths." };
  } else {
    return { score: 70, feedback: "Summary is too long. Keep it under 80 words — recruiters skim quickly." };
  }
}

function scoreExperience(text) {
  let score = 0;
  const feedback = [];

  const hasExperience = /\b(experience|work history|employment|career)\b/i.test(text);
  if (!hasExperience) {
    return { score: 20, feedback: "No clear work experience section found." };
  }
  score += 20;

  // Check for job titles
  const hasTitles = /(developer|engineer|analyst|designer|manager|intern|lead|architect)/i.test(text);
  if (hasTitles) score += 20;

  // Check for dates
  const hasDates = /\b(20\d{2}|19\d{2})\b/.test(text);
  if (hasDates) { score += 20; } else { feedback.push("Add employment dates"); }

  // Check for company names
  const hasCompanies = /(inc\.|ltd\.|llc|corp\.|pvt\.|technologies|solutions|systems|labs|studio)/i.test(text);
  if (hasCompanies) score += 15;

  // Check for bullet points in experience
  const bulletCount = (text.match(/[•\-\*]\s/g) || []).length;
  if (bulletCount >= 5) { score += 25; }
  else { feedback.push("Use bullet points to describe responsibilities"); }

  return {
    score: Math.min(100, score),
    feedback: feedback.length ? feedback.join("; ") : "Experience section is well-structured.",
  };
}

function scoreEducation(text) {
  const hasEducation = /\b(education|degree|university|college|bachelor|master|phd|b\.tech|m\.tech|b\.sc|m\.sc)\b/i.test(text);
  if (!hasEducation) {
    return { score: 30, feedback: "No education section found. Add your academic background." };
  }

  const hasGPA = /\b(gpa|cgpa|grade|percentage)\b/i.test(text);
  const hasYear = /\b(20\d{2}|19\d{2})\b/i.test(text);

  let score = 60;
  if (hasGPA) score += 20;
  if (hasYear) score += 20;

  return {
    score: Math.min(100, score),
    feedback: score >= 90 ? "Education section is complete." : "Consider adding your GPA/percentage and graduation year.",
  };
}

function scoreSkillsSection(text) {
  const hasSkillsSection = /\b(skills|technologies|tech stack|expertise|competencies|tools)\b/i.test(text);
  if (!hasSkillsSection) {
    return { score: 30, feedback: "No dedicated skills section. Add a clear 'Skills' section for ATS optimization." };
  }

  const { extractSkills } = require("./skillExtractor");
  const { skills } = extractSkills(text);

  if (skills.length >= 15) return { score: 95, feedback: "Strong skills section with good keyword coverage." };
  if (skills.length >= 10) return { score: 80, feedback: "Good skills section. Consider adding a few more technologies." };
  if (skills.length >= 5) return { score: 60, feedback: "Skills section could be more comprehensive. Add 10+ relevant technologies." };

  return { score: 40, feedback: "Skills section needs more technical keywords for better ATS visibility." };
}

function generateSuggestions(text, sections) {
  const suggestions = [];

  if (sections.contactInfo.score < 80) {
    suggestions.push("Complete your contact information with LinkedIn and GitHub links.");
  }
  if (sections.summary.score < 70) {
    suggestions.push("Write a compelling 3-4 sentence professional summary highlighting your top skills and career goals.");
  }
  if (sections.experience.score < 70) {
    suggestions.push("Use the STAR method (Situation, Task, Action, Result) to describe your experience.");
  }
  if (!/\b(project|github\.com|portfolio)\b/i.test(text)) {
    suggestions.push("Add a Projects section with GitHub links — this is critical for software developer roles.");
  }
  if (!/\d+%|\$[\d,]+|\d+x/g.test(text)) {
    suggestions.push("Quantify your achievements: 'Reduced API response time by 40%' beats 'Improved performance'.");
  }
  if (!/\b(certification|certified|certificate)\b/i.test(text)) {
    suggestions.push("Consider adding certifications (AWS, Google, etc.) to strengthen your profile.");
  }

  return suggestions;
}

function categorizeFindings(sections) {
  const strengths = [];
  const weaknesses = [];

  Object.entries(sections).forEach(([section, data]) => {
    const label = section.replace(/([A-Z])/g, " $1").trim();
    if (data.score >= 75) {
      strengths.push(`Strong ${label} (${data.score}/100)`);
    } else if (data.score < 60) {
      weaknesses.push(`Weak ${label} — ${data.feedback}`);
    }
  });

  return { strengths, weaknesses };
}

/**
 * Compare resume against a job description
 */
function matchJobDescription(resumeText, jobDescription) {
  const { extractSkills } = require("./skillExtractor");

  const resumeData = extractSkills(resumeText);
  const jdData = extractSkills(jobDescription);

  const resumeSkillsSet = new Set(resumeData.skills.map((s) => s.toLowerCase()));
  const jdSkillsSet = new Set(jdData.skills.map((s) => s.toLowerCase()));

  const matched = [...jdSkillsSet].filter((s) => resumeSkillsSet.has(s));
  const missing = [...jdSkillsSet].filter((s) => !resumeSkillsSet.has(s));

  const matchScore = jdSkillsSet.size > 0
    ? Math.round((matched.length / jdSkillsSet.size) * 100)
    : 0;

  let recommendation = "";
  if (matchScore >= 80) recommendation = "Strong match! You're well-qualified for this role.";
  else if (matchScore >= 60) recommendation = "Good match. Address the missing skills to improve your chances.";
  else if (matchScore >= 40) recommendation = "Moderate match. Significant upskilling needed before applying.";
  else recommendation = "Low match. Consider targeting roles that better align with your current skills.";

  return {
    matchScore,
    matchedKeywords: matched,
    missingKeywords: missing,
    recommendation,
  };
}

module.exports = { analyzeResumeQuality, matchJobDescription };