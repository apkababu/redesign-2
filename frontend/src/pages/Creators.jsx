import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, ArrowUpRight, MapPin } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import {
  Avatar,
  Verified,
  Rating,
  Level,
  Notice,
  Loading,
  Empty,
  Pagination,
} from "../components/Ui";

export default function Creators() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const { options } = useAuth();
  useEffect(() => {
    setSearch(params.get("q") || "");
  }, [params]);
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    api
      .get(`/users?${params}`)
      .then(({ data }) => {
        if (!ignore) setResult(data);
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [params, retry]);
  function filter(key, value) {
    setParams((old) => {
      const next = new URLSearchParams(old);
      if (key !== "page") next.delete("page");
      value ? next.set(key, value) : next.delete(key);
      return next;
    });
  }
  return (
    <div className="creators-page">
      <div className="page-heading">
        
        <h1>Creator directory</h1>
        <p>
          Meet the minds behind the skills. Learn from their work, and share a
          little of yours.
        </p>
      </div>
      <div className="creator-filters panel">
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            filter("q", search.trim());
          }}
        >
          <Search size={18} />
          <input
            aria-label="Search creators"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={80}
            placeholder="Search a name, username, or skill…"
          />
          <button>Search</button>
        </form>
        <label className="sr-only" htmlFor="creator-level">
          Experience level
        </label>
        <select
          id="creator-level"
          value={params.get("level") || ""}
          onChange={(e) => filter("level", e.target.value)}
        >
          <option value="">Every experience level</option>
          {options.levels.map((level) => (
            <option key={level}>{level}</option>
          ))}
        </select>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={params.get("verified") === "true"}
            onChange={(e) => filter("verified", e.target.checked ? "true" : "")}
          />
          Verified creators
        </label>
      </div>
      <Notice>{error}</Notice>
      {error && (
        <button
          className="button button-ghost"
          onClick={() => setRetry((n) => n + 1)}
        >
          Try again
        </button>
      )}
      {loading ? (
        <Loading />
      ) : (
        !error &&
        (result?.users.length ? (
          <>
            <div className="results-label">
              {result.total} {result.total === 1 ? "creator" : "creators"}
              <span>New members first</span>
            </div>
            <div className="creator-grid">
              {result.users.map((user) => (
                <article className="creator-card" key={user._id}>
                  <div className="creator-card-top">
                    <Avatar user={user} large />
                    <Level value={user.level} />
                  </div>
                  <Link className="person-name" to={`/creators/${user._id}`}>
                    {user.name}
                    <Verified user={user} />
                  </Link>
                  <span className="creator-handle">@{user.username}</span>
                  {user.location && (
                    <span className="creator-location">
                      <MapPin size={13} />
                      {user.location}
                    </span>
                  )}
                  <p>
                    {user.bio ||
                      "A new voice in the community. Explore their profile to see what they share."}
                  </p>
                  <div className="skill-tags">
                    {user.skills?.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                  <div className="creator-card-bottom">
                    <Rating user={user} />
                    <Link
                      to={`/creators/${user._id}`}
                      aria-label={`View ${user.name}'s profile`}
                    >
                      <ArrowUpRight size={21} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <Pagination
              page={result.page}
              pages={result.pages}
              onChange={(page) => filter("page", String(page))}
            />
          </>
        ) : (
          <Empty title="No creators found.">
            Try another name, skill, or experience level.
          </Empty>
        ))
      )}
    </div>
  );
}
