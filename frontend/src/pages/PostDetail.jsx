import React, { useState, useEffect } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import { ArrowLeft, Send, Trash2, Flag } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import {
  Avatar,
  Notice,
  Loading,
  Pagination,
  dateLabel,
} from "../components/Ui";
import PostCard from "../components/PostCard";

export default function PostDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, options } = useAuth();
  const [post, setPost] = useState(null);
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [reportError, setReportError] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState({ reason: "Spam", details: "" });
  const [message, setMessage] = useState("");
  useEffect(() => {
    setPost(null);
    setResult(null);
    setPage(1);
  }, [id]);
  useEffect(() => {
    let ignore = false;
    setLoadError("");
    Promise.all([
      api.get(`/posts/${id}`),
      api.get(`/posts/${id}/comments?page=${page}`),
    ])
      .then(([postData, comments]) => {
        if (ignore) return;
        setPost(postData.data.post);
        if (page > 1 && page > comments.data.pages) {
          setPage(Math.max(1, comments.data.pages));
          return;
        }
        setResult(comments.data);
      })
      .catch((err) => {
        if (!ignore) setLoadError(errorMessage(err));
      });
    return () => {
      ignore = true;
    };
  }, [id, page, reload, user?._id]);
  async function comment(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post(`/posts/${id}/comments`, { content });
      setContent("");
      setPage(1);
      setReload((n) => n + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(commentId) {
    if (!window.confirm("Delete this comment?")) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/posts/comments/${commentId}`);
      setReload((n) => n + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function sendReport(event) {
    event.preventDefault();
    setBusy(true);
    setReportError("");
    setMessage("");
    try {
      const { data } = await api.post(`/posts/${id}/reports`, report);
      setMessage(data.message);
      setParams({});
    } catch (err) {
      setReportError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (loadError)
    return (
      <div className="narrow">
        <Notice>{loadError}</Notice>
        <div className="row">
          <button
            className="button button-ghost"
            onClick={() => setReload((n) => n + 1)}
          >
            Try again
          </button>
          <Link to="/" className="button button-ghost">
            Back to the feed
          </Link>
        </div>
      </div>
    );
  if (!post) return <Loading />;
  return (
    <div className="detail-page">
      <Link className="back-link" to="/">
        <ArrowLeft size={16} />
        Back to the feed
      </Link>
      <h1 className="sr-only">{post.title}</h1>
      <PostCard post={post} full onRemoved={() => navigate("/")} />
      <Notice success>{message}</Notice>
      {params.get("report") && (
        <section className="panel report-panel">
          <h2>
            <Flag size={20} />
            Report this post
          </h2>
          <p className="muted">
            Your report is only visible to administrators.
          </p>
          <Notice>{reportError}</Notice>
          {user ? (
            <form onSubmit={sendReport}>
              <label>
                Reason
                <select
                  value={report.reason}
                  onChange={(e) =>
                    setReport((old) => ({ ...old, reason: e.target.value }))
                  }
                >
                  {options.reportReasons.map((reason) => (
                    <option key={reason}>{reason}</option>
                  ))}
                </select>
              </label>
              <label>
                Details <span className="optional">(optional)</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={report.details}
                  onChange={(e) =>
                    setReport((old) => ({ ...old, details: e.target.value }))
                  }
                />
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="button button-ghost"
                  onClick={() => setParams({})}
                >
                  Cancel
                </button>
                <button className="button button-primary" disabled={busy}>
                  Submit report
                </button>
              </div>
            </form>
          ) : (
            <Link
              className="button button-primary"
              to="/login"
              state={{ from: `/posts/${id}?report=1` }}
            >
              Log in to report
            </Link>
          )}
        </section>
      )}
      <section className="panel discussion" id="discussion">
        <div className="section-title">
          <h2>Discussion</h2>
          <span>{result?.total || 0} comments</span>
        </div>
        <Notice>{error}</Notice>
        {user ? (
          <form className="comment-form" onSubmit={comment}>
            <Avatar user={user} />
            <div>
              <label className="sr-only" htmlFor="comment">
                Your comment
              </label>
              <textarea
                id="comment"
                required
                maxLength={1200}
                rows={3}
                placeholder="Ask a question or add something useful…"
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
              <button
                className="button button-primary"
                disabled={busy || !content.trim()}
              >
                <Send size={15} />
                {busy ? "Please wait…" : "Post comment"}
              </button>
            </div>
          </form>
        ) : (
          <p className="signin-prompt">
            <Link to="/login" state={{ from: `/posts/${id}` }}>
              Log in
            </Link>{" "}
            to join the conversation.
          </p>
        )}
        {result?.comments.length ? (
          <>
            {result.comments.map((item) => (
              <article className="comment" key={item._id}>
                <Link to={`/creators/${item.author._id}`}>
                  <Avatar user={item.author} />
                </Link>
                <div className="comment-body">
                  <div className="comment-meta">
                    <Link to={`/creators/${item.author._id}`}>
                      {item.author.name}
                    </Link>
                    <span>{dateLabel(item.createdAt)}</span>
                    {(user?._id === item.author._id ||
                      user?._id === post.author._id ||
                      user?.role === "admin") && (
                      <button
                        className="icon-button"
                        disabled={busy}
                        aria-label="Delete comment"
                        onClick={() => remove(item._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p>{item.content}</p>
                </div>
              </article>
            ))}
            <Pagination page={page} pages={result.pages} onChange={setPage} />
          </>
        ) : (
          <p className="no-content">
            No comments yet. A good question is a great place to start.
          </p>
        )}
      </section>
    </div>
  );
}
