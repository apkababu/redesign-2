import React, { createContext, useContext, useState, useEffect } from "react";
import api, { errorMessage } from "../api/client";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [options, setOptions] = useState({
    topics: [],
    levels: [],
    reportReasons: [],
  });
  async function load() {
    setLoading(true);
    setError("");
    try {
      const [session, choices] = await Promise.all([
        api.get("/auth/me"),
        api.get("/options"),
      ]);
      setUser(session.data.user);
      setOptions(choices.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
  }
  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, options, logout, error, reload: load }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  return useContext(AuthContext);
}
