// ============================================================
// predictJob.js — NLP-Based Job Role Prediction Engine
// ============================================================

// Role profiles: each role has weighted skill signals
const ROLE_PROFILES = {
  "Full Stack Developer": {
    coreSkills: ["react", "node", "javascript", "mongodb", "express", "html", "css"],
    bonusSkills: ["typescript", "nextjs", "redux", "docker", "aws", "postgresql"],
    titleKeywords: ["full stack", "fullstack", "full-stack", "mern", "mean"],
    weight: 1.0,
  },
  "Frontend Developer": {
    coreSkills: ["react", "javascript", "html", "css", "typescript"],
    bonusSkills: ["vue", "angular", "nextjs", "tailwind", "redux", "figma", "sass"],
    titleKeywords: ["frontend", "front-end", "front end", "ui developer", "react developer"],
    weight: 1.0,
  },
  "Backend Developer": {
    coreSkills: ["node", "express", "mongodb", "sql", "rest api"],
    bonusSkills: ["postgresql", "redis", "docker", "python", "django", "graphql", "microservices"],
    titleKeywords: ["backend", "back-end", "back end", "api developer", "server side"],
    weight: 1.0,
  },
  "Data Scientist": {
    coreSkills: ["python", "machine learning", "pandas", "numpy", "statistics"],
    bonusSkills: ["tensorflow", "scikit-learn", "jupyter", "sql", "data visualization", "matplotlib", "r"],
    titleKeywords: ["data scientist", "data science", "ml researcher", "research scientist"],
    weight: 1.0,
  },
  "ML Engineer": {
    coreSkills: ["python", "machine learning", "deep learning", "tensorflow", "pytorch"],
    bonusSkills: ["mlflow", "docker", "kubernetes", "aws", "nlp", "computer vision", "hugging face"],
    titleKeywords: ["ml engineer", "machine learning engineer", "ai engineer", "deep learning"],
    weight: 1.0,
  },
  "DevOps Engineer": {
    coreSkills: ["docker", "kubernetes", "aws", "linux", "ci/cd"],
    bonusSkills: ["terraform", "ansible", "jenkins", "github actions", "bash", "monitoring"],
    titleKeywords: ["devops", "site reliability", "sre", "platform engineer", "infrastructure"],
    weight: 1.0,
  },
  "Mobile Developer": {
    coreSkills: ["react native", "javascript", "android", "ios"],
    bonusSkills: ["flutter", "swift", "kotlin", "firebase", "expo", "dart"],
    titleKeywords: ["mobile developer", "app developer", "android developer", "ios developer"],
    weight: 1.0,
  },
  "Cloud Architect": {
    coreSkills: ["aws", "azure", "gcp", "docker", "kubernetes"],
    bonusSkills: ["terraform", "microservices", "networking", "security", "serverless"],
    titleKeywords: ["cloud architect", "cloud engineer", "solutions architect", "aws architect"],
    weight: 1.0,
  },
  "Data Engineer": {
    coreSkills: ["python", "sql", "spark", "hadoop", "airflow"],
    bonusSkills: ["kafka", "aws", "gcp", "data pipeline", "etl", "mongodb", "redis"],
    titleKeywords: ["data engineer", "etl developer", "data pipeline", "big data"],
    weight: 1.0,
  },
  "Cybersecurity Analyst": {
    coreSkills: ["networking", "linux", "security", "python"],
    bonusSkills: ["ethical hacking", "penetration testing", "siem", "firewall", "encryption"],
    titleKeywords: ["security", "cybersecurity", "infosec", "penetration", "ethical hacker"],
    weight: 1.0,
  },
};

/**
 * Predict job roles from extracted skills and raw text
 * Returns top N roles with confidence scores
 */
function predictJobRoles(extractedSkills, rawText = "", topN = 3) {
  const skillsLower = extractedSkills.map((s) => s.toLowerCase());
  const textLower = rawText.toLowerCase();
  const scores = [];

  Object.entries(ROLE_PROFILES).forEach(([role, profile]) => {
    let score = 0;
    const matchedSkills = [];

    // Core skill matching (3 points each)
    profile.coreSkills.forEach((skill) => {
      if (skillsLower.includes(skill.toLowerCase())) {
        score += 3;
        matchedSkills.push(skill);
      }
    });

    // Bonus skill matching (1 point each)
    profile.bonusSkills.forEach((skill) => {
      if (skillsLower.includes(skill.toLowerCase())) {
        score += 1;
        matchedSkills.push(skill);
      }
    });

    // Title/context keyword boost (5 points each)
    profile.titleKeywords.forEach((keyword) => {
      if (textLower.includes(keyword.toLowerCase())) {
        score += 5;
      }
    });

    // Max possible score for normalization
    const maxPossible =
      profile.coreSkills.length * 3 +
      profile.bonusSkills.length * 1 +
      profile.titleKeywords.length * 5;

    const confidence = Math.min(
      Math.round((score / maxPossible) * 100),
      99
    );

    if (confidence > 5) {
      scores.push({ role, confidence, matchedSkills, rawScore: score });
    }
  });

  // Sort by confidence descending
  scores.sort((a, b) => b.confidence - a.confidence);

  // Return top N
  return scores.slice(0, topN).map(({ role, confidence, matchedSkills }) => ({
    role,
    confidence,
    matchedSkills,
  }));
}

/**
 * Generate learning roadmap for missing skills
 */
function generateLearningRoadmap(missingSkills, targetRole) {
    const safeSkills = (missingSkills || []).map(s =>
    typeof s === "string" ? s : s?.name || s?.skill || String(s)
  );
  const RESOURCE_MAP = {
    react: [
      { title: "React Official Docs", url: "https://react.dev", type: "docs" },
      { title: "React - The Complete Guide (Udemy)", url: "https://udemy.com/course/react-the-complete-guide", type: "course" },
    ],
    "node": [
      { title: "Node.js Official Docs", url: "https://nodejs.org/docs", type: "docs" },
      { title: "The Complete Node.js Developer Course", url: "https://udemy.com/course/the-complete-nodejs-developer-course", type: "course" },
    ],
    python: [
      { title: "Python Official Docs", url: "https://docs.python.org", type: "docs" },
      { title: "Python for Everybody (Coursera)", url: "https://coursera.org/specializations/python", type: "course" },
    ],
    "machine learning": [
      { title: "Machine Learning Specialization - Andrew Ng", url: "https://coursera.org/specializations/machine-learning-introduction", type: "course" },
      { title: "Scikit-learn User Guide", url: "https://scikit-learn.org/stable/user_guide.html", type: "docs" },
    ],
    docker: [
      { title: "Docker Official Docs", url: "https://docs.docker.com", type: "docs" },
      { title: "Docker & Kubernetes: The Complete Guide", url: "https://udemy.com/course/docker-and-kubernetes-the-complete-guide", type: "course" },
    ],
    typescript: [
      { title: "TypeScript Official Handbook", url: "https://typescriptlang.org/docs/handbook", type: "docs" },
      { title: "Understanding TypeScript (Udemy)", url: "https://udemy.com/course/understanding-typescript", type: "course" },
    ],
    aws: [
      { title: "AWS Training & Certification", url: "https://aws.amazon.com/training", type: "course" },
      { title: "AWS Cloud Practitioner Essentials", url: "https://aws.amazon.com/training/course-descriptions/cloud-practitioner-essentials", type: "course" },
    ],
    sql: [
      { title: "SQLZoo Interactive Tutorial", url: "https://sqlzoo.net", type: "practice" },
      { title: "Mode SQL Tutorial", url: "https://mode.com/sql-tutorial", type: "tutorial" },
    ],
    kubernetes: [
      { title: "Kubernetes Official Docs", url: "https://kubernetes.io/docs", type: "docs" },
      { title: "Kubernetes for the Absolute Beginners", url: "https://udemy.com/course/learn-kubernetes", type: "course" },
    ],
    "deep learning": [
      { title: "Deep Learning Specialization - deeplearning.ai", url: "https://coursera.org/specializations/deep-learning", type: "course" },
      { title: "Fast.ai Practical Deep Learning", url: "https://course.fast.ai", type: "course" },
    ],
  };

  const PRIORITY_MAP = {
    "Full Stack Developer": ["react", "node", "javascript", "mongodb", "typescript"],
    "Frontend Developer": ["react", "typescript", "nextjs", "tailwind"],
    "Backend Developer": ["node", "docker", "postgresql", "redis"],
    "Data Scientist": ["python", "machine learning", "sql", "data visualization"],
    "ML Engineer": ["deep learning", "docker", "mlflow", "kubernetes"],
    "DevOps Engineer": ["docker", "kubernetes", "terraform", "aws"],
  };

  const prioritySkills = PRIORITY_MAP[targetRole] || [];

  return safeSkills.slice(0, 8).map((skill) => {
    const skillLower = skill.toLowerCase();
    const resources = RESOURCE_MAP[skillLower] || [
      {
        title: `${skill} - FreeCodeCamp`,
        url: `https://freecodecamp.org/news/search/?query=${encodeURIComponent(skill)}`,
        type: "tutorial",
      },
      {
        title: `${skill} Tutorial - YouTube`,
        url: `https://youtube.com/results?search_query=${encodeURIComponent(skill + " tutorial")}`,
        type: "video",
      },
    ];

    const isPriority = prioritySkills.some((p) =>
      skillLower.includes(p.toLowerCase())
    );

    return {
      skill,
      priority: isPriority
  ? "high"
  : safeSkills.indexOf(skill) < 3
  ? "medium"
  : "low",
      resources,
      estimatedHours: isPriority ? 20 : 10,
    };
  });
}

/**
 * Generate career recommendations based on current skills
 */
function generateCareerRecommendations(extractedSkills, predictedRoles) {
  const skillsLower = extractedSkills.map((s) => s.toLowerCase());
  const CAREER_PATHS = [
    {
      role: "Full Stack Developer",
      salaryRange: "$75K – $130K",
      demandLevel: "Very High",
      triggers: ["react", "node", "javascript"],
    },
    {
      role: "ML Engineer",
      salaryRange: "$100K – $160K",
      demandLevel: "High",
      triggers: ["python", "machine learning", "tensorflow"],
    },
    {
      role: "DevOps Engineer",
      salaryRange: "$90K – $145K",
      demandLevel: "High",
      triggers: ["docker", "aws", "kubernetes"],
    },
    {
      role: "Data Scientist",
      salaryRange: "$90K – $150K",
      demandLevel: "High",
      triggers: ["python", "pandas", "machine learning"],
    },
    {
      role: "Cloud Architect",
      salaryRange: "$120K – $180K",
      demandLevel: "Medium-High",
      triggers: ["aws", "azure", "gcp"],
    },
    {
      role: "Frontend Developer",
      salaryRange: "$70K – $120K",
      demandLevel: "Very High",
      triggers: ["react", "javascript", "css"],
    },
  ];

  return CAREER_PATHS.filter((path) => {
    const matchCount = path.triggers.filter((t) =>
      skillsLower.some((s) => s.includes(t))
    ).length;
    return matchCount >= 1;
  })
    .slice(0, 4)
    .map((path) => {
      const profile = ROLE_PROFILES[path.role];
      const missingCore = profile
        ? profile.coreSkills.filter(
            (s) => !skillsLower.some((es) => es.includes(s.toLowerCase()))
          )
        : [];
      return {
        role: path.role,
        reason: `Your skills align well with ${path.role} requirements.`,
        requiredUpskilling: missingCore.slice(0, 4),
        salaryRange: path.salaryRange,
        demandLevel: path.demandLevel,
      };
    });
}

module.exports = { predictJobRoles, generateLearningRoadmap, generateCareerRecommendations, ROLE_PROFILES };