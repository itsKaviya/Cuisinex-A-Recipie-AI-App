import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

const link = ({ isActive }) =>
  `rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? "bg-basil/10 text-basil" : "text-ink/70 hover:bg-black/5 hover:text-ink"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b border-ink/10 bg-chalk/90">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-5 py-3 sm:px-8">
        <NavLink to="/" className="mr-5 flex items-center gap-2.5 py-1 text-lg font-bold tracking-tight text-ink">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-basil text-sm font-bold text-white">P</span>
          Pantry Chef
        </NavLink>
        {user ? (
          <>
            <NavLink to="/" end className={link}>Pantry</NavLink>
            <NavLink to="/generate" className={link}>Get recipes</NavLink>
            <NavLink to="/saved" className={link}>Saved</NavLink>
            <span className="ml-auto hidden text-sm text-ink/55 sm:block">{user.email}</span>
            <button
              onClick={() => { logout(); navigate("/login"); }}
              className="rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-ink/75 transition-colors hover:border-ink/30 hover:text-ink"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={link}>Log in</NavLink>
            <NavLink to="/register" className={link}>Create account</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
