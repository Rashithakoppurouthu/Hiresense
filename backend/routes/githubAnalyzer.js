const express = require("express");
const axios = require("axios");
const router = express.Router();

// ── Skill detection map ───────────────────────
const SKILL_MAP = {
  // Frontend
  react: "React", vue: "Vue.js", angular: "Angular", nextjs: "Next.js",
  next: "Next.js", svelte: "Svelte", typescript: "TypeScript", ts: "TypeScript",
  tailwind: "Tailwind CSS", sass: "SASS", webpack: "Webpack",
  // Backend
  node: "Node.js", express: "Express.js", django: "Django", flask: "Flask",
  fastapi: "FastAPI", spring: "Spring Boot", rails: "Ruby on Rails",
  graphql: "GraphQL", rest: "REST API", api: "REST API",
  // Database
  mongo: "MongoDB", postgresql: "PostgreSQL", postgres: "PostgreSQL",
  mysql: "MySQL", redis: "Redis", firebase: "Firebase", sql: "SQL",
  // ML/AI
  "machine learning": "Machine Learning", ml: "Machine Learning",
  tensorflow: "TensorFlow", pytorch: "PyTorch", keras: "Keras",
  "deep learning": "Deep Learning", nlp: "NLP", opencv: "OpenCV",
  // Languages
  python: "Python", javascript: "JavaScript", java: "Java",
  golang: "Go", rust: "Rust", cpp: "C++", "c++": "C++",
  kotlin: "Kotlin", swift: "Swift", dart: "Dart",
  // DevOps / Cloud
  docker: "Docker", kubernetes: "Kubernetes", aws: "AWS",
  gcp: "GCP", azure: "Azure", terraform: "Terraform",
  cicd: "CI/CD", github_actions: "GitHub Actions",
  // Mobile
  "react native": "React Native", flutter: "Flutter", android: "Android", ios: "iOS",
  // Other
  blockchain: "Blockchain", solidity: "Solidity", web3: "Web3",
};

const ROLE_PROFILES = {
  "Full Stack Developer":    ["React", "Node.js", "MongoDB", "Express.js"],
  "Frontend Developer":      ["React", "TypeScript", "Vue.js", "Next.js", "Tailwind CSS"],
  "Backend Developer":       ["Node.js", "Django", "Express.js", "PostgreSQL", "REST API"],
  "ML Engineer":             ["Machine Learning", "TensorFlow", "PyTorch", "Python", "Deep Learning"],
  "Data Scientist":          ["Python", "Machine Learning", "SQL", "NLP"],
  "DevOps Engineer":         ["Docker", "Kubernetes", "AWS", "Terraform", "CI/CD"],
  "Mobile Developer":        ["React Native", "Flutter", "Android", "iOS", "Kotlin"],
  "Blockchain Developer":    ["Blockchain", "Solidity", "Web3"],
  "Cloud Architect":         ["AWS", "GCP", "Azure", "Kubernetes", "Docker"],
};

function detectSkills(repos) {
  const skills = new Set();
  const langCount = {};

  repos.forEach((repo) => {
    const text = `${repo.name} ${repo.description || ""} ${repo.topics?.join(" ") || ""}`.toLowerCase();

    // Detect from text
    Object.keys(SKILL_MAP).forEach((key) => {
      if (text.includes(key)) skills.add(SKILL_MAP[key]);
    });

    // Count languages
    if (repo.language) {
      langCount[repo.language] = (langCount[repo.language] || 0) + 1;
    }
  });

  // Add languages as skills
  Object.keys(langCount).forEach((lang) => {
    const mapped = SKILL_MAP[lang.toLowerCase()];
    if (mapped) skills.add(mapped);
    else skills.add(lang);
  });

  return { skills: Array.from(skills), langCount };
}

function predictRoles(skills) {
  const results = [];
  Object.entries(ROLE_PROFILES).forEach(([role, required]) => {
    const matched = required.filter((s) => skills.includes(s));
    const score = Math.round((matched.length / required.length) * 100);
    if (score >= 25) {
      results.push({ role, score, matched });
    }
  });
  return results.sort((a, b) => b.score - a.score).slice(0, 4);
}

function getActivityScore(repos) {
  const now = Date.now();
  const oneYear = 365 * 24 * 60 * 60 * 1000;
  const recentRepos = repos.filter(
    (r) => now - new Date(r.pushed_at).getTime() < oneYear
  );
  return {
    recentlyActive: recentRepos.length,
    totalRepos: repos.length,
    activityRate: repos.length > 0
      ? Math.round((recentRepos.length / repos.length) * 100)
      : 0,
  };
}

function generateStrengths(skills, repos, stars) {
  const strengths = [];
  if (stars >= 50)   strengths.push(`${stars} total stars — strong community recognition`);
  if (repos.length >= 20) strengths.push("Active contributor with 20+ repositories");
  if (skills.includes("TypeScript")) strengths.push("Uses TypeScript — shows code quality focus");
  if (skills.includes("Docker"))     strengths.push("Knows containerization (Docker)");
  if (skills.includes("React") && skills.includes("Node.js")) strengths.push("Full stack capable (React + Node.js)");
  if (skills.includes("Machine Learning")) strengths.push("AI/ML experience stands out");
  if (repos.some((r) => r.description)) strengths.push("Documents projects with descriptions");
  return strengths.slice(0, 5);
}

function generateSuggestions(skills, repos, stars) {
  const suggestions = [];
  if (!skills.includes("TypeScript")) suggestions.push("Add TypeScript to existing JS projects");
  if (!skills.includes("Docker"))     suggestions.push("Containerize projects using Docker");
  if (stars < 10) suggestions.push("Share projects on social media to gain stars");
  if (repos.filter((r) => r.description).length < repos.length / 2)
    suggestions.push("Add descriptions to all repositories");
  if (!repos.some((r) => r.topics?.length > 0))
    suggestions.push("Add GitHub topics/tags to repos for discoverability");
  if (!skills.includes("CI/CD"))
    suggestions.push("Set up GitHub Actions for CI/CD pipelines");
  return suggestions.slice(0, 5);
}

// ── Route ─────────────────────────────────────
router.get("/:username", async (req, res) => {
  const { username } = req.params;

  try {
    const headers = process.env.GITHUB_TOKEN
      ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
      : {};

    // Fetch user + repos in parallel
    const [userRes, reposRes] = await Promise.all([
      axios.get(`https://api.github.com/users/${username}`, { headers }),
      axios.get(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
    ]);

    const user    = userRes.data;
    const repos   = reposRes.data;

    const stars   = repos.reduce((a, r) => a + r.stargazers_count, 0);
    const forks   = repos.reduce((a, r) => a + r.forks_count, 0);
    const { skills, langCount } = detectSkills(repos);
    const roles     = predictRoles(skills);
    const activity  = getActivityScore(repos);
    const strengths = generateStrengths(skills, repos, stars);
    const suggestions = generateSuggestions(skills, repos, stars);

    // Top repos by stars
    const topRepos = [...repos]
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .slice(0, 5)
      .map((r) => ({
        name:        r.name,
        description: r.description,
        stars:       r.stargazers_count,
        forks:       r.forks_count,
        language:    r.language,
        url:         r.html_url,
        topics:      r.topics || [],
        updatedAt:   r.pushed_at,
      }));

    res.json({
      profile: {
        name:       user.name || username,
        avatar:     user.avatar_url,
        bio:        user.bio,
        location:   user.location,
        followers:  user.followers,
        following:  user.following,
        publicRepos: user.public_repos,
        profileUrl: user.html_url,
        company:    user.company,
        blog:       user.blog,
      },
      stats: { stars, forks, repoCount: repos.length },
      activity,
      languages: langCount,
      skills,
      roles,
      topRepos,
      strengths,
      suggestions,
    });
  } catch (err) {
    console.error("GitHub Analyzer error:", err.message);
    if (err.response?.status === 404)
      return res.status(404).json({ message: "GitHub user not found." });
    if (err.response?.status === 403)
      return res.status(403).json({ message: "GitHub API rate limit hit. Add GITHUB_TOKEN to .env" });
    res.status(500).json({ message: "Failed to fetch GitHub data." });
  }
});

module.exports = router;