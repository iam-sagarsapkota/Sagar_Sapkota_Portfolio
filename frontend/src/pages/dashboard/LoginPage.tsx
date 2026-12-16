import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { login, verifyOtp } from "../../api/admin";
import { ApiError } from "../../api/client";

export function LoginPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState<"password" | "otp">("password");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [noDevice, setNoDevice] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "The server didn't respond. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const onPassword = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    run(async () => {
      const res = await login(String(fd.get("email")), String(fd.get("password")));
      setNoDevice(!res.has_device);
      setStep("otp");
    });
  };

  const onOtp = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("token")).replace(/\s/g, "");
    run(async () => {
      await verifyOtp(token);
      await qc.invalidateQueries({ queryKey: ["auth"] });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from?.startsWith("/dashboard") ? from : "/dashboard", { replace: true });
    });
  };

  return (
    <main className="grid min-h-svh place-items-center p-5">
      <title>Sign in</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="glass w-full max-w-sm rounded-md p-8">
        <h1 className="font-display text-3xl font-bold">
          {step === "password" ? "Sign in" : "Two-factor check"}
        </h1>
        {step === "password" ? (
          <form className="mt-6 grid gap-4" onSubmit={onPassword}>
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="field"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="field"
                autoComplete="current-password"
                required
              />
            </div>
            <button className="btn btn-primary justify-center" disabled={busy}>
              {busy ? "Checking…" : "Continue"}
            </button>
          </form>
        ) : (
          <form className="mt-6 grid gap-4" onSubmit={onOtp}>
            {noDevice ? (
              <p className="text-sm text-muted">
                This account has no authenticator yet. On the server, run{" "}
                <code className="text-ink">python manage.py setup_totp &lt;username&gt;</code> and
                scan the QR code.
              </p>
            ) : (
              <p className="text-sm text-muted">
                Enter the 6-digit code from your authenticator app.
              </p>
            )}
            <div>
              <label className="label" htmlFor="token">
                Code
              </label>
              <input
                id="token"
                name="token"
                className="field text-center text-2xl tracking-[0.4em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
              />
            </div>
            <button className="btn btn-primary justify-center" disabled={busy}>
              {busy ? "Verifying…" : "Verify and sign in"}
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="field-error mt-4">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
