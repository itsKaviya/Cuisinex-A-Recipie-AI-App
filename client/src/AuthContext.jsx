import { createContext, useContext, useEffect, useState } from "react";
import api from "./api";

const AuthCtx = createContext();
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = async (mode, email, password, displayName) => {
    const { data } = await api.post(`/auth/${mode}`, { email, password, displayName });
    localStorage.setItem("token", data.token);
    setUser(data.user);
  };

  const refreshUser = async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {}
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, authenticate, refreshUser, updateUser: setUser, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}
