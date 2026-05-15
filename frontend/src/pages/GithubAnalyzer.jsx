import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./GitHubAnalyzer.css";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

const LANG_COLORS = {
  JavaScript: "#f7df1e", TypeScript: "#3178c6", Python: "#3572A5",
  Java: "#b07219", "C++": "#f34b7d", Go: "#00ADD8", Rust: "#dea584",
  Kotlin: "#A97BFF", Swift: "#F05138", Dart: "#00B4AB", HTML: "#e34c26",
  CSS: "#563d7c", Shell: "#89e051", Ruby: "#701516",
};

export default function GitHubAnalyzer() {
  const [username, setUsername] = useState("");
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const handleAnalyze = async () => {
    if (!username.trim()) { setError("Enter a GitHub username."); return; }
    setLoading(true);
    setError("");
    setData(null);
    try {
      const res = await axios.get(`${API_BASE}/github/${username.trim()}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch GitHub data.");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => { if (e.key === "Enter") handleAnalyze(); };

  const totalLangs = data ? Object.values(data.languages).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="gh-root">
      {/* Sidebar */}
      <aside className="gh-sidebar">
        <div className="dash-logo"><span>⚡</span> HireSense</div>
        <nav className="dash-nav">
          <Link to="/dashboard"  className="dash-nav-item">🏠 Dashboard</Link>
          <Link to="/upload"     className="dash-nav-item">📄 Upload Resume</Link>
          <Link to="/roadmap"    className="dash-nav-item">🗺️ Roadmap</Link>
          <Link to="/github"     className="dash-nav-item active">🐙 GitHub Analyzer</Link>
          <Link to="/profile"    className="dash-nav-item">👤 Profile</Link>
        </nav>
      </aside>

      {/* Main */}
      <main className="gh-main">
        <div className="gh-header">
          <h1 className="gh-title">GitHub Profile Analyzer</h1>
          <p className="gh-sub">Analyze any GitHub profile — skills, roles, activity & more</p>
        </div>

        {/* Search */}
        <div className="gh-search">
          <div className="gh-input-wrap">
            <span className="gh-input-icon">🐙</span>
            <input
              className="gh-input"
              placeholder="Enter GitHub username (e.g. torvalds)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKey}
            />
          </div>
          <button className="gh-analyze-btn" onClick={handleAnalyze} disabled={loading}>
            {loading ? <><span className="btn-spinner" /> Analyzing…</> : "Analyze Profile"}
          </button>
        </div>

        {error && <div className="gh-error">⚠️ {error}</div>}

        {loading && (
          <div className="gh-loading">
            <div className="gh-spinner" />
            <p>Fetching GitHub data…</p>
          </div>
        )}

        {data && (
          <div className="gh-results">

            {/* Profile card */}
            <div className="gh-profile-card">
              <img src={data.profile.avatar} alt="avatar" className="gh-avatar" />
              <div className="gh-profile-info">
                <h2 className="gh-name">{data.profile.name}</h2>
                {data.profile.bio      && <p className="gh-bio">{data.profile.bio}</p>}
                {data.profile.location && <p className="gh-meta">📍 {data.profile.location}</p>}
                {data.profile.company  && <p className="gh-meta">🏢 {data.profile.company}</p>}
                {data.profile.blog     && <p className="gh-meta">🔗 <a href={data.profile.blog} target="_blank" rel="noreferrer">{data.profile.blog}</a></p>}
                <a href={data.profile.profileUrl} target="_blank" rel="noreferrer" className="gh-profile-link">
                  View on GitHub →
                </a>
              </div>
              <div className="gh-profile-stats">
                <div className="gh-stat"><span>{data.stats.repoCount}</span><small>Repos</small></div>
                <div className="gh-stat"><span>{data.stats.stars}</span><small>Stars</small></div>
                <div className="gh-stat"><span>{data.stats.forks}</span><small>Forks</small></div>
                <div className="gh-stat"><span>{data.profile.followers}</span><small>Followers</small></div>
              </div>
            </div>

            {/* Stats grid */}
            <div className="gh-grid">

              {/* Languages */}
              <div className="gh-card">
                <p className="gh-card-title">💻 Languages Used</p>
                <div className="lang-bar">
                  {Object.entries(data.languages)
                    .sort((a, b) => b[1] - a[1])
                    .map(([lang, count]) => (
                      <div
                        key={lang}
                        className="lang-segment"
                        style={{
                          width: `${(count / totalLangs) * 100}%`,
                          background: LANG_COLORS[lang] || "#6c63ff",
                        }}
                        title={`${lang}: ${count} repos`}
                      />
                    ))}
                </div>
                <div className="lang-legend">
                  {Object.entries(data.languages)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6)
                    .map(([lang, count]) => (
                      <div key={lang} className="lang-item">
                        <span className="lang-dot" style={{ background: LANG_COLORS[lang] || "#6c63ff" }} />
                        <span>{lang}</span>
                        <span className="lang-pct">{Math.round((count / totalLangs) * 100)}%</span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Activity */}
              <div className="gh-card">
                <p className="gh-card-title">📊 Activity</p>
                <div className="activity-circle-wrap">
                  <div className="activity-circle" style={{ "--pct": data.activity.activityRate }}>
                    <span>{data.activity.activityRate}%</span>
                    <small>active</small>
                  </div>
                </div>
                <p className="activity-detail">
                  <strong>{data.activity.recentlyActive}</strong> repos updated in the last year
                  out of <strong>{data.activity.totalRepos}</strong> total
                </p>
              </div>

              {/* Detected Skills */}
              <div className="gh-card wide">
                <p className="gh-card-title">🛠️ Detected Skills ({data.skills.length})</p>
                <div className="skill-tags">
                  {data.skills.map((s, i) => (
                    <span key={i} className="skill-tag present">{s}</span>
                  ))}
                  {data.skills.length === 0 && <p className="empty-msg">No skills detected from repo names/topics.</p>}
                </div>
              </div>

              {/* Predicted Roles */}
              <div className="gh-card wide">
                <p className="gh-card-title">🎯 Role Predictions</p>
                {data.roles.length === 0 ? (
                  <p className="empty-msg">Not enough data to predict roles.</p>
                ) : (
                  data.roles.map((r, i) => (
                    <div key={i} className="role-row">
                      <span className="role-name">{r.role}</span>
                      <div className="role-bar-wrap">
                        <div className="role-bar" style={{ width: `${r.score}%` }} />
                      </div>
                      <span className="role-pct">{r.score}%</span>
                    </div>
                  ))
                )}
              </div>

              {/* Strengths */}
              <div className="gh-card">
                <p className="gh-card-title">💪 Strengths</p>
                {data.strengths.length === 0
                  ? <p className="empty-msg">Keep building projects to show strengths!</p>
                  : data.strengths.map((s, i) => (
                    <div key={i} className="check-item">
                      <span className="check-icon">✅</span>
                      <span>{s}</span>
                    </div>
                  ))}
              </div>

              {/* Suggestions */}
              <div className="gh-card">
                <p className="gh-card-title">💡 Suggestions</p>
                {data.suggestions.map((s, i) => (
                  <div key={i} className="check-item">
                    <span className="check-icon suggest">→</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>

              {/* Top Repos */}
              <div className="gh-card wide">
                <p className="gh-card-title">⭐ Top Repositories</p>
                <div className="repo-list">
                  {data.topRepos.map((repo, i) => (
                    <a key={i} href={repo.url} target="_blank" rel="noreferrer" className="repo-item">
                      <div className="repo-info">
                        <p className="repo-name">{repo.name}</p>
                        {repo.description && <p className="repo-desc">{repo.description}</p>}
                        <div className="repo-tags">
                          {repo.language && (
                            <span className="repo-lang">
                              <span className="lang-dot" style={{ background: LANG_COLORS[repo.language] || "#6c63ff" }} />
                              {repo.language}
                            </span>
                          )}
                          {repo.topics.slice(0, 3).map((t, j) => (
                            <span key={j} className="repo-topic">{t}</span>
                          ))}
                        </div>
                      </div>
                      <div className="repo-stats">
                        <span>⭐ {repo.stars}</span>
                        <span>🍴 {repo.forks}</span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}