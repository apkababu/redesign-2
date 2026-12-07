import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  Bookmark,
  ArrowUpRight,
  MoreHorizontal,
  Flag,
  Pencil,
  Trash2,
  Video,
  FileText,
  Link2,
} from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "./AuthProvider";
import { Avatar, Verified, Notice, dateLabel } from "./Ui";

export default function PostCard({ post, full = false, onRemoved }) {
  const [data, setData] = useState(post);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    setData(post);
  }, [post]);
  const mine = user?._id === data.author?._id;
  async function react(type) {
    if (!user)
      return navigate("/login", {
        state: { from: location.pathname + location.search },
      });
    setBusy(type);
    setError("");
    try {
      const { data: result } = await api.put(
        `/posts/${data._id}/reactions/${type}`,
        { active: !(type === "like" ? data.liked : data.saved) },
      );
      setData((old) => ({
        ...old,
        [type === "like" ? "liked" : "saved"]: result.active,
        likeCount: result.likeCount,
      }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  }
  async function remove() {
    if (
      !window.confirm(
        "Delete this post, its comments, and its video? This cannot be undone.",
      )
    )
      return;
    setBusy("delete");
    setError("");
    try {
      await api.delete(`/posts/${data._id}`);
      onRemoved?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/posts/${data._id}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Open this post and copy the link from your address bar.");
    }
  }
  return (
    <article className={`post-card ${full ? "post-full" : ""}`}>
      <div className="post-author-row">
        <Link className="person" to={`/creators/${data.author?._id}`}>
          <Avatar user={data.author} />
          <span>
            <span className="person-name">
              {data.author?.name}
              <Verified user={data.author} />
            </span>
            <span className="person-meta">
              @{data.author?.username}
              <span>·</span>
              {dateLabel(data.createdAt)}
            </span>
          </span>
        </Link>
        <details className="post-menu">
          <summary aria-label="Post actions">
            <MoreHorizontal size={21} />
          </summary>
          <div className="dropdown">
            <button onClick={copy}>
              <Link2 size={15} />
              {copied ? "Link copied" : "Copy link"}
            </button>
            {mine && (
              <Link to={`/posts/${data._id}/edit`}>
                <Pencil size={15} />
                Edit post
              </Link>
            )}
            {(mine || user?.role === "admin") && (
              <button
                className="danger-text"
                disabled={!!busy}
                onClick={remove}
              >
                <Trash2 size={15} />
                Delete post
              </button>
            )}
            {user && !mine && (
              <Link to={`/posts/${data._id}?report=1`}>
                <Flag size={15} />
                Report post
              </Link>
            )}
          </div>
        </details>
      </div>
      <div className="post-labels">
        <Link
          className={`topic topic-${data.topic.split(" ")[0].toLowerCase()}`}
          to={`/?topic=${encodeURIComponent(data.topic)}`}
        >
          {data.topic}
        </Link>
        <span className="format-label">
          {data.type === "video" ? (
            <>
              <Video size={13} />
              {Math.ceil(data.videoDuration)} sec
            </>
          ) : (
            <>
              <FileText size={13} />
              Skill note
            </>
          )}
        </span>
      </div>
      <h2 className="post-title">
        {full ? (
          data.title
        ) : (
          <Link to={`/posts/${data._id}`}>{data.title}</Link>
        )}
      </h2>
      <p className={`post-content ${full ? "" : "clamp"}`}>{data.content}</p>
      {!full && data.content.length > 270 && (
        <Link className="read-more" to={`/posts/${data._id}`}>
          Read the note
          <ArrowUpRight size={14} />
        </Link>
      )}
      {data.type === "video" && (
        <div className="video-frame">
          <video
            src={`/uploads/${data.videoFile}`}
            controls
            playsInline
            preload="metadata"
            aria-label={data.title}
          />
          <span className="video-caption">Short skill demonstration</span>
        </div>
      )}
      {data.tags?.length > 0 && (
        <div className="tags">
          {data.tags.map((tag) => (
            <Link key={tag} to={`/?q=${encodeURIComponent(tag)}`}>
              #{tag}
            </Link>
          ))}
        </div>
      )}
      <Notice>{error}</Notice>
      <div className="post-actions">
        <button
          disabled={!!busy}
          className={data.liked ? "active-like" : ""}
          aria-pressed={data.liked}
          onClick={() => react("like")}
        >
          <Heart size={18} fill={data.liked ? "currentColor" : "none"} />
          <span>{data.likeCount}</span>
          <span className="action-word">Helpful</span>
        </button>
        <Link to={`/posts/${data._id}#discussion`}>
          <MessageCircle size={18} />
          {data.commentCount}
          <span className="action-word">Comments</span>
        </Link>
        <button
          disabled={!!busy}
          className={`save-action ${data.saved ? "active-save" : ""}`}
          aria-pressed={data.saved}
          aria-label={data.saved ? "Unsave post" : "Save post"}
          onClick={() => react("save")}
        >
          <Bookmark size={18} fill={data.saved ? "currentColor" : "none"} />
          <span>{data.saved ? "Saved" : "Save"}</span>
        </button>
      </div>
    </article>
  );
}
