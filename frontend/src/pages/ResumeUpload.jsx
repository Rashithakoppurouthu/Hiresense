import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { uploadResume } from "../services/api";
import "../ResumeUpload.css";

export default function ResumeUpload () {
  const [file, setFile]         = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [result, setResult]     = useState(null);
  const [activeSection, setActiveSection] = useState("ats");
  const fileRef = useRef();
  const navigate = useNavigate();

  const handleFile = (f) => {
    if (!f) return;
    if (f.type !== "application/pdf") {
      setError("Only PDF files are supported.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("File must be under 5MB.");
      return;
    }
    setError("");
    setFile(f);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!file) { setError("Please select a PDF file."); return; }
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("resume", file);
      const res = await uploadResume(formData);
      setResult(res.data.data);
      setActiveSection("ats");
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = (score) => {
    if (score >= 75) return "#00c896";
    if (score >= 50) return "#f5a623";
    return "#e05c5c";
  };

  // ── Result view ──────────────────────────────
  if (result) {
    return (
      <div className="upload-root">
        <aside className="upload-sidebar">
          <div className="dash-logo">
            <span>⚡</span> HireSense
          </div>
          <nav className="dash-nav">
            <Link to="/dashboard" className="dash-nav-item">🏠 Dashboard</Link>
            <Link to="/upload"    className="dash-nav-item active">📄 Upload Resume</Link>
            <Link to="/improve"   className="dash-nav-item">✍️ Improve Resume</Link>
            <Link to="/roadmap"   className="dash-nav-item">🗺️ Roadmap</Link>
            <Link to="/profile"   className="dash-nav-item">👤 Profile</Link>
          </nav>
        </aside>

        <main className="upload-main">
          <div className="result-header">
            <h1>Analysis Complete ✅</h1>
            <p className="result-filename">{result.fileName}</p>
          </div>

          <div className="section-tabs">
            {[
              { id: "ats", label: "ATS Score" },
              { id: "roles", label: "Predicted Roles" },
              { id: "skills", label: "Skills" },
              { id: "gap", label: "Skill Gap" },
              { id: "quality", label: "Resume Quality" },
            ].map((section) => (
              <button
                key={section.id}
                type="button"
                className={`section-tab ${activeSection === section.id ? "active" : ""}`}
                onClick={() => setActiveSection(section.id)}
              >
                {section.label}
              </button>
            ))}
          </div>

          <div className="section-content">
            {activeSection === "ats" && (
              <div className="result-card ats-card">
                <p className="result-card-title">ATS Score</p>
                <div className="ats-circle" style={{ "--ats-color": scoreColor(result.atsScore) }}>
                  <span>{result.atsScore}</span>
                  <small>/ 100</small>
                </div>
                <div className="ats-breakdown">
                  {Object.entries(result.atsBreakdown || {}).map(([key, val]) => (
                    <div key={key} className="ats-row">
                      <span>{key.replace(/Score$/, "").replace(/([A-Z])/g, " $1")}</span>
                      <div className="ats-bar-wrap">
                        <div className="ats-bar" style={{ width: `${val}%`, background: scoreColor(val) }} />
                      </div>
                      <span>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === "roles" && (
              <div className="result-card">
                <p className="result-card-title">🎯 Predicted Roles</p>
                {(result.predictedRoles || []).map((r, i) => (
                  <div key={i} className="role-row">
                    <span className="role-name">{r.role}</span>
                    <div className="role-bar-wrap">
                      <div className="role-bar" style={{ width: `${r.confidence}%` }} />
                    </div>
                    <span className="role-pct">{r.confidence}%</span>
                  </div>
                ))}
              </div>
            )}

            {activeSection === "skills" && (
              <div className="result-card">
                <p className="result-card-title">🛠️ Extracted Skills</p>
                <div className="skill-tags">
                  {(result.extractedSkills || []).map((s, i) => (
                    <span key={i} className="skill-tag present">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {activeSection === "gap" && (
              <div className="result-card">
                <p className="result-card-title">📉 Skill Gap — {result.skillGapAnalysis?.targetRole}</p>
                <p className="gap-score-label">
                  Gap Score: <strong style={{ color: scoreColor(100 - result.skillGapAnalysis?.gapScore) }}>{result.skillGapAnalysis?.gapScore}%</strong>
                </p>
                <p className="gap-sub">Missing Skills</p>
                <div className="skill-tags">
                  {(result.skillGapAnalysis?.missingSkills || []).map((s, i) => (
                    <span key={i} className="skill-tag missing">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {activeSection === "quality" && (
              <div className="result-card wide-card">
                <p className="result-card-title">📋 Resume Quality — {result.qualityFeedback?.overallScore || "N/A"}/100</p>
                {result.qualityFeedback ? (
                  <>
                    <div className="quality-grid">
                      {Object.entries(result.qualityFeedback.sections || {}).map(([sec, data]) => (
                        <div key={sec} className="quality-item">
                          <div className="quality-header">
                            <span className="quality-sec">{sec}</span>
                            <span className="quality-score" style={{ color: scoreColor(data.score) }}>{data.score}</span>
                          </div>
                          <p className="quality-feedback">{data.feedback}</p>
                        </div>
                      ))}
                    </div>
                    {result.qualityFeedback.suggestions?.length > 0 && (
                      <>
                        <p className="gap-sub" style={{ marginTop: "1rem" }}>💡 Suggestions</p>
                        <ul className="suggestion-list">
                          {result.qualityFeedback.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </>
                    )}
                  </>
                ) : (
                  <p className="quality-feedback">No resume quality details are available.</p>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="result-actions">
            <Link to={`/roadmap/${result.resumeId}`} className="btn-primary">
              View Learning Roadmap →
            </Link>
            <button className="btn-secondary" onClick={() => { setResult(null); setFile(null); }}>
              Upload Another
            </button>
            <Link to="/dashboard" className="btn-secondary">
              Go to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Upload view ──────────────────────────────
  return (
    <div className="upload-root">
      <aside className="upload-sidebar">
        <div className="dash-logo">
          <span>⚡</span> HireSense
        </div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="dash-nav-item">🏠 Dashboard</Link>
          <Link to="/upload"    className="dash-nav-item active">📄 Upload Resume</Link>
          <Link to="/roadmap"   className="dash-nav-item">🗺️ Roadmap</Link>
          <Link to="/profile"   className="dash-nav-item">👤 Profile</Link>
        </nav>
      </aside>

      <main className="upload-main">
        <h1 className="upload-title">Upload Your Resume</h1>
        <p className="upload-sub">Get instant ATS score, skill analysis, and personalized roadmap</p>

        {/* Drop zone */}
        <div
          className={`drop-zone ${dragging ? "drag-over" : ""} ${file ? "has-file" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          {file ? (
            <>
              <span className="drop-icon">✅</span>
              <p className="drop-filename">{file.name}</p>
              <p className="drop-hint">Click to change file</p>
            </>
          ) : (
            <>
              <span className="drop-icon">📂</span>
              <p className="drop-text">Drag & drop your PDF here</p>
              <p className="drop-hint">or click to browse — PDF only, max 5MB</p>
            </>
          )}
        </div>

        {error && <p className="upload-error">{error}</p>}

        <button
          className="upload-btn"
          onClick={handleSubmit}
          disabled={loading || !file}
        >
          {loading ? (
            <span className="btn-loading">
              <span className="btn-spinner" /> Analyzing…
            </span>
          ) : "Analyze Resume"}
        </button>

        {loading && (
          <div className="upload-progress">
            <p>🔍 Extracting skills…</p>
            <p>🤖 Predicting roles…</p>
            <p>📊 Calculating ATS score…</p>
            <p>🗺️ Building your roadmap…</p>
          </div>
        )}
      </main>
    </div>
  );
}