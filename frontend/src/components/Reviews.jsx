import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Star, Trash2 } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "./AuthProvider";
import { Avatar, Notice, Loading, Pagination, dateLabel } from "./Ui";

export default function Reviews({ target, onChange }) {
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({ score: 5, content: "" });
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let ignore = false;
    setError("");
    api
      .get(`/users/${target}/reviews?page=${page}`)
      .then(({ data }) => {
        if (ignore) return;
        if (page > 1 && page > data.pages) {
          setPage(Math.max(1, data.pages));
          return;
        }
        setResult(data);
        setForm(
          data.mine
            ? { score: data.mine.score, content: data.mine.content }
            : { score: 5, content: "" },
        );
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err));
      });
    return () => {
      ignore = true;
    };
  }, [target, page, reload, user?._id]);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.put(`/users/${target}/reviews`, form);
      setReload((n) => n + 1);
      setMessage("Your review has been saved.");
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id) {
    if (!window.confirm("Remove this review?")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.delete(`/users/reviews/${id}`);
      setReload((n) => n + 1);
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel reviews-panel">
      <h2>Feedback from the community</h2>
      <p className="muted">
        Peer opinions about shared work, not a certification of skill.
      </p>
      <Notice>{error}</Notice>
      {error && (
        <button className="text-button" onClick={() => setReload((n) => n + 1)}>
          Try again
        </button>
      )}
      <Notice success>{message}</Notice>
      {user && user._id !== target ? (
        <form className="review-form" onSubmit={save}>
          <h3>
            {result?.mine ? "Update your review" : "Share thoughtful feedback"}
          </h3>
          <fieldset className="stars">
            <legend className="sr-only">Your rating</legend>
            {[1, 2, 3, 4, 5].map((score) => (
              <label
                key={score}
                aria-label={`${score} ${score === 1 ? "star" : "stars"}`}
              >
                <input
                  type="radio"
                  name="score"
                  value={score}
                  checked={form.score === score}
                  onChange={() => setForm((old) => ({ ...old, score }))}
                />
                <Star
                  size={25}
                  fill={form.score >= score ? "currentColor" : "none"}
                />
              </label>
            ))}
          </fieldset>
          <label className="sr-only" htmlFor="review-content">
            Your feedback
          </label>
          <textarea
            id="review-content"
            rows={3}
            required
            minLength={10}
            maxLength={1000}
            value={form.content}
            onChange={(e) =>
              setForm((old) => ({ ...old, content: e.target.value }))
            }
            placeholder="What did you learn from this creator? Be specific and constructive."
          />
          <button className="button button-primary" disabled={busy}>
            {busy ? "Saving…" : result?.mine ? "Update review" : "Post review"}
          </button>
        </form>
      ) : (
        !user && (
          <p>
            <Link
              className="text-link"
              to="/login"
              state={{ from: `/creators/${target}` }}
            >
              Log in
            </Link>{" "}
            to share a review.
          </p>
        )
      )}
      {!result && !error ? (
        <Loading />
      ) : result?.reviews.length ? (
        <>
          {result.reviews.map((review) => (
            <article className="review" key={review._id}>
              <div className="review-heading">
                <Link className="person" to={`/creators/${review.author._id}`}>
                  <Avatar user={review.author} />
                  <span>
                    <strong>{review.author.name}</strong>
                    <small>{dateLabel(review.updatedAt)}</small>
                  </span>
                </Link>
                <span className="review-score">
                  <Star size={14} fill="currentColor" />
                  {review.score}/5
                </span>
                {(user?._id === review.author._id ||
                  user?.role === "admin") && (
                  <button
                    className="icon-button danger-text"
                    onClick={() => remove(review._id)}
                    disabled={busy}
                    aria-label="Delete review"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <p>{review.content}</p>
            </article>
          ))}
          <Pagination page={page} pages={result.pages} onChange={setPage} />
        </>
      ) : (
        !error && (
          <p className="no-content">
            No reviews yet. Useful feedback starts with an honest experience.
          </p>
        )
      )}
    </section>
  );
}
