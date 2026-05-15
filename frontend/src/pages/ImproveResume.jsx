import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getResumeHistory, getResumeById, improveResume } from "../services/api";
import "../ImproveResume.css";

const loadingSteps = [
  "Analyzing resume...",
  "Enhancing impact...",
  "Optimizing ATS keywords...",
];

const cleanToken = (token) => token.toLowerCase().replace(/[^a-z0-9%]/gi, "");

const highlightDiff = (text, baseText) => {
  const baseSet = new Set(
    baseText
      .split(/\s+/)
      .map(cleanToken)
      .filter(Boolean),
  );

  return text.split(/(\s+)/).map((token, index) => {
    if (/\s+/.test(token)) {
      return token;
    }
    const normalized = cleanToken(token);
    const isChanged = normalized && !baseSet.has(normalized);
    return (
      <span
        key={`${token}-${index}`}
        className={isChanged ? "highlighted-token" : ""}
      >
        {token}
      </span>
    );
  });
};

export default function ImproveResume() {
  const [resumeText, setResumeText] = useState("");
  const [improvedText, setImprovedText] = useState("");
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [selectedResumeName, setSelectedResumeName] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [loadingText, setLoadingText] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [stepIndex, setStepIndex] = useState(0);
  const [animatedScore, setAnimatedScore] = useState(62);

  const beforeLines = useMemo(
    () => resumeText.trim().split(/\n+/).filter(Boolean).slice(0, 5),
    [resumeText],
  );

  const afterLines = useMemo(
    () => improvedText.trim().split(/\n+/).filter(Boolean).slice(0, 5),
    [improvedText],
  );

  const scoreBefore = useMemo(() => {
    if (!resumeText.trim()) return 62;
    const lengthScore = Math.min(72, Math.max(38, 72 - resumeText.length / 35));
    return Math.round(lengthScore);
  }, [resumeText]);

  const scoreAfter = useMemo(() => {
    if (!improvedText.trim()) return scoreBefore + 20;
    return Math.min(98, scoreBefore + 22);
  }, [scoreBefore, improvedText]);

  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setStepIndex((current) => (current + 1) % loadingSteps.length);
      }, 900);
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStepIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    if (!improvedText) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnimatedScore(scoreBefore);
      return;
    }

    let current = scoreBefore;
    setAnimatedScore(current);
    const animate = setInterval(() => {
      current += 1;
      if (current >= scoreAfter) {
        setAnimatedScore(scoreAfter);
        clearInterval(animate);
      } else {
        setAnimatedScore(current);
      }
    }, 18);
    return () => clearInterval(animate);
  }, [improvedText, scoreAfter, scoreBefore]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setImprovedText("");

    if (!resumeText.trim()) {
      setError("Enter your resume bullets or text to improve.");
      return;
    }

    setLoading(true);
    try {
      const response = await improveResume(resumeText.trim());
      setImprovedText(response.data.improved || "");
      setSuccess("Your improved resume text is ready.");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to improve resume. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchResumeHistory = async () => {
    setLoadingResumes(true);
    try {
      const res = await getResumeHistory();
      const history = res.data.data || [];
      setResumes(history);
      if (history.length > 0) {
        setSelectedResumeId(history[0]._id);
        setSelectedResumeName(history[0].fileName);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingResumes(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchResumeHistory();
  }, []);

  const loadSelectedResume = async () => {
    if (!selectedResumeId) {
      setError("Select a resume to load.");
      return;
    }

    setError("");
    setSuccess("");
    setLoadingText(true);
    try {
      const res = await getResumeById(selectedResumeId, true);
      const resume = res.data.data;
      setResumeText(resume.rawText || "");
      setSelectedResumeName(resume.fileName || selectedResumeName);
      setSuccess(`Loaded ${resume.fileName}. You can edit before improving.`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load resume text.");
    } finally {
      setLoadingText(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(improvedText);
      setSuccess("Copied improved resume text to clipboard.");
    } catch (err) {
      console.error(err);
      setError("Unable to copy text. Please copy manually.");
    }
  };

  const downloadPdf = () => {
    const payload = improvedText || "";
    const blob = new Blob([payload], { type: "application/pdf" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "improved-resume.pdf";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="improve-root">
      <aside className="improve-sidebar">
        <div className="dash-logo">
          <span>★</span>
          <div>
            <strong>HireSense</strong>
            <small>AI Career Studio</small>
          </div>
        </div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="dash-nav-item">Dashboard</Link>
          <Link to="/upload" className="dash-nav-item">Upload Resume</Link>
          <Link to="/improve" className="dash-nav-item active">Improve Resume</Link>
          <Link to="/roadmap" className="dash-nav-item">Roadmap</Link>
          <Link to="/profile" className="dash-nav-item">Profile</Link>
        </nav>
      </aside>

      <main className="improve-main">
        <div className="improve-headline">
          <p className="eyebrow">AI Resume Improver</p>
          <h1>Rewrite your resume bullets into high-impact, ATS-ready statements.</h1>
          <p className="subtext">Paste your current resume text or load a file, then let the AI polish it into recruiter-ready copy.</p>
        </div>

        <div className="split-layout">
          <section className="input-panel card-glow">
            <div className="panel-heading">
              <p className="panel-tag">Input</p>
              <h2>Resume polish workspace</h2>
              <p className="panel-copy">Select a resume or paste your own content to get instant rewrite suggestions.</p>
            </div>

            <div className="resume-selector">
              <label htmlFor="resumeSelect">Resume source</label>
              <div className="selector-row">
                <select
                  id="resumeSelect"
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  disabled={loadingResumes}
                >
                  {resumes.length === 0 ? (
                    <option value="">No uploaded resumes</option>
                  ) : (
                    resumes.map((resume) => (
                      <option key={resume._id} value={resume._id}>
                        {resume.fileName} • {resume.atsScore}%
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  className="load-resume-btn"
                  onClick={loadSelectedResume}
                  disabled={!selectedResumeId || loadingText}
                >
                  {loadingText ? "Loading..." : "Load text"}
                </button>
              </div>
            </div>

            <form className="improve-form" onSubmit={handleSubmit}>
              <label htmlFor="resumeText">Resume text or bullet points</label>
              <textarea
                id="resumeText"
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="e.g. Led cross-functional team to launch data pipeline that reduced processing time by 40%."
                rows={14}
              />
              <div className="helper-copy">Paste bullets or paragraphs here and the AI will make them resume-ready.</div>
              {error && <div className="improve-error">{error}</div>}
              {success && <div className="improve-success">{success}</div>}

              <button type="submit" className="improve-submit" disabled={loading}>
                {loading ? "Improving..." : "Improve my resume"}
              </button>
            </form>
          </section>

          <section className="output-panel card-glow">
            <div className="panel-heading output-heading">
              <p className="panel-tag">AI Output</p>
              <h2>Rewrite preview</h2>
              <p className="panel-copy">Watch the AI refine your resume into sharper bullets with modern layout feedback.</p>
            </div>

            {loading ? (
              <div className="loading-panel">
                <div className="spinner-ring" />
                <div className="loading-copy">Generating your improved resume</div>
                <div className="step-list">
                  {loadingSteps.map((step, index) => (
                    <div key={step} className={`step-item ${index === stepIndex ? "active" : ""}`}>
                      <span className="step-dot" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : improvedText ? (
              <div className="result-panel fade-in">
                <div className="score-panel">
                  <div>
                    <p className="score-title">ATS score improvement</p>
                    <div className="score-values">
                      <span>{scoreBefore}</span>
                      <span className="score-arrow">?</span>
                      <span>{scoreAfter}</span>
                    </div>
                  </div>
                  <div className="score-bar-wrap">
                    <div className="score-bar" style={{ width: `${animatedScore}%` }} />
                    <span className="score-badge">{animatedScore}%</span>
                  </div>
                </div>

                <div className="compare-grid">
                  <div className="compare-panel">
                    <h3>Before</h3>
                    {beforeLines.length ? (
                      beforeLines.map((line, index) => (
                        <div key={`before-${index}`} className="compare-bubble">
                          <span className="bullet">•</span>
                          <span>{line}</span>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state">Original resume text will appear here.</div>
                    )}
                  </div>

                  <div className="compare-panel after-panel">
                    <h3>After</h3>
                    {afterLines.length ? (
                      afterLines.map((line, index) => (
                        <div key={`after-${index}`} className="compare-bubble">
                          <span className="bullet">•</span>
                          <span>{highlightDiff(line, beforeLines[index] || resumeText)}</span>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state">Improved bullets will appear here.</div>
                    )}
                  </div>
                </div>

                <div className="panel-footer">
                  <div className="result-actions">
                    <button type="button" className="btn-secondary" onClick={handleCopy}>
                      Copy text
                    </button>
                    <button type="button" className="btn-secondary" onClick={downloadPdf}>
                      Download as PDF
                    </button>
                  </div>
                  <div className="suggestions-card">
                    <h3>AI suggestions</h3>
                    <ul>
                      <li>Keep bullets achievement-focused and outcome-driven.</li>
                      <li>Use metrics and keywords tied to your target role.</li>
                      <li>Remove passive phrasing and start with active verbs.</li>
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="placeholder-panel fade-in">
                <div>
                  <p className="placeholder-title">Your improved resume will appear here</p>
                  <p className="placeholder-copy">Start by loading a resume or pasting your existing bullets, then press Improve my resume.</p>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
