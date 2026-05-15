// ============================================================
// skillExtractor.js — Smart Skill Extraction from Resume Text
// ============================================================

const SKILL_TAXONOMY = {
  // Programming Languages
  languages: [
    "python", "javascript", "typescript", "java", "c++", "c#", "c", "ruby",
    "go", "rust", "swift", "kotlin", "php", "scala", "r", "matlab", "perl",
    "dart", "elixir", "haskell", "clojure", "groovy", "lua", "bash", "shell",
  ],

  // Frontend
  frontend: [
    "react", "reactjs", "react.js", "vue", "vuejs", "vue.js", "angular",
    "nextjs", "next.js", "nuxt", "svelte", "html", "html5", "css", "css3",
    "sass", "scss", "less", "tailwind", "tailwindcss", "bootstrap", "redux",
    "graphql", "webpack", "vite", "jquery", "material ui", "chakra ui",
    "styled components", "framer motion", "three.js",
  ],

  // Backend
  backend: [
    "node", "nodejs", "node.js", "express", "expressjs", "django", "flask",
    "fastapi", "spring", "spring boot", "laravel", "rails", "asp.net",
    "nestjs", "koa", "hapi", "restful api", "rest api", "graphql",
    "microservices", "grpc", "websocket", "socket.io",
  ],

  // Databases
  databases: [
    "mongodb", "mysql", "postgresql", "postgres", "sqlite", "redis",
    "elasticsearch", "cassandra", "dynamodb", "firebase", "supabase",
    "oracle", "sql server", "mariadb", "neo4j", "mongoose", "prisma",
    "sequelize", "typeorm",
  ],

  // Cloud & DevOps
  devops: [
    "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "k8s",
    "jenkins", "github actions", "gitlab ci", "travis ci", "terraform",
    "ansible", "nginx", "apache", "linux", "ubuntu", "ci/cd", "devops",
    "heroku", "vercel", "netlify", "cloudflare",
  ],

  // Data & ML
  data_ml: [
    "machine learning", "deep learning", "nlp", "natural language processing",
    "computer vision", "tensorflow", "pytorch", "keras", "scikit-learn",
    "sklearn", "pandas", "numpy", "matplotlib", "seaborn", "opencv",
    "hugging face", "transformers", "bert", "gpt", "data science",
    "data analysis", "data visualization", "tableau", "power bi",
    "spark", "hadoop", "airflow", "mlflow", "jupyter",
  ],

  // Mobile
  mobile: [
    "react native", "flutter", "android", "ios", "swift", "kotlin",
    "xamarin", "ionic", "cordova", "expo",
  ],

  // Tools & Practices
  tools: [
    "git", "github", "gitlab", "bitbucket", "jira", "confluence",
    "agile", "scrum", "kanban", "tdd", "bdd", "unit testing", "jest",
    "mocha", "chai", "cypress", "selenium", "postman", "swagger",
    "figma", "adobe xd", "photoshop", "linux", "vim", "vs code",
  ],

  // Soft Skills (detected differently)
  soft: [
    "leadership", "communication", "teamwork", "problem solving",
    "critical thinking", "time management", "collaboration",
    "mentoring", "project management",
  ],
};

// Flatten all skills into a lookup map
const ALL_SKILLS_FLAT = {};
Object.entries(SKILL_TAXONOMY).forEach(([category, skills]) => {
  skills.forEach((skill) => {
    ALL_SKILLS_FLAT[skill.toLowerCase()] = category;
  });
});

/**
 * Extract skills from raw resume text
 * Returns: { skills: [...], categorized: { category: [...] } }
 */
function extractSkills(text) {
  if (!text) return { skills: [], categorized: {} };

  const normalizedText = text.toLowerCase();
  const foundSkills = new Set();
  const categorized = {};

  // Check each skill against the text
  Object.entries(ALL_SKILLS_FLAT).forEach(([skill, category]) => {
    // Use word boundary matching to avoid partial matches
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escapedSkill}\\b`, "i");

    if (regex.test(normalizedText)) {
      foundSkills.add(skill);
      if (!categorized[category]) categorized[category] = [];
      categorized[category].push(skill);
    }
  });

  // Remove duplicates in categorized
  Object.keys(categorized).forEach((cat) => {
    categorized[cat] = [...new Set(categorized[cat])];
  });

  return {
    skills: [...foundSkills],
    categorized,
    totalCount: foundSkills.size,
  };
}

/**
 * Get missing skills for a given role
 */
function getMissingSkillsForRole(extractedSkills, targetRole) {
  const roleRequirements = getRoleRequirements(targetRole);
  const extractedLower = extractedSkills.map((s) => s.toLowerCase());

  const missing = roleRequirements.filter(
    (skill) => !extractedLower.includes(skill.toLowerCase())
  );
  const present = roleRequirements.filter((skill) =>
    extractedLower.includes(skill.toLowerCase())
  );

  return { missing, present, total: roleRequirements.length };
}

/**
 * Role-specific required skills
 */
function getRoleRequirements(role) {
  const requirements = {
    "Full Stack Developer": [
      "javascript", "react", "node", "express", "mongodb",
      "html", "css", "git", "rest api", "sql",
    ],
    "Frontend Developer": [
      "javascript", "react", "html", "css", "git",
      "typescript", "redux", "webpack", "responsive design",
    ],
    "Backend Developer": [
      "node", "express", "mongodb", "sql", "rest api",
      "docker", "git", "authentication", "api design",
    ],
    "Data Scientist": [
      "python", "machine learning", "pandas", "numpy",
      "scikit-learn", "sql", "data visualization", "statistics",
    ],
    "ML Engineer": [
      "python", "machine learning", "deep learning", "tensorflow",
      "pytorch", "mlflow", "docker", "kubernetes", "sql",
    ],
    "DevOps Engineer": [
      "docker", "kubernetes", "aws", "ci/cd", "linux",
      "terraform", "ansible", "jenkins", "bash", "git",
    ],
    "Mobile Developer": [
      "react native", "javascript", "ios", "android", "git",
      "api integration", "app store deployment",
    ],
    "Cloud Architect": [
      "aws", "azure", "gcp", "docker", "kubernetes",
      "terraform", "networking", "security", "microservices",
    ],
  };

  return requirements[role] || requirements["Full Stack Developer"];
}

module.exports = {
  extractSkills,
  getMissingSkillsForRole,
  getRoleRequirements,
  SKILL_TAXONOMY,
  ALL_SKILLS_FLAT,
};