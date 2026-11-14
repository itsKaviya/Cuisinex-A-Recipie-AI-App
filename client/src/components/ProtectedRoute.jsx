import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="py-20 text-center">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}
