import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save, LockKeyhole } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import { Notice } from "../components/Ui";

export default function Settings() {
  const { user, setUser, options } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    bio: user.bio,
    location: user.location,
    level: user.level,
    skills: user.skills.join(", "),
  });
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const skills = form.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);
      const { data } = await api.patch("/users/me", { ...form, skills });
      setUser(data.user);
      setMessage("Profile updated.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function changePassword(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (passwords.newPassword !== passwords.confirm)
      return setPasswordError("The new passwords do not match.");
    setBusy(true);
    try {
      const { data } = await api.patch("/auth/password", passwords);
      setPasswordMessage(data.message);
      setPasswords({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      setPasswordError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="settings-page">
      <Link className="back-link" to={`/creators/${user._id}`}>
        <ArrowLeft size={16} />
        Back to your profile
      </Link>
      <div className="page-heading">
        
        <h1>Account settings</h1>
        <p>Tell people a little about yourself and what you love to learn.</p>
      </div>
      <section className="panel">
        <h2>Your profile</h2>
        <p className="muted">
          @{user.username} · {user.email}
        </p>
        <form onSubmit={save}>
          <Notice>{error}</Notice>
          <Notice success>{message}</Notice>
          <label>
            Full name
            <input
              required
              minLength={2}
              maxLength={60}
              value={form.name}
              onChange={(e) =>
                setForm((old) => ({ ...old, name: e.target.value }))
              }
            />
          </label>
          <label>
            Bio
            <textarea
              rows={4}
              maxLength={500}
              value={form.bio}
              onChange={(e) =>
                setForm((old) => ({ ...old, bio: e.target.value }))
              }
              placeholder="What do you enjoy making, learning, or sharing?"
            />
          </label>
          <div className="form-grid">
            <label>
              Location <span className="optional">(optional)</span>
              <input
                maxLength={60}
                value={form.location}
                onChange={(e) =>
                  setForm((old) => ({ ...old, location: e.target.value }))
                }
                placeholder="City or country"
              />
            </label>
            <label>
              Experience level
              <select
                value={form.level}
                onChange={(e) =>
                  setForm((old) => ({ ...old, level: e.target.value }))
                }
              >
                {options.levels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="field-note">
            Your level is self-selected. It is separate from an administrator’s
            profile verification.
          </p>
          <label>
            Skills and interests
            <input
              maxLength={190}
              value={form.skills}
              onChange={(e) =>
                setForm((old) => ({ ...old, skills: e.target.value }))
              }
              placeholder="web development, guitar, sketching"
            />
            <small>
              Up to 6 skills, separated by commas. Up to 30 characters per
              skill.
            </small>
          </label>
          <button className="button button-primary" disabled={busy}>
            <Save size={16} />
            {busy ? "Please wait…" : "Save profile"}
          </button>
        </form>
      </section>
      <section className="panel">
        <h2>
          <LockKeyhole size={20} />
          Change password
        </h2>
        <form onSubmit={changePassword}>
          <Notice>{passwordError}</Notice>
          <Notice success>{passwordMessage}</Notice>
          {[
            ["currentPassword", "Current password", "current-password"],
            ["newPassword", "New password", "new-password"],
            ["confirm", "Confirm new password", "new-password"],
          ].map(([key, label, autocomplete]) => (
            <label key={key}>
              {label}
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete={autocomplete}
                value={passwords[key]}
                onChange={(e) =>
                  setPasswords((old) => ({ ...old, [key]: e.target.value }))
                }
              />
            </label>
          ))}
          <p className="field-note">
            At least 8 characters and at most 72 UTF-8 bytes. Changing your
            password signs out your other sessions.
          </p>
          <button className="button button-ghost" disabled={busy}>
            {busy ? "Please wait…" : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}
