import InstallApp from "../components/InstallApp";
import React, { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  MessageSquareText,
  Sparkles,
  Video,
} from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import { LogoMark, Notice } from "../components/Ui";

function resolveDestination(loggedInUser, from) {
  if (
    typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//") &&
    from !== "/" &&
    !/^\/(login|signup)/.test(from)
  ) {
    return from;
  }
  return loggedInUser?.role === "admin" ? "/admin" : "/";
}

export default function Auth({ signup = false }) {
  const { user, authenticate } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const from = location.state?.from;

  if (user) return <Navigate to={resolveDestination(user, from)} replace />;

  function change(event) {
    setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (signup && form.password !== form.confirm)
      return setError("The two passwords do not match.");
    setBusy(true);
    try {
      const { data } = await api.post(
        signup ? "/auth/signup" : "/auth/login",
        form,
      );
      await authenticate(data.user);
      navigate(resolveDestination(data.user, from), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-layout">
        <aside className="auth-art" aria-label="SkillPulse overview">
          <div className="auth-brand-row">
            <div className="auth-brand">
              <LogoMark size={34} />
              <span className="logo-word">
                Skill<span className="logo-light">Pulse</span>
              </span>
            </div>
            <span className="auth-badge">
              <Lock size={12} />
              Members only
            </span>
          </div>

          <div className="auth-art-copy">
            <h2>Learn in short bursts. Share what works.</h2>
            <p>
              Sign in to explore creator notes, 69-second skill demonstrations,
              and constructive peer feedback.
            </p>
          </div>

          <div className="pulse-bars" aria-hidden="true">
            <i style={{ height: "18%" }} />
            <i style={{ height: "28%" }} />
            <i style={{ height: "48%" }} />
            <i style={{ height: "68%" }} />
            <i style={{ height: "88%" }} />
            <i style={{ height: "100%" }} />
            <i style={{ height: "84%" }} />
            <i style={{ height: "62%" }} />
            <i style={{ height: "42%" }} />
            <i style={{ height: "26%" }} />
            <i style={{ height: "16%" }} />
            <i style={{ height: "28%" }} />
            <i style={{ height: "44%" }} />
            <i style={{ height: "60%" }} />
            <i style={{ height: "74%" }} />
            <i style={{ height: "56%" }} />
            <i style={{ height: "38%" }} />
            <i style={{ height: "24%" }} />
            <i style={{ height: "16%" }} />
          </div>

          <ul className="auth-highlights">
            <li>
              <Video size={16} />
              <span>Short video demos &amp; practical skill notes</span>
            </li>
            <li>
              <MessageSquareText size={16} />
              <span>Focused discussions &amp; peer creator reviews</span>
            </li>
            <li>
              <Sparkles size={16} />
              <span>Personal saved library across all topics</span>
            </li>
          </ul>
        </aside>

        <section className="auth-form">
          <div className="auth-mobile-brand">
            <LogoMark size={30} />
            <span className="logo-word">
              Skill<span className="logo-light">Pulse</span>
            </span>
          </div>

          <nav className="auth-tabs" aria-label="Authentication mode">
            <Link
              to="/login"
              state={location.state}
              className={!signup ? "active" : ""}
              aria-current={!signup ? "page" : undefined}
            >
              Log in
            </Link>
            <Link
              to="/signup"
              state={location.state}
              className={signup ? "active" : ""}
              aria-current={signup ? "page" : undefined}
            >
              Create account
            </Link>
          </nav>

          <div className="auth-heading">
            <h1>{signup ? "Join SkillPulse" : "Welcome back"}</h1>
            <p>
              {signup
                ? "Create your creator profile to access the community feed."
                : "Sign in to access your skill feed, saved posts, and profile."}
            </p>
          </div>

          <form onSubmit={submit}>
            <Notice>{error}</Notice>
            {signup && (
              <>
                <label>
                  Full name
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={60}
                    value={form.name}
                    onChange={change}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Username
                  <input
                    name="username"
                    autoComplete="username"
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[a-z0-9_]+"
                    value={form.username}
                    onChange={change}
                    placeholder="your_username"
                  />
                  <small>3–24 lowercase letters, numbers or underscores.</small>
                </label>
              </>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={form.email}
                onChange={change}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <div className="password-input">
                <input
                  name="password"
                  type={show ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={8}
                  maxLength={72}
                  value={form.password}
                  onChange={change}
                  placeholder={
                    signup ? "Create a strong password" : "Your password"
                  }
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow((v) => !v)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {signup && (
                <small>At least 8 characters; maximum 72 UTF-8 bytes.</small>
              )}
            </label>
            {signup && (
              <label>
                Confirm password
                <input
                  name="confirm"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={form.confirm}
                  onChange={change}
                  placeholder="Re-enter your password"
                />
              </label>
            )}
            <button
              className="button button-primary button-wide"
              disabled={busy}
            >
              {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
              <ArrowRight size={17} />
            </button>
          </form>

          <InstallApp />
          <p className="auth-switch">
            {signup ? "Already part of the community?" : "New to SkillPulse?"}{" "}
            <Link to={signup ? "/login" : "/signup"} state={location.state}>
              {signup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
