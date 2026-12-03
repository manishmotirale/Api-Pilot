"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Check, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

function SignInContent() {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const rawReturnUrl = searchParams.get("returnUrl") || "/";
  const callbackURL =
    rawReturnUrl.startsWith("/") && !rawReturnUrl.startsWith("//")
      ? rawReturnUrl
      : "/";

  const handleSocialLogin = async (provider: "google" | "github") => {
    try {
      setIsLoading(provider);

      const res = await signIn.social({
        provider,
        callbackURL,
      });

      if (res?.error) {
        toast.error(
          res.error.message ||
            `Failed to sign in with ${provider}. Please try again.`,
        );
        setIsLoading(null);
      }
    } catch (error) {
      console.error(`${provider} login error:`, error);
      toast.error(`Failed to sign in with ${provider}. Please try again.`);
      setIsLoading(null);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090b10] text-white">
      {/* Subtle Ambient Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-indigo-600/15 blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 h-[480px] w-[480px] rounded-full bg-cyan-500/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      {/* Navbar */}
      <header className="relative z-20 flex h-16 items-center justify-between px-6 lg:px-10">
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#131722]">
            <Image
              src="/ApiPilot.gif"
              alt="API Pilot"
              width={26}
              height={26}
              unoptimized
              className="h-6 w-6 object-contain"
            />
          </div>
          <p className="text-base font-bold tracking-tight text-white">
            API<span className="text-indigo-400">Pilot</span>
          </p>
        </Link>

        <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs text-zinc-400 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          All systems operational
        </div>
      </header>

      {/* Main */}
      <section className="relative z-10 flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 pb-12">
        <div className="grid w-full max-w-5xl items-center gap-16 lg:grid-cols-[1fr_410px]">
          {/* Left Marketing Column */}
          <div className="hidden lg:block">
            <div className="max-w-lg">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Modern API Development Workspace
              </div>

              <h1 className="text-5xl font-bold leading-[1.08] tracking-tight text-white">
                Your APIs.
                <br />
                <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
                  Zero friction.
                </span>
              </h1>

              <p className="mt-5 text-sm leading-6 text-zinc-400">
                Test REST & WebSocket APIs, organize collections, manage
                environments, generate code snippets, and collaborate with your
                team from one fast workspace.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3">
                {[
                  "REST & WebSocket testing",
                  "Collections & environments",
                  "AI payload generation",
                  "Code snippet exports",
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 text-xs text-zinc-300"
                  >
                    <div className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500/15">
                      <Check className="h-2.5 w-2.5 text-indigo-400" />
                    </div>
                    {feature}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sign-In Card */}
          <div className="w-full max-w-[410px] mx-auto">
            <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0e1118]/95 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-8">
              <div className="flex justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] bg-[#131722]">
                  <Image
                    src="/ApiPilot.gif"
                    alt="API Pilot"
                    width={36}
                    height={36}
                    unoptimized
                    className="h-8 w-8 object-contain"
                  />
                </div>
              </div>

              <div className="mt-5 text-center">
                <h2 className="text-xl font-semibold tracking-tight text-white">
                  Sign in to API Pilot
                </h2>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Continue with your developer account
                </p>
              </div>

              <div className="mt-7 space-y-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isLoading !== null}
                  onClick={() => handleSocialLogin("google")}
                  className="h-11 w-full gap-2.5 rounded-xl border-white/[0.1] bg-[#131722] text-sm font-medium text-zinc-200 hover:border-white/[0.18] hover:bg-[#191f2e] hover:text-white"
                >
                  {isLoading === "google" ? <LoadingSpinner /> : <GoogleIcon />}
                  {isLoading === "google"
                    ? "Connecting..."
                    : "Continue with Google"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={isLoading !== null}
                  onClick={() => handleSocialLogin("github")}
                  className="h-11 w-full gap-2.5 rounded-xl border-white/[0.1] bg-[#131722] text-sm font-medium text-zinc-200 hover:border-white/[0.18] hover:bg-[#191f2e] hover:text-white"
                >
                  {isLoading === "github" ? <LoadingSpinner /> : <GithubIcon />}
                  {isLoading === "github"
                    ? "Connecting..."
                    : "Continue with GitHub"}
                </Button>
              </div>

              <div className="mt-6 rounded-xl border border-white/[0.06] bg-[#0b0e14] p-3.5">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div>
                    <p className="text-xs font-medium text-zinc-200">
                      OAuth 2.0 Protected
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                      Your credentials are never stored. Sessions are encrypted
                      end-to-end.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#090b10]" />
      }
    >
      <SignInContent />
    </Suspense>
  );
}

function LoadingSpinner() {
  return (
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-white" />
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21.805 12.23c0-.79-.07-1.55-.23-2.27H12v4.3h5.5a4.7 4.7 0 01-2.04 3.08v2.56h3.3c1.93-1.78 3.045-4.4 3.045-7.67z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.76 0 5.07-.91 6.76-2.46l-3.3-2.56c-.91.61-2.07.97-3.46.97-2.66 0-4.91-1.8-5.72-4.22H2.87v2.64A10.2 10.2 0 0012 22z"
        fill="#34A853"
      />
      <path
        d="M6.28 13.73A6.1 6.1 0 016 12c0-.6.1-1.19.28-1.73V7.63H2.87A10 10 0 002 12c0 1.61.39 3.13 1.08 4.37l3.2-2.64z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.05c1.5 0 2.84.52 3.9 1.54l2.92-2.92C17.06 3.04 14.76 2 12 2a10.2 10.2 0 00-9.13 5.63l3.41 2.64C7.09 7.85 9.34 6.05 12 6.05z"
        fill="#EA4335"
      />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-2.13c-3.2.7-3.87-1.35-3.87-1.35-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18A11.1 11.1 0 0112 6.1c.98 0 1.96.13 2.88.38 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.25 5.67.41.36.78 1.08.78 2.18v3.06c0 .3.2.66.79.55A11.51 11.51 0 0023.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}
