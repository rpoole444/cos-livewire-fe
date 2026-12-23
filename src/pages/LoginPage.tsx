import { useRouter } from "next/router";
import { useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import LoginForm from "@/components/login";
import { useAuth } from "@/context/AuthContext";
import { safeAuthRedirect } from "@/util/authRedirect";

const LoginPage = () => {
  const { user } = useAuth();
  const router = useRouter();
  const redirect = safeAuthRedirect(router.query.redirect);
  const inviteCode = typeof router.query.invite === "string" ? router.query.invite : undefined;

  // The page owns the post-auth navigation. The reusable form does not send
  // users to another route while this effect is already resolving the return.
  useEffect(() => {
    if (router.isReady && user) {
      void router.replace(redirect);
    }
  }, [user, redirect, router]);

  return (
    <>
      <Head>
        <title>Log In – Alpine Groove Guide</title>
      </Head>
      <section className="flex items-start justify-center bg-canvas px-4 py-10 sm:px-6 sm:py-16">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-link">
              Alpine Groove Guide
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Welcome back</h1>
            <p className="text-sm leading-relaxed text-muted">
              Sign in to your free account to manage your settings, submit shows or manage any music pages you own.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-subtle p-6 shadow-xl shadow-black/5 backdrop-blur sm:p-8">
            {router.isReady ? (
              <LoginForm returnTo={redirect} inviteCode={inviteCode} />
            ) : (
              <p role="status" className="text-sm text-muted">Loading sign-in…</p>
            )}
          </div>
          <p className="text-center text-xs text-muted">
            Need help?{" "}
            <Link href="/contact" className="text-link underline-offset-2 hover:text-link hover:underline">
              Contact us
            </Link>
          </p>
        </div>
      </section>
    </>
  );
};

export default LoginPage;
