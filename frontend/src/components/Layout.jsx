import InstallApp from "./InstallApp";
import React, { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Compass,
  Users,
  Bookmark,
  Plus,
  ShieldCheck,
  LogOut,
  UserRound,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { Logo, Avatar, Notice } from "./Ui";
import { errorMessage } from "../api/client";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (!user) return null;
  const links = (
    <>
      <NavLink to="/" end>
        <Compass size={19} />
        <span>Explore</span>
      </NavLink>
      <NavLink to="/creators">
        <Users size={19} />
        <span>Creators</span>
      </NavLink>
      {user && (
        <NavLink to="/saved">
          <Bookmark size={19} />
          <span>Saved</span>
        </NavLink>
      )}
    </>
  );
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="header">
        <div className="header-inner">
          <Logo />
          <nav className="top-nav" aria-label="Main navigation">
            {links}
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                <Link
                  className="button button-primary share-button"
                  to="/create"
                >
                  <Plus size={17} />
                  <span>Share a skill</span>
                </Link>
                <details className="account-menu">
                  <summary aria-label="Account menu">
                    <Avatar user={user} />
                  </summary>
                  <div className="dropdown">
                    <strong>{user.name}</strong>
                    <span className="muted">@{user.username}</span>
                    <Link to={`/creators/${user._id}`}>
                      <UserRound size={16} />
                      My profile
                    </Link>
                    <Link to="/settings">Edit profile & password</Link>
                    {user.role === "admin" && (
                      <Link to="/admin">
                        <ShieldCheck size={16} />
                        Administration
                      </Link>
                    )}
                    <InstallApp />
                    <button onClick={signOut} disabled={busy}>
                      <LogOut size={16} />
                      {busy ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                </details>
              </>
            ) : (
              <>
                <Link className="login-link" to="/login">
                  Log in
                </Link>
                <Link className="button button-primary" to="/signup">
                  Join the community
                  <ArrowUpRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <div className="app-wrap">
        {error && <Notice>{error}</Notice>}
        <main id="main">
          <Outlet />
        </main>
      </div>
      
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {links}
        {user ? (
          <NavLink to="/create">
            <Plus size={20} />
            <span>Share</span>
          </NavLink>
        ) : (
          <NavLink to="/signup">
            <UserRound size={20} />
            <span>Join</span>
          </NavLink>
        )}
      </nav>
    </>
  );
}
