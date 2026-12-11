import React, { createContext, useContext, useState, useEffect } from "react";
import api, { errorMessage, setUnauthorizedHandler } from "../api/client";
const AuthContext = createContext(null);
const emptyOptions = {
  topics: [],
  levels: [],
  reportReasons: [],
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [options, setOptions] = useState(emptyOptions);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const { data: session } = await api.get("/auth/me");
      if (session.user) {
        const { data: choices } = await api.get("/options");
        setOptions(choices);
        setUser(session.user);
      } else {
        setUser(null);
        setOptions(emptyOptions);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setOptions(emptyOptions);
    });
    load();
    return () => setUnauthorizedHandler(null);
  }, []);
  async function authenticate(nextUser) {
    const { data: choices } = await api.get("/options");
    setOptions(choices);
    setUser(nextUser);
  }
  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
    setOptions(emptyOptions);
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        authenticate,
        loading,
        options,
        logout,
        error,
        reload: load,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  return useContext(AuthContext);
}
