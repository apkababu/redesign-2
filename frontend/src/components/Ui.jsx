import React from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  ArrowLeft,
  ArrowRight,
  Sprout,
  Star,
} from "lucide-react";

export function LogoMark({ size = 36 }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="12" fill="currentColor" />
      <path
        d="M34 14H20.5a6 6 0 0 0 0 12h7a6 6 0 0 1 0 12H13"
        fill="none"
        stroke="var(--paper, #f4efe6)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="14" r="4" fill="var(--accent, #e8532b)" />
    </svg>
  );
}
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="SkillPulse home">
      <LogoMark />
      <span className="logo-word">
        Skill<span className="logo-light">Pulse</span>
      </span>
    </Link>
  );
}
export function Avatar({ user, large = false }) {
  const name = user?.name || "Creator";
  const letters = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const color =
    [...(user?.username || name)].reduce(
      (n, char) => n + char.charCodeAt(0),
      0,
    ) % 5;
  return (
    <span
      className={`avatar avatar-${color} ${large ? "avatar-large" : ""}`}
      aria-hidden="true"
    >
      {letters}
    </span>
  );
}
export function Verified({ user }) {
  return user?.verified ? (
    <BadgeCheck
      size={17}
      className="verified"
      aria-label="Profile reviewed by an administrator"
      role="img"
    />
  ) : null;
}
export function Level({ value }) {
  return (
    <span className="level" title="Self-selected experience level">
      <Sprout size={12} />
      {value}
    </span>
  );
}
export function Rating({ user }) {
  return (
    <span className="rating">
      <Star size={14} />
      {user?.reviewCount ? (
        <>
          <strong>{user.rating?.toFixed(1)}</strong>
          <span>
            ({user.reviewCount} {user.reviewCount === 1 ? "review" : "reviews"})
          </span>
        </>
      ) : (
        <span>No reviews yet</span>
      )}
    </span>
  );
}
export function Notice({ children, success = false }) {
  return children ? (
    <div
      className={`notice ${success ? "notice-success" : ""}`}
      role={success ? "status" : "alert"}
    >
      {children}
    </div>
  ) : null;
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      Loading…
    </div>
  );
}
export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Sprout size={28} />
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}
export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        className="button button-ghost"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        <ArrowLeft size={16} />
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button
        className="button button-ghost"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
      >
        Next
        <ArrowRight size={16} />
      </button>
    </nav>
  );
}
export function dateLabel(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
