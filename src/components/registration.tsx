"use client";

import "../styles/globals.css";
import React, { useState } from "react";
import { registerUser } from "@/lib/api";
import { useRouter } from "next/router";

const genreOptions = [
  "Jazz",
  "Blues",
  "Funk",
  "Indie",
  "Dance",
  "Electronic",
  "Rock",
  "Alternative",
  "Country",
  "Hip-Hop",
  "Pop",
  "R&B",
  "Rap",
  "Reggae",
  "Soul",
  "Techno",
  "World",
  "Other",
];

interface RegistrationProps {
  setAuthMode: (mode: string) => void;
  onSuccess?: () => void;
  inviteCode?: string;
}

const RegistrationForm: React.FC<RegistrationProps> = ({ setAuthMode, onSuccess, inviteCode }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "";

  const validatePassword = (pw: string): string => {
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[a-z]/.test(pw)) return "Include at least one lowercase letter.";
    if (!/[A-Z]/.test(pw)) return "Include at least one uppercase letter.";
    if (!/\d/.test(pw)) return "Include at least one number.";
    if (!/[!@#$%^&*(),.?\":{}|<>]/.test(pw)) return "Include at least one special character.";
    return "";
  };

  const handleGenreChange = (genre: string) => {
    setGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((g) => g !== genre)
        : prev.length < 3
        ? [...prev, genre]
        : prev,
    );
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    const passwordError = validatePassword(password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    setIsSubmitting(true);
    try {
      await registerUser(firstName, lastName, displayName, email, password, description, genres, inviteCode);
      setRegistrationSuccess(true);
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          setAuthMode("login");
        }
        setRegistrationSuccess(false);
      }, 2500);
    } catch (error: any) {
      setErrorMessage(error?.message || "There was an error registering.");
    } finally {
      setPasswordStrength("");
      setIsSubmitting(false);
    }
  };

  const startGoogleLogin = () => {
    const redirect = router.query.redirect ? String(router.query.redirect) : "/UserProfile";
    const params = new URLSearchParams({ redirect });
    if (email.trim()) {
      params.set("login_hint", email.trim().toLowerCase());
    }
    window.location.href = `${apiBaseUrl}/api/auth/google/start?${params.toString()}`;
  };

  if (registrationSuccess) {
    return (
      <div className="space-y-2 rounded-2xl border border-accent/40 bg-accent/10 p-5 text-center text-sm text-link">
        <p className="text-base font-semibold text-link">Registration successful!</p>
        <p className="text-xs text-link">Redirecting to login…</p>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleRegister}>
      {inviteCode && (
        <div className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-link">
          You&apos;re using invite <strong className="text-link">{inviteCode}</strong>. If valid, you&apos;ll get an extended trial.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="first-name" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
            First name
          </label>
          <input
            id="first-name"
            name="first-name"
            type="text"
            autoComplete="given-name"
            required
            className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
            placeholder="Your first name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="last-name" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
            Last name
          </label>
          <input
            id="last-name"
            name="last-name"
            type="text"
            autoComplete="family-name"
            required
            className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
            placeholder="Your last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="display-name" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
          Display name
        </label>
        <input
          id="display-name"
          name="display-name"
          type="text"
          required
          className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
          placeholder="Band or artist name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="email" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

  <div className="space-y-2">
    <label htmlFor="description" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
      About you
    </label>
    <textarea
      id="description"
      name="description"
      rows={3}
      className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
      placeholder="Describe your sound, instruments, or role"
      value={description}
      onChange={(e) => setDescription(e.target.value)}
    />
  </div>

  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <label className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
        Top genres (pick up to 3)
      </label>
      <span className="text-[11px] uppercase tracking-[0.2em] text-muted">{genres.length}/3</span>
    </div>
    <div className="flex flex-wrap gap-2">
      {genreOptions.map((genre) => {
        const selected = genres.includes(genre);
        return (
          <button
            type="button"
            key={genre}
            onClick={() => handleGenreChange(genre)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              selected
                ? "border-accent bg-accent/10 text-link"
                : "border-line bg-subtle text-foreground hover:border-accent/40"
            }`}
          >
            {genre}
          </button>
        );
      })}
    </div>
  </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 pr-12 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => {
              const value = e.target.value;
              setPassword(value);
              const validationMsg = validatePassword(value);
              setPasswordStrength(validationMsg || "Strong");
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-link hover:text-link"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <p className="text-xs text-muted">
          At least 8 characters with uppercase, lowercase, numbers, and a special symbol.
        </p>
        {passwordStrength && (
          <p className={`text-xs ${passwordStrength === "Strong" ? "text-link" : "text-danger"}`}>
            {passwordStrength}
          </p>
        )}
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast shadow-lg shadow-emerald-500/40 transition hover:-translate-y-[1px] hover:bg-accent active:translate-y-0 disabled:opacity-70"
      >
        {isSubmitting ? "Creating account…" : "Create account"}
      </button>

      <div className="relative py-1 text-center">
        <span className="bg-surface px-3 text-[11px] uppercase tracking-[0.18em] text-muted">or</span>
        <div className="absolute left-0 right-0 top-1/2 -z-10 border-t border-line" />
      </div>

      <button
        type="button"
        onClick={startGoogleLogin}
        className="inline-flex w-full items-center justify-center rounded-lg border border-line bg-subtle px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-accent/40 hover:bg-subtle"
      >
        Continue with Google
      </button>
      <p className="text-center text-[11px] leading-5 text-muted">
        Google signup uses identity only. It does not request Google Calendar access.
      </p>

      <p className="text-center text-xs text-muted">
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => setAuthMode("login")}
          className="text-link underline-offset-2 hover:text-link hover:underline"
        >
          Log in
        </button>
      </p>
    </form>
  );
};

export default RegistrationForm;
