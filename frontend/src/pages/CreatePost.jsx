import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Video,
  Upload,
  CheckCircle2,
} from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import { Notice, Loading } from "../components/Ui";

export default function CreatePost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { options } = useAuth();
  const [form, setForm] = useState({
    title: "",
    content: "",
    topic: "Development",
    tags: "",
    type: "text",
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [videoState, setVideoState] = useState("");
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!!id);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!id) return;
    let ignore = false;
    api
      .get(`/posts/${id}`)
      .then(({ data }) => {
        if (!ignore) setForm({ ...data.post, tags: data.post.tags.join(", ") });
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
  }, [id]);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function change(event) {
    setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  }
  function chooseFile(event) {
    const next = event.target.files?.[0];
    setFile(null);
    setVideoState("");
    setError("");
    setDuration(0);
    if (!next) return;
    if (!["video/mp4", "video/webm"].includes(next.type))
      return setError("Choose an MP4 or WebM video.");
    if (next.size > 50 * 1024 * 1024)
      return setError("Your video must be 50 MB or smaller.");
    setFile(next);
    setVideoState("checking");
  }
  async function submit(event) {
    event.preventDefault();
    setError("");
    const tags = form.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    if (tags.length > 5 || tags.some((tag) => tag.length > 30))
      return setError("Use up to 5 tags, with at most 30 characters each.");
    if (!id && form.type === "video" && (!file || videoState !== "ready"))
      return setError("Choose a valid video up to 69 seconds long.");
    setBusy(true);
    setProgress(0);
    try {
      let result;
      if (id)
        result = await api.patch(`/posts/${id}`, {
          title: form.title,
          content: form.content,
          topic: form.topic,
          tags,
        });
      else {
        const body = new FormData();
        for (const key of ["title", "content", "topic", "type"])
          body.append(key, form[key]);
        body.append("tags", JSON.stringify(tags));
        if (form.type === "video") body.append("video", file);
        result = await api.post("/posts", body, {
          timeout: 120000,
          onUploadProgress: (event) => {
            if (event.total)
              setProgress(Math.round((event.loaded / event.total) * 100));
          },
        });
      }
      navigate(`/posts/${result.data.post._id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Loading />;
  return (
    <div className="editor-layout">
      <section>
        <Link className="back-link" to="/">
          <ArrowLeft size={16} />
          Back to the feed
        </Link>
        <div className="page-heading">
          
          <h1>{id ? "Edit post" : "Create a post"}</h1>
          <p>
            {id
              ? "Update your title, note, topic, or tags."
              : "Publish a written tutorial or upload a short video."}
          </p>
        </div>
        <form className="panel editor-form" onSubmit={submit}>
          <Notice>{error}</Notice>
          {!id && (
            <div className="type-picker">
              <button
                type="button"
                className={form.type === "text" ? "selected" : ""}
                onClick={() => setForm((old) => ({ ...old, type: "text" }))}
              >
                <FileText size={22} />
                <span>
                  <strong>Skill note</strong>
                  <small>Write a tip or share a process</small>
                </span>
              </button>
              <button
                type="button"
                className={form.type === "video" ? "selected" : ""}
                onClick={() => setForm((old) => ({ ...old, type: "video" }))}
              >
                <Video size={22} />
                <span>
                  <strong>Short video</strong>
                  <small>Show it in 69 seconds or less</small>
                </span>
              </button>
            </div>
          )}
          <label>
            Give it a clear title
            <input
              name="title"
              value={form.title}
              onChange={change}
              required
              minLength={5}
              maxLength={100}
              placeholder="What will someone learn from this?"
            />
          </label>
          <label>
            Choose a topic
            <select name="topic" value={form.topic} onChange={change}>
              {options.topics.map((topic) => (
                <option key={topic}>{topic}</option>
              ))}
            </select>
          </label>
          <label>
            {form.type === "video"
              ? "Describe your demonstration"
              : "Share your knowledge"}
            <textarea
              name="content"
              value={form.content}
              onChange={change}
              required
              minLength={10}
              maxLength={5000}
              rows={9}
              placeholder="Start with the idea. Add the steps. Share what helped you understand it."
            />
            <small className="character-count">
              {form.content.length} / 5,000
            </small>
          </label>
          {form.type === "video" && !id && (
            <div className="upload-section">
              <label className="upload-box">
                <Upload size={28} />
                <strong>
                  {file ? "Choose a different video" : "Choose your video"}
                </strong>
                <span>MP4 (H.264) or WebM · Up to 50 MB · Max 69 seconds</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={chooseFile}
                  disabled={busy}
                />
              </label>
              {preview && (
                <>
                  <video
                    className="upload-preview"
                    key={preview}
                    src={preview}
                    controls
                    preload="metadata"
                    onLoadedMetadata={(event) => {
                      const seconds = event.currentTarget.duration;
                      if (
                        !Number.isFinite(seconds) ||
                        seconds <= 0 ||
                        seconds > 69
                      ) {
                        setVideoState("invalid");
                        setError(
                          "The video must be readable and no longer than 69 seconds.",
                        );
                      } else {
                        setDuration(seconds);
                        setVideoState("ready");
                      }
                    }}
                    onError={() => {
                      setVideoState("invalid");
                      setError(
                        "Your browser could not play this video. Export an H.264 MP4 and try again.",
                      );
                    }}
                  />
                  <p className="video-status">
                    {videoState === "ready" ? (
                      <>
                        <CheckCircle2 size={16} />
                        {file.name} · {duration.toFixed(1)} seconds
                      </>
                    ) : videoState === "checking" ? (
                      "Checking your video…"
                    ) : (
                      "Choose a valid video to continue."
                    )}
                  </p>
                </>
              )}
            </div>
          )}
          {id && form.type === "video" && (
            <p className="muted">
              The existing video stays attached. Publish a new post to share a
              different video.
            </p>
          )}
          <label>
            Tags <span className="optional">(optional)</span>
            <input
              name="tags"
              value={form.tags}
              onChange={change}
              maxLength={160}
              placeholder="react, practice, beginner"
            />
            <small>Up to 5 tags, separated by commas.</small>
          </label>
          {busy && form.type === "video" && (
            <div role="status">
              <progress max="100" value={progress} />
              <p className="muted">
                {progress < 100
                  ? `Uploading… ${progress}%`
                  : "Checking your video and saving the post…"}
              </p>
            </div>
          )}
          <div className="form-actions">
            <Link
              className="button button-ghost"
              to={id ? `/posts/${id}` : "/"}
            >
              Cancel
            </Link>
            <button
              className="button button-primary"
              disabled={
                busy || (!id && form.type === "video" && videoState !== "ready")
              }
            >
              {busy ? "Saving…" : id ? "Save changes" : "Publish post"}
              <ArrowUpRight size={17} />
            </button>
          </div>
        </form>
      </section>
      
    </div>
  );
}
