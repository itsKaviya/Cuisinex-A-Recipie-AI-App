import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import Avatar from "./Avatar.jsx";

const link = ({ isActive }) =>
  `rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? "bg-basil/10 text-basil" : "text-ink/70 hover:bg-black/5 hover:text-ink"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <header className="border-b border-basil/15 bg-chalk/90">
      <nav className="flex w-full flex-wrap items-center gap-2 px-5 py-3 sm:px-8 max-w-7xl mx-auto">
        <NavLink to="/" className="flex items-center gap-2.5 py-1 text-xl font-bold tracking-tight text-ink">
          <img src="/logo1.svg" alt="" className="h-12 w-12" />
          CuisiNex
        </NavLink>
        {user ? (
          <>
            <div className="ml-auto flex flex-wrap items-center gap-1 sm:ml-auto sm:mr-auto sm:gap-2">
              <NavLink to="/" end className={link}>Pantry</NavLink>
              <NavLink to="/generate" className={link}>Get recipes</NavLink>
              <NavLink to="/saved" className={link}>Saved</NavLink>
            </div>
            <div ref={menuRef} className="relative">
              <button
                ref={menuButtonRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls="account-menu"
                aria-label="Account menu"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full border border-ink/10 bg-white py-1 pl-1 pr-3 text-sm font-semibold text-ink transition-colors hover:border-ink/25"
              >
                <Avatar user={user} size="h-9 w-9" />
                <span className="hidden max-w-36 truncate sm:block">{user.profile?.displayName || user.email}</span>
                <svg aria-hidden="true" viewBox="0 0 18 18" className="h-4 w-4 text-ink/55">
                  <path d="M3 5h12M3 9h12M3 13h12" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
                </svg>
              </button>
              {menuOpen && (
                <div
                  id="account-menu"
                  role="menu"
                  aria-label="Account"
                  className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-ink/10 bg-white p-2 shadow-lg"
                >
                  <div className="border-b border-ink/10 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-ink">{user.profile?.displayName || "Your account"}</p>
                    <p className="truncate text-xs text-ink/55">{user.email}</p>
                  </div>
                  <Link
                    to="/activity"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-chalk focus:bg-chalk focus:outline-none"
                  >
                    Recent activity
                  </Link>
                  <NavLink
                    to="/profile"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-chalk focus:bg-chalk focus:outline-none"
                  >
                    Profile &amp; personal details
                  </NavLink>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); logout(); navigate("/login"); }}
                    className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium text-tomato hover:bg-tomato/5 focus:bg-tomato/5 focus:outline-none"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          </>
        ) :
         (
          null
        )
        }
      </nav>
    </header>
  );
}
