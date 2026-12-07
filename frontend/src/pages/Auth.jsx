import React, { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Sprout, Quote } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import { Notice } from "../components/Ui";

export default function Auth({ signup = false }) {
  const { user, setUser } = useAuth();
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
  const destination =
    typeof from === "string" &&
    from.startsWith("/") &&
    !from.startsWith("//") &&
    !/^\/(login|signup)/.test(from)
      ? from
      : "/";
  if (user) return <Navigate to={destination} replace />;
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
      setUser(data.user);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <div className="auth-art" aria-hidden="true"><div className="pulse-bars"><i style={{height: "16%"}} /><i style={{height: "24%"}} /><i style={{height: "46%"}} /><i style={{height: "66%"}} /><i style={{height: "86%"}} /><i style={{height: "100%"}} /><i style={{height: "85%"}} /><i style={{height: "64%"}} /><i style={{height: "43%"}} /><i style={{height: "24%"}} /><i style={{height: "14%"}} /><i style={{height: "25%"}} /><i style={{height: "41%"}} /><i style={{height: "57%"}} /><i style={{height: "71%"}} /><i style={{height: "56%"}} /><i style={{height: "38%"}} /><i style={{height: "24%"}} /><i style={{height: "15%"}} /></div></div>
      <section className="auth-form">
        
        <h1>{signup ? "Create an account" : "Log in"}</h1>
        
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
              />
            </label>
          )}
          <button className="button button-primary button-wide" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
            <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {signup ? "Already part of the community?" : "New to SkillPulse?"}{" "}
          <Link to={signup ? "/login" : "/signup"} state={location.state}>
            {signup ? "Log in" : "Create an account"}
          </Link>
        </p>
        <Link className="browse-link" to="/">
          Explore the community first
          <ArrowRight size={14} />
        </Link>
      </section>
    </div>
  );
}
