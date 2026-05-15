import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getResumeById, getResumeHistory } from "../services/api";
import "../Roadmap.css";

const PRIORITY_COLOR = { high: "#e05c5c", medium: "#f5a623", low: "#00c896" };
const PRIORITY_BG    = { high: "#2a1a1a", medium: "#2a1e10", low: "#0d2a20" };
const TYPE_ICON      = { docs: "📖", course: "🎓", tutorial: "📝", video: "▶️", practice: "💻" };

export default function Roadmap() {
  const { id } = useParams();
  const [resume, setResume]   = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(id || null);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (activeId) fetchResume(activeId);
  }, [activeId]);

  const fetchHistory = async () => {
    try {
      const res = await getResumeHistory();
      const list = res.data.data || [];
      setHistory(list);
      if (!activeId && list.length > 0) {
        setActiveId(list[0]._id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchResume = async (resumeId) => {
    setLoading(true);
    try {
      const res = await getResumeById(resumeId);
      setResume(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (skill) => {
    setExpanded((prev) => ({ ...prev, [skill]: !prev[skill] }));
  };

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sortedRoadmap = [...(resume?.learningRoadmap || [])].sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  const totalHours = sortedRoadmap.reduce((a, r) => a + (r.estimatedHours || 0), 0);

  return (
    <div className="roadmap-root">
      {/* Sidebar */}
      <aside className="roadmap-sidebar">
        <div className="dash-logo"><span>⚡</span> HireSense</div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="dash-nav-item">🏠 Dashboard</Link>
          <Link to="/upload"    className="dash-nav-item">📄 Upload Resume</Link>
          <Link to="/improve"   className="dash-nav-item">✍️ Improve Resume</Link>
          <Link to="/roadmap"   className="dash-nav-item active">🗺️ Roadmap</Link>
          <Link to="/profile"   className="dash-nav-item">👤 Profile</Link>
        </nav>

        {/* Resume switcher */}
        {history.length > 1 && (
          <div className="roadmap-switcher">
            <p className="switcher-label">Switch Resume</p>
            {history.map((r) => (
              <button
                key={r._id}
                className={`switcher-btn ${r._id === activeId ? "active" : ""}`}
                onClick={() => setActiveId(r._id)}
              >
                <span className="switcher-name">{r.fileName.replace(".pdf", "")}</span>
                <span className="switcher-score">{r.atsScore}%</span>
              </button>
            ))}
          </div>
        )}
      </aside>

      {/* Main */}
      <main className="roadmap-main">
        {loading ? (
          <div className="roadmap-loading">
            <div className="dash-spinner" />
            <p>Loading roadmap…</p>
          </div>
        ) : !resume ? (
          <div className="roadmap-empty">
            <p className="empty-icon">🗺️</p>
            <p>No resume found. Upload one first!</p>
            <Link to="/upload" className="btn-primary">Upload Resume</Link>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="roadmap-header">
              <div>
                <h1 className="roadmap-title">Learning Roadmap</h1>
                <p className="roadmap-sub">
                  Target Role: <strong>{resume.skillGapAnalysis?.targetRole}</strong>
                </p>
              </div>
              <div className="roadmap-meta">
                <div className="meta-pill">
                  <span>⏱️</span> ~{totalHours}h total
                </div>
                <div className="meta-pill">
                  <span>📚</span> {sortedRoadmap.length} skills
                </div>
                <div className="meta-pill" style={{ color: "#e05c5c" }}>
                  <span>🔴</span> {sortedRoadmap.filter(r => r.priority === "high").length} high priority
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="roadmap-progress-section">
              <div className="progress-labels">
                <span>Overall Skill Gap</span>
                <span>{resume.skillGapAnalysis?.gapScore}% gap remaining</span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${100 - resume.skillGapAnalysis?.gapScore}%` }}
                />
              </div>
            </div>

            {/* Cards */}
            {sortedRoadmap.length === 0 ? (
              <div className="roadmap-empty">
                <p className="empty-icon">🎉</p>
                <p>No skill gaps found! You're a strong match for your target role.</p>
              </div>
            ) : (
              <div className="roadmap-cards">
                {sortedRoadmap.map((item, idx) => (
                  <div
                    key={idx}
                    className={`roadmap-card ${expanded[item.skill] ? "expanded" : ""}`}
                    style={{ "--priority-color": PRIORITY_COLOR[item.priority], "--priority-bg": PRIORITY_BG[item.priority] }}
                  >
                    {/* Card header */}
                    <div className="card-header" onClick={() => toggleExpand(item.skill)}>
                      <div className="card-left">
                        <span className="card-index">{idx + 1}</span>
                        <div>
                          <p className="card-skill">{item.skill}</p>
                          <p className="card-hours">~{item.estimatedHours}h to learn</p>
                        </div>
                      </div>
                      <div className="card-right">
                        <span
                          className="priority-badge"
                          style={{ background: PRIORITY_BG[item.priority], color: PRIORITY_COLOR[item.priority] }}
                        >
                          {item.priority}
                        </span>
                        <span className="expand-arrow">{expanded[item.skill] ? "▲" : "▼"}</span>
                      </div>
                    </div>

                    {/* Resources (expanded) */}
                    {expanded[item.skill] && (
                      <div className="card-resources">
                        <p className="resources-label">📌 Recommended Resources</p>
                        {(item.resources || []).map((r, i) => (
                          <a
                            key={i}
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="resource-link"
                          >
                            <span className="resource-icon">{TYPE_ICON[r.type] || "🔗"}</span>
                            <span className="resource-title">{r.title}</span>
                            <span className="resource-type">{r.type}</span>
                            <span className="resource-arrow">→</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Career Recommendations */}
            {resume.careerRecommendations?.length > 0 && (
              <div className="career-section">
                <h2 className="section-title">🚀 Career Recommendations</h2>
                <div className="career-grid">
                  {resume.careerRecommendations.map((c, i) => (
                    <div key={i} className="career-card">
                      <div className="career-header">
                        <p className="career-role">{c.role}</p>
                        <span className="career-demand">{c.demandLevel}</span>
                      </div>
                      <p className="career-salary">{c.salaryRange}</p>
                      <p className="career-reason">{c.reason}</p>
                      {c.requiredUpskilling?.length > 0 && (
                        <div className="career-skills">
                          {c.requiredUpskilling.map((s, j) => (
                            <span key={j} className="skill-tag missing">{s}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}