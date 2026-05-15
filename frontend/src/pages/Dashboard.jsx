import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { getResumeHistory, deleteResume, getProfile } from "../services/api";
import "../Dashboard.css";

export default function Dashboard() {
  const [resumes, setResumes]   = useState([]);
  const [user, setUser]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [deleting, setDeleting] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { navigate("/login"); return; }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [histRes, profRes] = await Promise.all([
        getResumeHistory(),
        getProfile(),
      ]);
      setResumes(histRes.data.data || []);
      setUser(profRes.data.user || profRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this resume?")) return;
    setDeleting(id);
    try {
      await deleteResume(id);
      setResumes((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      alert("Failed to delete.");
    } finally {
      setDeleting(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const scoreColor = (score) => {
    if (score >= 75) return "#00c896";
    if (score >= 50) return "#f5a623";
    return "#e05c5c";
  };

  const scoreLabel = (score) => {
    if (score >= 75) return "Strong";
    if (score >= 50) return "Moderate";
    return "Needs Work";
  };

  if (loading) {
    return (
      <div className="dash-loading">
        <div className="dash-spinner" />
        <p>Loading your dashboard…</p>
      </div>
    );
  }

  return (
    <div className="dash-root">
      {/* Sidebar */}
      <aside className="dash-sidebar">
        <div className="dash-logo">
          <span className="dash-logo-icon">⚡</span>
          <span>HireSense</span>
        </div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="dash-nav-item active">
            <span>🏠</span> Dashboard
          </Link>
          <Link to="/upload" className="dash-nav-item">
            <span>📄</span> Upload Resume
          </Link>
          <Link to="/improve" className="dash-nav-item">
            <span>✍️</span> Improve Resume
          </Link>
          <Link to="/github" className="dash-nav-item">
            <span>🐙</span> GitHub Analyzer
          </Link>
          <Link to="/chat" className="dash-nav-item">
            <span>💬</span> AI Chat
          </Link>
          <Link to="/roadmap" className="dash-nav-item">
            <span>🗺️</span> Roadmap
          </Link>
          <Link to="/profile" className="dash-nav-item">
            <span>👤</span> Profile
          </Link>
        </nav>
        <button className="dash-logout" onClick={handleLogout}>
          <span>🚪</span> Logout
        </button>
      </aside>

      {/* Main */}
      <main className="dash-main">
        {/* Header */}
        <header className="dash-header">
          <div>
            <h1 className="dash-welcome">
              Welcome back, {user?.name?.split(" ")[0] || "there"} 👋
            </h1>
            <p className="dash-subtext">Here's your resume analysis overview</p>
          </div>
          <Link to="/upload" className="dash-upload-btn">
            + Upload New Resume
          </Link>
        </header>

        {/* Stats row */}
        <div className="dash-stats">
          <div className="dash-stat-card">
            <span className="dash-stat-icon">📋</span>
            <div>
              <p className="dash-stat-value">{resumes.length}</p>
              <p className="dash-stat-label">Resumes Analyzed</p>
            </div>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-icon">🎯</span>
            <div>
              <p className="dash-stat-value">
                {resumes.length > 0
                  ? Math.round(resumes.reduce((a, r) => a + (r.atsScore || 0), 0) / resumes.length)
                  : 0}%
              </p>
              <p className="dash-stat-label">Avg ATS Score</p>
            </div>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-icon">⭐</span>
            <div>
              <p className="dash-stat-value">
                {resumes.length > 0
                  ? Math.max(...resumes.map((r) => r.atsScore || 0))
                  : 0}%
              </p>
              <p className="dash-stat-label">Best Score</p>
            </div>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-icon">🏆</span>
            <div>
              <p className="dash-stat-value">
                {resumes[0]?.predictedRoles?.[0]?.role?.split(" ")[0] || "—"}
              </p>
              <p className="dash-stat-label">Top Role Match</p>
            </div>
          </div>
        </div>

        {/* Resume list */}
        <section className="dash-section">
          <h2 className="dash-section-title">Resume History</h2>

          {resumes.length === 0 ? (
            <div className="dash-empty">
              <p className="dash-empty-icon">📂</p>
              <p>No resumes yet. Upload your first one!</p>
              <Link to="/upload" className="dash-upload-btn" style={{ marginTop: "1rem" }}>
                Upload Resume
              </Link>
            </div>
          ) : (
            <div className="dash-resume-list">
              {resumes.map((resume) => (
                <div key={resume._id} className="dash-resume-card">
                  <div className="dash-resume-info">
                    <div className="dash-resume-icon">📄</div>
                    <div>
                      <p className="dash-resume-name">{resume.fileName}</p>
                      <p className="dash-resume-date">
                        {new Date(resume.createdAt).toLocaleDateString("en-US", {
                          year: "numeric", month: "short", day: "numeric",
                        })}
                      </p>
                      <p className="dash-resume-role">
                        {resume.predictedRoles?.[0]?.role || "Role not predicted"}
                      </p>
                    </div>
                  </div>

                  <div className="dash-resume-score-wrap">
                    <div
                      className="dash-score-ring"
                      style={{ "--score-color": scoreColor(resume.atsScore) }}
                    >
                      <span style={{ color: scoreColor(resume.atsScore) }}>
                        {resume.atsScore || 0}
                      </span>
                    </div>
                    <p className="dash-score-label" style={{ color: scoreColor(resume.atsScore) }}>
                      {scoreLabel(resume.atsScore)}
                    </p>
                  </div>

                  <div className="dash-resume-actions">
                    <Link to={`/roadmap/${resume._id}`} className="dash-action-btn view">
                      View Roadmap
                    </Link>
                    <button
                      className="dash-action-btn delete"
                      onClick={() => handleDelete(resume._id)}
                      disabled={deleting === resume._id}
                    >
                      {deleting === resume._id ? "…" : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}