import React from "react";
import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./components/AuthProvider";
import { Loading, Notice, Logo, Empty } from "./components/Ui";
import Feed from "./pages/Feed";
import Auth from "./pages/Auth";
import Creators from "./pages/Creators";
import Profile from "./pages/Profile";
import PostDetail from "./pages/PostDetail";
import CreatePost from "./pages/CreatePost";
import Settings from "./pages/Settings";
import Admin from "./pages/Admin";

function Protected({ children, admin = false }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user)
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  if (admin && user.role !== "admin")
    return (
      <Empty
        title="This area is for administrators."
        action={
          <Link className="button button-primary" to="/">
            Explore skills
          </Link>
        }
      >
        Your account can continue to use the community.
      </Empty>
    );
  return children;
}
export default function App() {
  const { loading, error, reload } = useAuth();
  if (loading)
    return (
      <div className="startup">
        <Logo />
        <Loading />
      </div>
    );
  if (error)
    return (
      <div className="startup">
        <Logo />
        <Notice>{error}</Notice>
        <button className="button button-primary" onClick={reload}>
          Try again
        </button>
      </div>
    );
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Feed key="explore" />} />
        <Route
          path="saved"
          element={
            <Protected>
              <Feed key="saved" saved />
            </Protected>
          }
        />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="signup" element={<Auth key="signup" signup />} />
        <Route path="creators" element={<Creators />} />
        <Route path="creators/:id" element={<Profile />} />
        <Route path="posts/:id" element={<PostDetail />} />
        <Route
          path="create"
          element={
            <Protected>
              <CreatePost key="new" />
            </Protected>
          }
        />
        <Route
          path="posts/:id/edit"
          element={
            <Protected>
              <CreatePost key="edit" />
            </Protected>
          }
        />
        <Route
          path="settings"
          element={
            <Protected>
              <Settings />
            </Protected>
          }
        />
        <Route
          path="admin"
          element={
            <Protected admin>
              <Admin />
            </Protected>
          }
        />
        <Route
          path="*"
          element={
            <Empty
              title="This page wandered off."
              action={
                <Link className="button button-primary" to="/">
                  Back to the community
                </Link>
              }
            >
              The link may be incorrect, or the page may have moved.
            </Empty>
          }
        />
      </Route>
    </Routes>
  );
}
