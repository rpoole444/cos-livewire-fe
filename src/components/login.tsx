"use client";

import { useAuth } from "../context/AuthContext";
import "../styles/globals.css";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { authPageHref, safeAuthRedirect } from "@/util/authRedirect";

interface LoginFormProps {
  setAuthMode?: (mode: string) => void;
  returnTo?: string;
  inviteCode?: string;
}

const LoginForm: React.FC<LoginFormProps> = ({
  setAuthMode,
  returnTo,
  inviteCode,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const router = useRouter();
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "";

  const startGoogleLogin = () => {
    const redirect = safeAuthRedirect(returnTo ?? router.asPath);
    const params = new URLSearchParams({ redirect });
    if (email.trim()) {
      params.set("login_hint", email.trim().toLowerCase());
    }
    window.location.href = `${apiBaseUrl}/api/auth/google/start?${params.toString()}`;
  };

  useEffect(() => {
    if (!router.isReady || router.query.googleLogin !== "error") return;
    const message = typeof router.query.message === "string"
      ? router.query.message
      : "Google login could not be completed. Please try again or use email and password.";
    setErrorMessage(message);
  }, [router.isReady, router.query.googleLogin, router.query.message]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage("");

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      // Standalone LoginPage redirects after the auth session is available.
      // Inline login updates its host page without losing the current event.
    } catch (error: any) {
      const msg = (error?.message?.includes("401") || error?.message?.includes("Unauthorized"))
        ? "Invalid email or password."
        : error?.message || "Something went wrong. Please try again.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
          {errorMessage}
        </div>
      )}
      <form className="space-y-4" onSubmit={handleLogin}>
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
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 pr-12 text-sm text-foreground placeholder:text-muted focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/40"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-link hover:text-link"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center rounded-lg bg-accent px-3 py-2.5 text-sm font-semibold text-accent-contrast shadow-lg shadow-emerald-500/40 transition hover:-translate-y-[1px] hover:bg-accent active:translate-y-0"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <div className="relative py-1 text-center">
        <span className="bg-surface px-3 text-[11px] uppercase tracking-[0.18em] text-muted">or</span>
        <div className="absolute left-0 right-0 top-1/2 -z-10 border-t border-line" />
      </div>
      <button
        type="button"
        onClick={startGoogleLogin}
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm font-semibold text-foreground transition hover:border-accent/40 hover:bg-subtle"
      >
        Continue with Google
      </button>
      <p className="text-center text-[11px] leading-5 text-muted">
        Google login only uses your name and email. Calendar access is requested separately if you choose calendar import.
      </p>
      <div className="text-right">
        <Link href="/forgot-password" className="text-xs text-link underline-offset-2 hover:text-link hover:underline">
          Forgot your password?
        </Link>
      </div>
      {setAuthMode ? (
        <p className="text-center text-xs text-muted">
          Need an account?{" "}
          <button
            onClick={() => setAuthMode("register")}
            className="text-link underline-offset-2 hover:text-link hover:underline"
          >
            Register
          </button>
        </p>
      ) : (
        <p className="text-center text-xs text-muted">
          Don&apos;t have an account?{" "}
          <Link href={authPageHref("register", returnTo ?? router.asPath, inviteCode)} className="text-link underline-offset-2 hover:text-link hover:underline">
            Create one
          </Link>
        </p>
      )}
    </div>
  );
};

export default LoginForm;
