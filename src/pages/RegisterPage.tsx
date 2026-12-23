import { useRouter } from "next/router";
import { useEffect } from "react";
import Head from "next/head";
import RegistrationForm from "@/components/registration";
import { useAuth } from "@/context/AuthContext";
import { authPageHref, safeAuthRedirect } from "@/util/authRedirect";

const RegisterPage = () => {
  const { user } = useAuth();
  const router = useRouter();
  const redirect = safeAuthRedirect(router.query.redirect);
  const invite = router.query.invite;
  const inviteCode = typeof invite === "string" ? invite : undefined;

  useEffect(() => {
    if (router.isReady && user) {
      void router.replace(redirect);
    }
  }, [user, redirect, router]);

  const loginHref = authPageHref("login", redirect, inviteCode);
  const creatingPublicPage = /^\/(artist-signup|venue-signup)(?:[?#]|$)/.test(redirect);

  return (
    <>
      <Head>
        <title>Join – Alpine Groove Guide</title>
      </Head>
      <section className="flex items-start justify-center bg-canvas px-4 py-10 sm:px-6 sm:py-16">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-link">
              Alpine Groove Guide
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Create your free account</h1>
            <p className="text-sm leading-relaxed text-muted">
              {creatingPublicPage
                ? "Give your music or venue a home. Start with a private account, then create your free public page."
                : "Join our local music community. Your private account is free, and you don’t need to be a musician."}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-subtle p-6 shadow-xl shadow-black/5 backdrop-blur sm:p-8">
            {router.isReady ? (
              <RegistrationForm
                setAuthMode={(mode) => {
                  if (mode === "login") void router.push(loginHref);
                }}
                inviteCode={inviteCode}
                returnTo={redirect}
                onSuccess={() => { void router.replace(loginHref); }}
              />
            ) : (
              <p role="status" className="text-sm text-muted">Loading account setup…</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

export default RegisterPage;
