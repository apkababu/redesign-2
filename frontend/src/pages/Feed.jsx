import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  Plus,
  BookOpen,
  Lightbulb,
  Code2,
  Palette,
  Music2,
  PenTool,
  Camera,
  Shapes,
  SlidersHorizontal,
  X,
  Bookmark,
} from "lucide-react";
import { useAuth } from "../components/AuthProvider";
import PostList from "../components/PostList";
const icons = [Code2, Palette, Music2, PenTool, BookOpen, Camera, Shapes];

export default function Feed({ saved = false }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const [showFilters, setShowFilters] = useState(false);
  const { user, options } = useAuth();
  useEffect(() => {
    setSearch(params.get("q") || "");
  }, [params]);
  function setFilter(key, value) {
    setParams((old) => {
      const next = new URLSearchParams(old);
      value ? next.set(key, value) : next.delete(key);
      return next;
    });
  }
  const query = new URLSearchParams(params);
  if (saved) query.set("saved", "true");
  const active = ["topic", "type", "level", "verified", "q"].some((key) =>
    params.has(key),
  );
  return (
    <div className="feed-layout">
      <aside className="left-sidebar">
        <div className="sidebar-label">YOUR SPACE</div>
        <Link className={`side-link ${!saved ? "selected" : ""}`} to="/">
          <BookOpen size={18} />
          Explore skills
          <ArrowUpRight size={15} />
        </Link>
        {user && (
          <>
            <Link
              className={`side-link ${saved ? "selected" : ""}`}
              to="/saved"
            >
              <Bookmark size={18} />
              Saved for later
            </Link>
            <Link className="side-link" to={`/creators/${user._id}`}>
              <PenTool size={18} />
              My contributions
            </Link>
          </>
        )}
        <div className="sidebar-label topic-heading">BROWSE TOPICS</div>
        <div className="topic-nav">
          {options.topics.map((topic, index) => {
            const Icon = icons[index] || Shapes;
            return (
              <Link
                className={params.get("topic") === topic ? "selected" : ""}
                key={topic}
                to={`/?topic=${encodeURIComponent(topic)}`}
              >
                <Icon size={17} />
                {topic}
              </Link>
            );
          })}
        </div>
      </aside>
      <section className="feed-main">
        <header className="feed-head"><div><h1>{saved ? "Saved posts" : params.get("topic") || "Skill feed"}</h1><p>{saved ? "Your collection of notes and videos." : "Notes and short demos from the community."}</p></div><Link className="button button-primary" to={user ? "/create" : "/signup"}><Plus size={17}/>New post</Link></header>
        <div className="feed-toolbar">
          <button
            className={`filter-toggle ${showFilters ? "is-active" : ""}`}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal size={16} />
            Filters
          </button>
        </div>
        <form
          className="search-form"
          onSubmit={(event) => {
            event.preventDefault();
            setFilter("q", search.trim());
          }}
        >
          <Search size={18} />
          <input
            aria-label="Search posts"
            placeholder="Search a skill, idea, or creator…"
            maxLength={80}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>
        <div className="format-tabs" aria-label="Post format">
          {[
            ["", "All posts"],
            ["text", "Skill notes"],
            ["video", "Short videos"],
          ].map(([value, label]) => (
            <button
              className={(params.get("type") || "") === value ? "active" : ""}
              key={label}
              onClick={() => setFilter("type", value)}
            >
              {label}
            </button>
          ))}
        </div>
        {showFilters && (
          <div className="filter-panel">
            <label>
              Topic
              <select
                value={params.get("topic") || ""}
                onChange={(e) => setFilter("topic", e.target.value)}
              >
                <option value="">Every topic</option>
                {options.topics.map((topic) => (
                  <option key={topic}>{topic}</option>
                ))}
              </select>
            </label>
            <label>
              Experience
              <select
                value={params.get("level") || ""}
                onChange={(e) => setFilter("level", e.target.value)}
              >
                <option value="">Every level</option>
                {options.levels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={params.get("verified") === "true"}
                onChange={(e) =>
                  setFilter("verified", e.target.checked ? "true" : "")
                }
              />
              Verified creators
            </label>
          </div>
        )}
        {active && (
          <div className="active-filters">
            {params.get("topic") && <span>{params.get("topic")}</span>}
            {params.get("q") && <span>“{params.get("q")}”</span>}
            <button onClick={() => setParams({})}>
              <X size={13} />
              Clear filters
            </button>
          </div>
        )}
        <PostList
          query={query.toString()}
          emptyTitle={
            saved
              ? "No saved posts yet"
              : active
                ? "No matching posts"
                : "No posts yet"
          }
        />
      </section>
    </div>
  );
}
