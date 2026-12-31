import { useEffect, useState } from "react";
import { User, Mail, GraduationCap, Briefcase, Target, BookOpen, Save, Edit2 } from "lucide-react";
import api from "../services/api";
import "./Profile.css";

const Profile = () => {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    role: "",
    bio: "",
    interests: "",
    academicHistory: "",
    careerGoals: "",
    specialization: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/profile");
        const user = response.data.user;

        setProfile({
          name: user.name || "",
          email: user.email || "",
          role: user.role || "",
          bio: user.profile?.bio || "",
          interests: user.profile?.interests?.join(", ") || "",
          academicHistory: user.profile?.academicHistory?.join("\n") || "",
          careerGoals: user.profile?.careerGoals || "",
          specialization: user.profile?.specialization || "",
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.put("/users/profile", {
        bio: profile.bio,
        interests: profile.interests
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        academicHistory: profile.academicHistory
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        careerGoals: profile.careerGoals,
        specialization: profile.specialization,
      });

      const user = response.data.user;

      setProfile((previous) => ({
        ...previous,
        bio: user.profile?.bio || "",
        interests: user.profile?.interests?.join(", ") || "",
        academicHistory: user.profile?.academicHistory?.join("\n") || "",
        careerGoals: user.profile?.careerGoals || "",
        specialization: user.profile?.specialization || "",
      }));

      setMessage("Profile updated successfully!");
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="profile-loading">Loading profile...</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <p className="profile-eyebrow">ACCOUNT SETTINGS</p>
          <h1>My Profile</h1>
          <p className="profile-subtitle">
            Manage your personal information and academic details.
          </p>
        </div>

        {!isEditing && (
          <button
            className="profile-edit-btn"
            onClick={() => {
              setMessage("");
              setError("");
              setIsEditing(true);
            }}
          >
            <Edit2 size={17} />
            Edit Profile
          </button>
        )}
      </div>

      {message && <div className="profile-success">{message}</div>}
      {error && <div className="profile-error">{error}</div>}

      <div className="profile-content">
        <div className="profile-summary-card">
          <div className="profile-avatar">
            {profile.name.charAt(0).toUpperCase() || "U"}
          </div>

          <h2>{profile.name}</h2>
          <p>{profile.email}</p>

          <span className="profile-role">
            {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
          </span>

          <div className="profile-summary-divider" />

          <div className="profile-summary-info">
            <User size={17} />
            <span>{profile.name}</span>
          </div>

          <div className="profile-summary-info">
            <Mail size={17} />
            <span>{profile.email}</span>
          </div>
        </div>

        <form className="profile-form-card" onSubmit={handleSave}>
          <div className="profile-section-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Update your profile details below.</p>
            </div>
          </div>

          <div className="profile-fields">
            <div className="profile-field">
              <label>Full Name</label>
              <input value={profile.name} disabled />
            </div>

            <div className="profile-field">
              <label>Email Address</label>
              <input value={profile.email} disabled />
            </div>

            <div className="profile-field">
              <label>Role</label>
              <input value={profile.role} disabled />
            </div>

            <div className="profile-field">
              <label>Specialization</label>
              <div className="profile-input-icon">
                <Briefcase size={17} />
                <input
                  name="specialization"
                  value={profile.specialization}
                  onChange={handleChange}
                  placeholder="e.g. Web Development"
                  disabled={!isEditing}
                />
              </div>
            </div>

            <div className="profile-field profile-field-full">
              <label>Bio</label>
              <textarea
                name="bio"
                value={profile.bio}
                onChange={handleChange}
                placeholder="Tell us a little about yourself..."
                rows={4}
                disabled={!isEditing}
              />
            </div>

            <div className="profile-field profile-field-full">
              <label>
                <BookOpen size={16} />
                Interests
              </label>
              <textarea
                name="interests"
                value={profile.interests}
                onChange={handleChange}
                placeholder="e.g. AI, Web Development, Data Science"
                rows={3}
                disabled={!isEditing}
              />
              <small>Separate interests using commas.</small>
            </div>

            <div className="profile-field profile-field-full">
              <label>
                <GraduationCap size={17} />
                Academic History
              </label>
              <textarea
                name="academicHistory"
                value={profile.academicHistory}
                onChange={handleChange}
                placeholder={"Enter your academic history, one item per line"}
                rows={4}
                disabled={!isEditing}
              />
              <small>Enter each qualification on a new line.</small>
            </div>

            <div className="profile-field profile-field-full">
              <label>
                <Target size={17} />
                Career Goals
              </label>
              <textarea
                name="careerGoals"
                value={profile.careerGoals}
                onChange={handleChange}
                placeholder="Describe your future career goals..."
                rows={4}
                disabled={!isEditing}
              />
            </div>
          </div>

          {isEditing && (
            <div className="profile-form-actions">
              <button
                type="button"
                className="profile-cancel-btn"
                onClick={() => window.location.reload()}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="profile-save-btn"
                disabled={saving}
              >
                <Save size={17} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default Profile;