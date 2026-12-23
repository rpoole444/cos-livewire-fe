"use client";

import "../styles/globals.css";
import React, { useState } from "react";
import { registerUser } from "@/lib/api";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";
import { safeAuthRedirect } from "@/util/authRedirect";

interface RegistrationProps {
  setAuthMode: (mode: string) => void;
  // Called only if account creation succeeds but automatic sign-in fails.
  onSuccess?: () => void;
  returnTo?: string;
  inviteCode?: string;
}

const RegistrationForm: React.FC<RegistrationProps> = ({ setAuthMode, onSuccess, inviteCode, returnTo }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { login } = useAuth();
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "";

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage("");

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage("Please enter your first and last name.");
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setErrorMessage("Password must be between 8 and 128 characters.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    // The legacy API requires names; derive the account display name from
    // them. A public band/venue name is a separate, optional profile.
    const name = `${firstName.trim()} ${lastName.trim()}`;
    setIsSubmitting(true);
    try {
      await registerUser(firstName.trim(), lastName.trim(), name, normalizedEmail, password, "", [], inviteCode);
      setRegistrationSuccess(true);
      try {
        await login(normalizedEmail, password);
        // RegisterPage observes the auth session and redirects. Inline forms
        // remain on the event page, which observes the same session.
      } catch {
        // The account already exists. Never ask the user to register again.
        // Show a sign-in action until they explicitly continue.
        setIsSubmitting(false);
      }
    } catch (error: any) {
      setErrorMessage(error?.message || "There was an error registering.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startGoogleLogin = () => {
    const redirect = safeAuthRedirect(returnTo ?? router.asPath);
    const params = new URLSearchParams({ redirect });
    if (email.trim()) {
      params.set("login_hint", email.trim().toLowerCase());
    }
    window.location.href = `${apiBaseUrl}/api/auth/google/start?${params.toString()}`;
  };

  if (registrationSuccess) {
    return (
      <div className="space-y-2 rounded-2xl border border-accent/40 bg-accent/10 p-5 text-center text-sm text-link">
        <p role="status" className="text-base font-semibold text-link">Account created!</p>
        {isSubmitting ? (
          <p className="text-xs text-link">Signing you in…</p>
        ) : (
          <>
            <p className="text-xs text-link">If you’re not signed in yet, continue to sign in with your new account.</p>
            <button
              type="button"
              onClick={() => onSuccess ? onSuccess() : setAuthMode("login")}
              className="w-full rounded-lg bg-accent px-3 py-2 font-semibold text-accent-contrast"
            >
              Sign in
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={handleRegister}>
      {inviteCode && (
        <div className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-link">
          You&apos;re using invite <strong className="text-link">{inviteCode}</strong>. Use email signup below to apply the invite.
        </div>
      )}
      <button
        type="button"
        onClick={startGoogleLogin}
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center rounded-lg border border-line bg-subtle px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-accent/40 hover:bg-subtle"
      >
        Continue with Google
      </button>
      <p className="text-center text-[11px] leading-5 text-muted">
        Google signup uses identity only. It does not request Google Calendar access.
      </p>

      <div className="relative py-1 text-center">
        <span className="bg-surface px-3 text-[11px] uppercase tracking-[0.18em] text-muted">or</span>
        <div className="absolute left-0 right-0 top-1/2 -z-10 border-t border-line" />
      </div>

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
        <label htmlFor="password" className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 pr-12 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          Use at least 8 characters. A unique password or passphrase is best.
        </p>

      </div>

      {errorMessage && (
        <div role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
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
