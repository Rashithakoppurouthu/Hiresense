import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProfile, updateProfile } from "../services/api";
import "../Profile.css";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    headline: "",
    about: "",
    location: "",
    phone: "",
    linkedin: "",
    github: "",
    portfolio: "",
    targetRole: "",
    experienceLevel: "",
    password: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchProfile = async () => {
    try {
      const res = await getProfile();
      const profile = res.data.user;
      setUser(profile);
      setForm({
        name: profile.name || "",
        email: profile.email || "",
        headline: profile.headline || "",
        about: profile.about || "",
        location: profile.location || "",
        phone: profile.phone || "",
        linkedin: profile.linkedin || "",
        github: profile.github || "",
        portfolio: profile.portfolio || "",
        targetRole: profile.targetRole || "",
        experienceLevel: profile.experienceLevel || "",
        password: "",
      });
    } catch (err) {
      console.error(err);
      setError("Unable to load profile. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      const res = await updateProfile(payload);
      const updatedUser = res.data.user;
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setMessage("Profile saved successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const completenessFields = [
    "headline",
    "about",
    "location",
    "linkedin",
    "github",
    "portfolio",
    "targetRole",
    "experienceLevel",
  ];

  const completionCount = completenessFields.reduce(
    (count, key) => (form[key]?.trim() ? count + 1 : count),
    0
  );
  const completionPercent = Math.round((completionCount / completenessFields.length) * 100);

  if (loading) {
    return (
      <div className="profile-root">
        <aside className="profile-sidebar">
          <div className="dash-logo">
            <span>⚡</span> HireSense
          </div>
        </aside>
        <main className="profile-main">
          <div className="profile-loading">Loading profile…</div>
        </main>
      </div>
    );
  }

  return (
    <div className="profile-root">
      <aside className="profile-sidebar">
        <div className="dash-logo">
          <span>⚡</span> HireSense
        </div>
        <nav className="dash-nav">
          <Link to="/dashboard" className="dash-nav-item">🏠 Dashboard</Link>
          <Link to="/upload" className="dash-nav-item">📄 Upload Resume</Link>
          <Link to="/improve" className="dash-nav-item">✍️ Improve Resume</Link>
          <Link to="/roadmap" className="dash-nav-item">🗺️ Roadmap</Link>
          <Link to="/profile" className="dash-nav-item active">👤 Profile</Link>
        </nav>
      </aside>

      <main className="profile-main">
        <div className="profile-header">
          <div>
            <h1>Profile</h1>
            <p>Complete your career profile to improve resume suggestions and roadmap quality.</p>
          </div>
        </div>

        <div className="profile-grid">
          <div className="profile-card summary-card">
            <div className="profile-summary-top">
              <div>
                <p className="profile-label">Signed in as</p>
                <h2>{user.name}</h2>
                <p className="profile-meta">{user.email}</p>
              </div>
              <div className="profile-badge">{completionPercent}%</div>
            </div>

            <div className="profile-pill-grid">
              <div className="profile-pill">
                <p>Resumes analyzed</p>
                <strong>{(user.resumes || []).length}</strong>
              </div>
              <div className="profile-pill">
                <p>Preferred role</p>
                <strong>{user.targetRole || "Add a target role"}</strong>
              </div>
              <div className="profile-pill">
                <p>Experience level</p>
                <strong>{user.experienceLevel || "Not set"}</strong>
              </div>
            </div>

            <div className="profile-summary-block">
              <p className="profile-label">Career headline</p>
              <p>{user.headline || "Tell us your current career focus or title."}</p>
            </div>
            <div className="profile-summary-block">
              <p className="profile-label">About</p>
              <p>{user.about || "Add a short summary of your skills, goals, and achievements."}</p>
            </div>
          </div>

          <div className="profile-card form-card">
            <div className="profile-form-header">
              <h2>Update profile</h2>
              <p>Use these fields to improve your resume analysis and AI recommendations.</p>
            </div>

            <form className="profile-form" onSubmit={handleSave}>
              <div className="form-row">
                <label>Name</label>
                <input value={form.name} onChange={(e) => handleChange("name", e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Headline</label>
                <input value={form.headline} onChange={(e) => handleChange("headline", e.target.value)} placeholder="e.g. Product-focused Data Scientist" />
              </div>
              <div className="form-row">
                <label>About</label>
                <textarea value={form.about} onChange={(e) => handleChange("about", e.target.value)} rows={4} placeholder="Add a short career summary." />
              </div>
              <div className="form-grid-two">
                <div className="form-row">
                  <label>LinkedIn</label>
                  <input value={form.linkedin} onChange={(e) => handleChange("linkedin", e.target.value)} placeholder="https://linkedin.com/in/username" />
                </div>
                <div className="form-row">
                  <label>GitHub</label>
                  <input value={form.github} onChange={(e) => handleChange("github", e.target.value)} placeholder="https://github.com/username" />
                </div>
              </div>
              <div className="form-grid-two">
                <div className="form-row">
                  <label>Portfolio</label>
                  <input value={form.portfolio} onChange={(e) => handleChange("portfolio", e.target.value)} placeholder="https://yourportfolio.com" />
                </div>
                <div className="form-row">
                  <label>Location</label>
                  <input value={form.location} onChange={(e) => handleChange("location", e.target.value)} placeholder="City, Country" />
                </div>
              </div>
              <div className="form-grid-two">
                <div className="form-row">
                  <label>Target role</label>
                  <input value={form.targetRole} onChange={(e) => handleChange("targetRole", e.target.value)} placeholder="e.g. Backend Engineer" />
                </div>
                <div className="form-row">
                  <label>Experience level</label>
                  <select value={form.experienceLevel} onChange={(e) => handleChange("experienceLevel", e.target.value)}>
                    <option value="">Select experience</option>
                    <option value="Intern">Intern</option>
                    <option value="Junior">Junior</option>
                    <option value="Mid">Mid</option>
                    <option value="Senior">Senior</option>
                    <option value="Lead">Lead</option>
                  </select>
                </div>
              </div>
              <div className="form-grid-two">
                <div className="form-row">
                  <label>Phone</label>
                  <input value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} placeholder="+1 234 567 890" />
                </div>
                <div className="form-row">
                  <label>Password</label>
                  <input type="password" value={form.password} onChange={(e) => handleChange("password", e.target.value)} placeholder="Leave blank to keep current" />
                </div>
              </div>

              {message && <div className="profile-success">{message}</div>}
              {error && <div className="profile-error">{error}</div>}
              <button type="submit" className="profile-save-btn" disabled={saving}>
                {saving ? "Saving…" : "Save profile"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
