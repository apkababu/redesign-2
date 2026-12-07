import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, CalendarDays, Pencil, ArrowLeft } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import {
  Avatar,
  Verified,
  Rating,
  Level,
  Notice,
  Loading,
  dateLabel,
} from "../components/Ui";
import PostList from "../components/PostList";
import Reviews from "../components/Reviews";

export default function Profile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState("posts");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    setProfile(null);
    setTab("posts");
  }, [id]);
  useEffect(() => {
    let ignore = false;
    setError("");
    api
      .get(`/users/${id}`)
      .then(({ data }) => {
        if (!ignore) setProfile(data.user);
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err));
      });
    return () => {
      ignore = true;
    };
  }, [id, reload]);
  if (error)
    return (
      <div className="narrow">
        <Notice>{error}</Notice>
        <Link to="/creators" className="button button-ghost">
          Back to creators
        </Link>
      </div>
    );
  if (!profile) return <Loading />;
  return (
    <div className="profile-page">
      <Link className="back-link" to="/creators">
        <ArrowLeft size={16} />
        Explore creators
      </Link>
      <section className="profile-header panel">
        <div className="profile-cover">
          <span></span>
          <span className="profile-cover-orbit" />
        </div>
        <div className="profile-body">
          <div className="profile-first">
            <Avatar user={profile} large />
            {user?._id === id && (
              <Link to="/settings" className="button button-ghost">
                <Pencil size={15} />
                Edit profile
              </Link>
            )}
          </div>
          <h1>
            {profile.name}
            <Verified user={profile} />
          </h1>
          <p className="profile-handle">@{profile.username}</p>
          <div className="profile-badges">
            <Level value={profile.level} />
            {profile.location && (
              <span>
                <MapPin size={14} />
                {profile.location}
              </span>
            )}
            <span>
              <CalendarDays size={14} />
              Joined {dateLabel(profile.createdAt)}
            </span>
          </div>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          <div className="skill-tags">
            {profile.skills.map((skill) => (
              <Link key={skill} to={`/?q=${encodeURIComponent(skill)}`}>
                {skill}
              </Link>
            ))}
          </div>
          <div className="profile-stats">
            <span>
              <strong>{profile.postCount}</strong> contributions
            </span>
            <Rating user={profile} />
          </div>
          <p className="profile-note">
            Experience level is self-selected. A verified badge means an
            administrator reviewed the profile.
          </p>
        </div>
      </section>
      <div className="format-tabs profile-tabs">
        <button
          className={tab === "posts" ? "active" : ""}
          onClick={() => setTab("posts")}
        >
          Contributions
        </button>
        <button
          className={tab === "reviews" ? "active" : ""}
          onClick={() => setTab("reviews")}
        >
          Reviews ({profile.reviewCount})
        </button>
      </div>
      {tab === "posts" ? (
        <PostList
          query={`author=${id}`}
          emptyTitle="No contributions yet"
        />
      ) : (
        <Reviews
          key={id}
          target={id}
          onChange={() => setReload((n) => n + 1)}
        />
      )}
    </div>
  );
}
