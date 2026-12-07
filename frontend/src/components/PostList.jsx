import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import { useAuth } from "./AuthProvider";
import { Loading, Notice, Empty, Pagination } from "./Ui";
import PostCard from "./PostCard";

export default function PostList({
  query = "",
  emptyTitle = "A fresh page, ready for your ideas.",
}) {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  useEffect(() => {
    setPage(1);
  }, [query]);
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    api
      .get(`/posts?${query}&page=${page}`)
      .then(({ data }) => {
        if (ignore) return;
        if (page > 1 && page > data.pages) {
          setPage(Math.max(data.pages, 1));
          return;
        }
        setResult(data);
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
  }, [query, page, reload, user?._id]);
  if (loading) return <Loading />;
  if (error)
    return (
      <>
        <Notice>{error}</Notice>
        <button
          className="button button-ghost"
          onClick={() => setReload((n) => n + 1)}
        >
          Try again
        </button>
      </>
    );
  return (
    <>
      {result?.posts.length ? (
        <>
          <div className="results-label">
            {result.total} {result.total === 1 ? "post" : "posts"}
            <span>Newest first</span>
          </div>
          <div className="post-list">
            {result.posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onRemoved={() => setReload((n) => n + 1)}
              />
            ))}
          </div>
          <Pagination page={page} pages={result.pages} onChange={setPage} />
        </>
      ) : (
        <Empty
          title={emptyTitle}
          action={
            <Link
              to={user ? "/create" : "/signup"}
              className="button button-primary"
            >
              Share something useful
            </Link>
          }
        >
          Try a different search or share a skill with the community.
        </Empty>
      )}
    </>
  );
}
