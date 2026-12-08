import { Link, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import { LogoutIcon } from "./icons";
import { initialOf } from "../lib/format";

export default function AppShell({ children, narrow = false }) {
  const navigate = useNavigate();
  const username = localStorage.getItem("username") || "";

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    navigate("/login");
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-ink text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hazard"
          >
            <Logo />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold">
                {initialOf(username)}
              </span>
              <span className="hidden max-w-[10rem] truncate text-sm text-white/80 sm:block">
                {username}
              </span>
            </span>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hazard"
            >
              <LogoutIcon size={18} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`mx-auto px-4 py-6 pb-28 sm:px-6 sm:py-8 md:pb-12 ${
          narrow ? "max-w-2xl" : "max-w-6xl"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
