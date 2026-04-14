import { useMemo, useState } from "react";
import apiClient from "../services/apiClient";
import { useAuthStore } from "../store/authStore";

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const initialSkills = useMemo(() => (user?.skills || []).join(", "), [user]);
  const [form, setForm] = useState({
    name: user?.name || "",
    headline: user?.headline || "",
    bio: user?.bio || "",
    college: user?.college || "",
    githubUrl: user?.githubUrl || "",
    linkedinUrl: user?.linkedinUrl || "",
    skills: initialSkills
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const { data } = await apiClient.put("/auth/profile", {
        ...form,
        skills: form.skills
      });
      updateUser(data.data.user);
      setForm((prev) => ({ ...prev, skills: (data.data.user.skills || []).join(", ") }));
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page profile-page">
      <section className="glass-panel profile-card">
        <div className="profile-header-row">
          <div>
            <h2>Your Profile</h2>
            <p className="muted-text">Add your skills, bio, college, and public links to personalize your account.</p>
          </div>
          <div className="profile-summary-pill">{(user?.skills || []).length} skills listed</div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="inline-grid two-up">
            <input className="neon-input" value={form.name} onChange={(e) => handleChange("name", e.target.value)} placeholder="Full name" />
            <input className="neon-input" value={form.headline} onChange={(e) => handleChange("headline", e.target.value)} placeholder="Headline e.g. MERN Developer" />
          </div>

          <textarea className="neon-textarea" rows="5" value={form.bio} onChange={(e) => handleChange("bio", e.target.value)} placeholder="Short bio" />

          <div className="inline-grid two-up">
            <input className="neon-input" value={form.college} onChange={(e) => handleChange("college", e.target.value)} placeholder="College" />
            <input className="neon-input" value={form.skills} onChange={(e) => handleChange("skills", e.target.value)} placeholder="Skills separated by comma" />
          </div>

          <div className="inline-grid two-up">
            <input className="neon-input" value={form.githubUrl} onChange={(e) => handleChange("githubUrl", e.target.value)} placeholder="GitHub URL" />
            <input className="neon-input" value={form.linkedinUrl} onChange={(e) => handleChange("linkedinUrl", e.target.value)} placeholder="LinkedIn URL" />
          </div>

          {message && <div className="success-banner">{message}</div>}
          {error && <div className="error-banner">{error}</div>}

          <button className="neon-button" disabled={loading}>
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>
    </main>
  );
}
