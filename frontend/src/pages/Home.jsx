import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { resumeAPI } from '../services/api';
import '../index.css';

// ─── Sub-components ────────────────────────────────────────────────────────────

function ATSRing({ score }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 70 ? '#00e5a0' : score >= 50 ? '#f59e0b' : '#ef4444';
  const grade = score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : 'D';

  return (
    <svg width="130" height="130" viewBox="0 0 130 130">
      <circle cx="65" cy="65" r={r} fill="none" stroke="#1f2535" strokeWidth="10" />
      <circle
        cx="65" cy="65" r={r} fill="none"
        stroke={color} strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 65 65)"
        style={{ transition: 'stroke-dashoffset 1.2s ease' }}
      />
      <text x="65" y="60" textAnchor="middle" fill="#e8eaf0" fontSize="28" fontWeight="700" fontFamily="'Space Mono',monospace">{score}</text>
      <text x="65" y="80" textAnchor="middle" fill="#7a809a" fontSize="12" fontFamily="'DM Sans',sans-serif">Grade {grade}</text>
    </svg>
  );
}

function SkillBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: 'var(--text)' }}>{label}</span>
        <span style={{ color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{value}%</span>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, color }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div className="label">{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'var(--mono)', color: color || 'var(--text)', margin: '4px 0' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{sub}</div>}
    </div>
  );
}

function ChatBubble({ from, text, isUser }) {
  return (
    <div style={{ marginBottom: 10, textAlign: isUser ? 'right' : 'left' }}>
      <div style={{ fontSize: 10, fontFamily: 'var(--mono)', color: isUser ? 'var(--accent2)' : 'var(--accent)', marginBottom: 4 }}>
        {from}
      </div>
      <div style={{
        display: 'inline-block', maxWidth: '85%', padding: '9px 13px',
        background: isUser ? 'rgba(108,99,255,.15)' : '#1f2535',
        border: `1px solid ${isUser ? 'rgba(108,99,255,.3)' : 'var(--border)'}`,
        borderRadius: 10, fontSize: 12, lineHeight: 1.6, color: 'var(--text)', textAlign: 'left',
      }}>
        {text}
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function Home() {
  const user     = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();

  // State
  const [file, setFile]           = useState(null);
  const [jdText, setJdText]       = useState('');
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [chatMessages, setChatMessages] = useState([
    { from: 'HIRESENSE AI', text: `Hey ${user.name?.split(' ')[0] || 'there'}! Upload your resume and I'll analyze it. Then ask me anything about your career! 🚀`, isUser: false }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [jdInput, setJdInput]     = useState('');
  const [jdLoading, setJdLoading] = useState(false);
  const [jdMatch, setJdMatch]     = useState(null);
  const fileRef = useRef();

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  // ── Upload ────────────────────────────────────────────────────────────────
  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await resumeAPI.upload(file, jdText);
      setResult(data);
      setActiveTab('overview');
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed — please try again');
    } finally {
      setLoading(false);
    }
  };

  // ── Chat ──────────────────────────────────────────────────────────────────
  const sendChat = async () => {
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatMessages(m => [...m, { from: 'YOU', text: msg, isUser: true }]);
    setChatInput('');
    setChatLoading(true);
    try {
      const { data } = await resumeAPI.chat({ message: msg, resumeId: result?.resumeId });
      setChatMessages(m => [...m, { from: 'HIRESENSE AI', text: data.reply, isUser: false }]);
    } catch {
      setChatMessages(m => [...m, { from: 'HIRESENSE AI', text: 'Sorry, I had trouble responding. Try again!', isUser: false }]);
    } finally {
      setChatLoading(false);
    }
  };

  // ── JD Match ─────────────────────────────────────────────────────────────
  const matchJD = async () => {
    if (!jdInput.trim() || !result?.resumeId) return;
    setJdLoading(true);
    try {
      const { data } = await resumeAPI.matchJD(result.resumeId, { jobDescription: jdInput });
      setJdMatch(data.match);
    } catch (err) {
      setError('JD matching failed');
    } finally {
      setJdLoading(false);
    }
  };

  // ── Radar chart data ──────────────────────────────────────────────────────
  const radarData = result ? [
    { subject: 'Skills',     A: result.ats.breakdown.skillMatch },
    { subject: 'Keywords',   A: result.ats.breakdown.keywordDensity },
    { subject: 'Experience', A: result.ats.breakdown.experienceYears },
    { subject: 'Impact',     A: result.ats.breakdown.quantifiedImpact },
    { subject: 'Format',     A: result.ats.breakdown.formatting },
    { subject: 'Education',  A: result.ats.breakdown.educationMatch },
  ] : [];

  const barColor = (v) => v >= 70 ? '#00e5a0' : v >= 45 ? '#f59e0b' : '#ef4444';

  const TABS = ['overview', 'skills', 'roadmap', 'jobs', 'chat'];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 16px 40px' }}>

      {/* ── Navbar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 0 24px', borderBottom: '1px solid var(--border)', marginBottom: 24 }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 18, fontWeight: 700, color: 'var(--accent)' }}>HIRESENSE AI</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>👋 {user.name}</span>
          {result?.resumeId && (
            <a
              href={resumeAPI.reportUrl(result.resumeId)}
              target="_blank" rel="noreferrer"
              className="btn btn-ghost"
              style={{ textDecoration: 'none', fontSize: 12 }}
            >
              ⬇ PDF Report
            </a>
          )}
          <button className="btn btn-ghost" onClick={logout} style={{ fontSize: 12 }}>Sign out</button>
        </div>
      </div>

      {/* ── Upload Panel ── */}
      <div className="card fade-up" style={{ marginBottom: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'end' }}>
          <div>
            <div className="label">Upload Resume (PDF)</div>
            <div
              onClick={() => fileRef.current.click()}
              style={{
                border: `2px dashed ${file ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 10, padding: '20px 16px', textAlign: 'center', cursor: 'pointer',
                color: file ? 'var(--accent)' : 'var(--muted)', fontSize: 13, transition: '0.2s',
              }}
            >
              {file ? `✓ ${file.name}` : '+ Click to upload PDF'}
            </div>
            <input ref={fileRef} type="file" accept=".pdf" style={{ display: 'none' }}
              onChange={e => setFile(e.target.files[0])} />
          </div>
          <div>
            <div className="label">Job Description (optional — improves accuracy)</div>
            <textarea
              rows={3}
              placeholder="Paste a job description here to get tailored ATS scoring and skill gap analysis..."
              value={jdText}
              onChange={e => setJdText(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={handleUpload} disabled={!file || loading}>
            {loading ? <span className="pulse">Analyzing...</span> : '✦ Analyze Resume'}
          </button>
          {error && <span style={{ color: '#f87171', fontSize: 13 }}>{error}</span>}
        </div>
      </div>

      {/* ── Results ── */}
      {result && (
        <div className="fade-up">

          {/* Tab Navigation */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
            {TABS.map(t => (
              <button key={t} className="btn" onClick={() => setActiveTab(t)}
                style={{
                  fontSize: 11, padding: '6px 14px',
                  background: activeTab === t ? 'rgba(108,99,255,.2)' : 'transparent',
                  color:      activeTab === t ? 'var(--accent)' : 'var(--muted)',
                  borderColor: activeTab === t ? 'rgba(108,99,255,.4)' : 'var(--border)',
                  fontFamily: 'var(--mono)',
                }}>
                {t.toUpperCase()}
              </button>
            ))}
          </div>

          {/* ── TAB: OVERVIEW ── */}
          {activeTab === 'overview' && (
            <div>
              {/* Stat cards row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
                <StatCard label="ATS Score" value={result.ats.total} sub={`Grade ${result.ats.grade} · Top ${100 - result.ats.total + 10}%`} color={result.ats.total >= 70 ? 'var(--accent2)' : result.ats.total >= 50 ? 'var(--warn)' : 'var(--danger)'} />
                <StatCard label="Quality Score" value={result.quality.score} sub={`Grade ${result.quality.grade}`} color="var(--accent)" />
                <StatCard label="Skill Match" value={`${result.gap.matchRate}%`} sub={`${result.gap.present.length} matched · ${result.gap.missing.length} missing`} color="var(--warn)" />
              </div>

              {/* ATS Ring + Radar */}
              <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 16, marginBottom: 20 }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <ATSRing score={result.ats.total} />
                  <div style={{ marginTop: 10, textAlign: 'center' }}>
                    <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 600 }}>Predicted Role</div>
                    <div style={{ fontSize: 12, color: 'var(--accent)', fontFamily: 'var(--mono)', marginTop: 3 }}>
                      {result.roles[0]?.role || 'Unknown'}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                      {result.roles[0]?.confidence}% confidence
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div className="section-title">ATS Score Breakdown</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#252a38" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#7a809a', fontSize: 11 }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar dataKey="A" stroke="#6c63ff" fill="#6c63ff" fillOpacity={0.25} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* ATS Breakdown Bars */}
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="section-title">Detailed Score Breakdown</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={radarData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <XAxis dataKey="subject" tick={{ fill: '#7a809a', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#7a809a', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#1a1e28', border: '1px solid #252a38', borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: '#e8eaf0' }}
                      itemStyle={{ color: '#7a809a' }}
                    />
                    <Bar dataKey="A" radius={[4, 4, 0, 0]}>
                      {radarData.map((entry, i) => (
                        <Cell key={i} fill={barColor(entry.A)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Quality Feedback */}
              <div className="card">
                <div className="section-title">Resume Quality Feedback</div>
                {result.quality.feedback.length === 0
                  ? <div style={{ color: 'var(--accent2)', fontSize: 13 }}>✓ Excellent! No major issues found.</div>
                  : result.quality.feedback.map((f, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
                      <span style={{
                        flexShrink: 0, fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: f.severity === 'error' ? 'rgba(239,68,68,.1)' : f.severity === 'warning' ? 'rgba(245,158,11,.1)' : 'rgba(108,99,255,.1)',
                        color:      f.severity === 'error' ? '#f87171' : f.severity === 'warning' ? 'var(--warn)' : 'var(--accent)',
                        border: `1px solid ${f.severity === 'error' ? 'rgba(239,68,68,.25)' : f.severity === 'warning' ? 'rgba(245,158,11,.25)' : 'rgba(108,99,255,.25)'}`,
                      }}>
                        {f.severity}
                      </span>
                      <span style={{ fontSize: 13, color: 'var(--text)' }}>{f.message}</span>
                    </div>
                  ))
                }

                {/* ATS Tips */}
                {result.ats.tips?.length > 0 && (
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                    <div className="label" style={{ marginBottom: 8 }}>ATS Tips</div>
                    {result.ats.tips.map((tip, i) => (
                      <div key={i} style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
                        → {tip}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── TAB: SKILLS ── */}
          {activeTab === 'skills' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="card">
                <div className="section-title">Your Detected Skills</div>
                <div>
                  {result.gap.resumeSkills.map((s, i) => (
                    <span key={i} className="pill pill-green">{s}</span>
                  ))}
                </div>
              </div>
              <div className="card">
                <div className="section-title">Missing Skills (Gap)</div>
                {result.gap.missing.length === 0
                  ? <div style={{ color: 'var(--accent2)', fontSize: 13 }}>✓ No gaps detected for this role!</div>
                  : result.gap.missing.map((s, i) => (
                    <span key={i} className="pill pill-red">{s}</span>
                  ))
                }
                {result.gap.quickWins?.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div className="label" style={{ marginBottom: 8 }}>⚡ Quick Wins (learn in ≤2 weeks)</div>
                    {result.gap.quickWins.map((s, i) => (
                      <span key={i} className="pill pill-yellow">{s}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Predicted Roles */}
              <div className="card" style={{ gridColumn: '1 / -1' }}>
                <div className="section-title">Predicted Job Roles</div>
                {result.roles.map((r, i) => (
                  <div key={i} style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <div>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{r.role}</span>
                        <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 10 }}>{r.avgSalary}</span>
                        <span className="pill pill-purple" style={{ marginLeft: 6 }}>{r.demand} demand</span>
                      </div>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--accent2)' }}>{r.confidence}%</span>
                    </div>
                    <SkillBar label="" value={r.confidence} color={i === 0 ? '#6c63ff' : '#3a4055'} />
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                      Matched: {r.matchedSkills.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB: ROADMAP ── */}
          {activeTab === 'roadmap' && (
            <div className="card">
              <div className="section-title">Personalized Learning Roadmap</div>
              {result.gap.roadmap.length === 0
                ? <div style={{ color: 'var(--accent2)', fontSize: 13 }}>✓ No gaps found — your profile matches the job requirements!</div>
                : result.gap.roadmap.map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: 14, marginBottom: 18, paddingBottom: 18,
                    borderBottom: i < result.gap.roadmap.length - 1 ? '1px solid var(--border)' : 'none',
                  }}>
                    {/* Number + priority dot */}
                    <div style={{
                      flexShrink: 0, width: 36, height: 36, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700,
                      background: item.priority === 'critical' ? 'rgba(239,68,68,.15)' : item.priority === 'high' ? 'rgba(245,158,11,.15)' : 'rgba(108,99,255,.15)',
                      color:      item.priority === 'critical' ? '#f87171' : item.priority === 'high' ? 'var(--warn)' : 'var(--accent)',
                      border: `1px solid ${item.priority === 'critical' ? 'rgba(239,68,68,.3)' : item.priority === 'high' ? 'rgba(245,158,11,.3)' : 'rgba(108,99,255,.3)'}`,
                    }}>{i + 1}</div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, textTransform: 'capitalize' }}>{item.skill}</span>
                        <span className="pill" style={{
                          background: item.priority === 'critical' ? 'rgba(239,68,68,.1)' : 'rgba(245,158,11,.1)',
                          color:      item.priority === 'critical' ? '#f87171' : 'var(--warn)',
                          borderColor: item.priority === 'critical' ? 'rgba(239,68,68,.25)' : 'rgba(245,158,11,.25)',
                          fontSize: 10, padding: '1px 7px',
                        }}>{item.priority}</span>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>⏱ ~{item.weeks} week{item.weeks > 1 ? 's' : ''}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>{item.reason}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {item.resources?.map((r, j) => (
                          <a key={j} href={r.url} target="_blank" rel="noreferrer"
                            style={{ fontSize: 11, color: 'var(--accent)', textDecoration: 'none', padding: '3px 10px', border: '1px solid rgba(108,99,255,.3)', borderRadius: 99, background: 'rgba(108,99,255,.08)' }}>
                            → {r.name}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              }
              {result.gap.totalWeeksToClose > 0 && (
                <div style={{ marginTop: 12, padding: '12px 16px', background: 'rgba(108,99,255,.08)', borderRadius: 8, border: '1px solid rgba(108,99,255,.2)', fontSize: 13, color: 'var(--accent)' }}>
                  ⏱ Estimated time to close all gaps: <strong>{result.gap.totalWeeksToClose} weeks</strong>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: JOBS (JD Matching) ── */}
          {activeTab === 'jobs' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="card">
                <div className="section-title">Match Against Job Description</div>
                <textarea
                  rows={8}
                  placeholder="Paste any job description here. We'll score your resume against it and show exactly what's missing..."
                  value={jdInput}
                  onChange={e => setJdInput(e.target.value)}
                  style={{ resize: 'vertical', marginBottom: 12 }}
                />
                <button className="btn btn-primary" onClick={matchJD} disabled={!jdInput.trim() || jdLoading} style={{ width: '100%' }}>
                  {jdLoading ? <span className="pulse">Matching...</span> : '⚡ Match Now'}
                </button>
              </div>

              <div className="card">
                <div className="section-title">Match Results</div>
                {!jdMatch
                  ? <div style={{ color: 'var(--muted)', fontSize: 13 }}>Paste a JD on the left to see your match score, present skills, and missing skills.</div>
                  : (
                    <div>
                      <div style={{ textAlign: 'center', marginBottom: 20 }}>
                        <div style={{ fontFamily: 'var(--mono)', fontSize: 42, fontWeight: 700, color: jdMatch.matchRate >= 70 ? 'var(--accent2)' : jdMatch.matchRate >= 50 ? 'var(--warn)' : 'var(--danger)' }}>
                          {jdMatch.matchRate}%
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>Skill Match Rate · ATS {jdMatch.atsScore}/100</div>
                      </div>

                      <div style={{ marginBottom: 12 }}>
                        <div className="label" style={{ marginBottom: 6 }}>You have</div>
                        {jdMatch.present.map((s, i) => <span key={i} className="pill pill-green">{s}</span>)}
                      </div>
                      <div>
                        <div className="label" style={{ marginBottom: 6 }}>Missing</div>
                        {jdMatch.missing.length === 0
                          ? <span style={{ color: 'var(--accent2)', fontSize: 13 }}>✓ No missing skills!</span>
                          : jdMatch.missing.map((s, i) => <span key={i} className="pill pill-red">{s}</span>)
                        }
                      </div>
                    </div>
                  )
                }
              </div>
            </div>
          )}

          {/* ── TAB: CHAT ── */}
          {activeTab === 'chat' && (
            <div className="card" style={{ maxWidth: 680 }}>
              <div className="section-title">AI Career Assistant</div>
              <div style={{ height: 360, overflowY: 'auto', marginBottom: 14, paddingRight: 4 }}>
                {chatMessages.map((m, i) => (
                  <ChatBubble key={i} from={m.from} text={m.text} isUser={m.isUser} />
                ))}
                {chatLoading && <ChatBubble from="HIRESENSE AI" text="Thinking..." isUser={false} />}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  placeholder="Ask about your career, skills, resume..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendChat()}
                  style={{ flex: 1 }}
                />
                <button className="btn btn-primary" onClick={sendChat} disabled={chatLoading}>Send</button>
              </div>
              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {['How do I improve my ATS score?', 'What skills should I learn first?', 'Which jobs should I target?'].map((q, i) => (
                  <button key={i} className="btn btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }}
                    onClick={() => { setChatInput(q); }}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!result && !loading && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📄</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>Upload your resume to get started</div>
          <div style={{ fontSize: 13 }}>Get ATS score, skill gap analysis, job match, learning roadmap & more</div>
        </div>
      )}
    </div>
  );
}