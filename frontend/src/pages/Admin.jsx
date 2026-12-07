import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Search, ExternalLink } from "lucide-react";
import api, { errorMessage } from "../api/client";
import {
  Avatar,
  Verified,
  Notice,
  Loading,
  Empty,
  Pagination,
  dateLabel,
} from "../components/Ui";

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("creators");
  const [result, setResult] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    const url =
      tab === "creators"
        ? `/users?q=${encodeURIComponent(query)}&page=${page}`
        : `/admin/reports?status=${status}&page=${page}`;
    Promise.all([api.get("/admin/stats"), api.get(url)])
      .then(([numbers, list]) => {
        if (ignore) return;
        setStats(numbers.data);
        if (page > 1 && page > list.data.pages) {
          setPage(Math.max(1, list.data.pages));
          return;
        }
        setResult(list.data);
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
  }, [tab, query, status, page, reload]);
  async function verify(user) {
    setBusy(user._id);
    setError("");
    setMessage("");
    try {
      await api.patch(`/admin/users/${user._id}/verification`, {
        verified: !user.verified,
      });
      setMessage(
        `Verification ${user.verified ? "removed from" : "granted to"} ${user.name}.`,
      );
      setReload((n) => n + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  }
  async function resolve(report, action) {
    if (
      !window.confirm(
        action === "remove"
          ? "Remove the reported post, its comments, and video?"
          : "Dismiss this report?",
      )
    )
      return;
    setBusy(report._id);
    setError("");
    setMessage("");
    try {
      const { data } = await api.patch(`/admin/reports/${report._id}`, {
        action,
      });
      setMessage(data.message);
      setReload((n) => n + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="admin-page">
      <div className="page-heading">
        
        <h1>Moderation dashboard</h1>
        <p>Review profiles, manage verification, and act on reported posts.</p>
      </div>
      {stats && (
        <div className="stats-grid">
          {[
            ["creators", "Creators"],
            ["posts", "Published posts"],
            ["videos", "Short videos"],
            ["verified", "Verified profiles"],
            ["reports", "Open reports"],
          ].map(([key, label]) => (
            <div className="stat-card" key={key}>
              <span>{label}</span>
              <strong>{stats[key]}</strong>
            </div>
          ))}
        </div>
      )}
      <div className="format-tabs">
        <button
          className={tab === "creators" ? "active" : ""}
          onClick={() => {
            setTab("creators");
            setResult(null);
            setPage(1);
          }}
        >
          Profile verification
        </button>
        <button
          className={tab === "reports" ? "active" : ""}
          onClick={() => {
            setTab("reports");
            setResult(null);
            setPage(1);
          }}
        >
          Reports
        </button>
      </div>
      <Notice>{error}</Notice>
      {error && (
        <button
          className="button button-ghost"
          onClick={() => setReload((n) => n + 1)}
        >
          Try again
        </button>
      )}
      <Notice success>{message}</Notice>
      <section className="panel">
        {tab === "creators" ? (
          <>
            <p className="field-note">
              Review a creator’s profile and published work before granting a
              badge. The badge marks profile review, not professional
              accreditation.
            </p>
            <form
              className="search-form"
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(search);
                setPage(1);
              }}
            >
              <Search size={18} />
              <input
                aria-label="Search members"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                maxLength={80}
                placeholder="Find a member by name or username"
              />
              <button>Search</button>
            </form>
          </>
        ) : (
          <label className="report-status">
            Report status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="open">Open</option>
              <option value="dismissed">Dismissed</option>
              <option value="removed">Post removed</option>
            </select>
          </label>
        )}
        {loading ? (
          <Loading />
        ) : tab === "creators" ? (
          result?.users?.length ? (
            <div className="admin-members">
              {result.users.map((user) => (
                <div className="admin-member" key={user._id}>
                  <Link className="person" to={`/creators/${user._id}`}>
                    <Avatar user={user} />
                    <span>
                      <span className="person-name">
                        {user.name}
                        <Verified user={user} />
                      </span>
                      <small>
                        @{user.username} · {user.level}
                      </small>
                    </span>
                  </Link>
                  <button
                    className={`button ${user.verified ? "button-ghost" : "button-primary"}`}
                    disabled={!!busy}
                    onClick={() => verify(user)}
                  >
                    {busy === user._id
                      ? "Updating…"
                      : user.verified
                        ? "Revoke badge"
                        : "Verify profile"}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No members found.">Try a different search.</Empty>
          )
        ) : result?.reports?.length ? (
          result.reports.map((report) => (
            <article className="report-item" key={report._id}>
              <div className="report-top">
                <span className="topic">{report.reason}</span>
                <span className="muted">{dateLabel(report.createdAt)}</span>
              </div>
              <h3>{report.post?.title || "Removed post"}</h3>
              <p className="report-excerpt">
                {report.post?.content?.slice(0, 350)}
              </p>
              {report.details && (
                <p>
                  <strong>Reporter’s note:</strong> {report.details}
                </p>
              )}
              <p className="muted">
                Reported by {report.reporter?.name} (@
                {report.reporter?.username})
              </p>
              <div className="row">
                {report.post && !report.post.deleted && (
                  <Link
                    className="button button-ghost"
                    to={`/posts/${report.post._id}`}
                  >
                    Review post
                    <ExternalLink size={14} />
                  </Link>
                )}
                {report.status === "open" && (
                  <>
                    <button
                      className="button button-ghost"
                      disabled={!!busy}
                      onClick={() => resolve(report, "dismiss")}
                    >
                      Dismiss report
                    </button>
                    <button
                      className="button button-danger"
                      disabled={!!busy}
                      onClick={() => resolve(report, "remove")}
                    >
                      Remove post
                    </button>
                  </>
                )}
              </div>
            </article>
          ))
        ) : (
          <Empty title="All clear here.">
            There are no {status} reports to review.
          </Empty>
        )}
        {!loading && result && (
          <Pagination page={page} pages={result.pages} onChange={setPage} />
        )}
      </section>
    </div>
  );
}
