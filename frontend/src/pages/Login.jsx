import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, register, getErrorMessage } from "../api/client";
import Logo from "../components/Logo";
import RackIllustration from "../components/RackIllustration";
import { AlertIcon, EyeIcon, EyeOffIcon } from "../components/icons";

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  const switchMode = (next) => {
    setMode(next);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const call = isLogin ? login : register;
      const res = await call(username, password);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("username", res.data.user.username);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        <Logo />
        <RackIllustration className="mx-auto my-6 max-h-[52vh] w-full max-w-md" />
        <div>
          <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight">
            Record every asset once.
            <br />
            Find it in seconds.
          </h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-white/70">
            Photograph, label and look up warehouse assets from any device on your network.
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:min-h-0">
        <div className="bg-ink px-5 pb-8 pt-6 text-white lg:hidden">
          <Logo />
          <p className="mt-7 text-2xl font-semibold leading-tight tracking-tight">
            Record every asset once. Find it in seconds.
          </p>
        </div>

        <div className="flex flex-1 items-start justify-center px-4 py-8 sm:py-12 lg:items-center">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 sm:p-8">
            <div role="tablist" className="mb-6 grid grid-cols-2 rounded-[10px] bg-concrete p-1">
              {[
                ["login", "Log in"],
                ["register", "Register"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={mode === key}
                  onClick={() => switchMode(key)}
                  className={`h-9 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    mode === key ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <h1 className="text-2xl font-semibold tracking-tight">
              {isLogin ? "Welcome back" : "Create an account"}
            </h1>
            <p className="mb-6 mt-1 text-[15px] text-muted">
              {isLogin
                ? "Log in to manage your warehouse assets."
                : "Set up an operator account to start recording assets."}
            </p>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#EBC3BC] bg-danger-tint px-3.5 py-3 text-sm text-danger"
              >
                <AlertIcon size={18} className="mt-px shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="username" className="label">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={isLogin ? undefined : 6}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    className="input pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-faint hover:bg-concrete hover:text-ink"
                  >
                    {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                  </button>
                </div>
                {!isLogin && <p className="hint">At least 6 characters.</p>}
              </div>

              <button type="submit" disabled={submitting} className="btn btn-primary w-full">
                {submitting ? "Please wait..." : isLogin ? "Log in" : "Create account"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
