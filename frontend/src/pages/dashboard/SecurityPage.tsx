import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError, api } from "../../api/client";

interface Device {
  id: number;
  name: string;
  confirmed: boolean;
}
interface SessionRow {
  id: number;
  user_agent: string;
  created_at: string;
  last_seen: string;
  is_current: boolean;
}
const when = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

function PasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const change = useMutation({
    mutationFn: (body: { current_password: string; new_password: string }) =>
      api("/auth/password/", { method: "POST", body }),
    onSuccess: () => window.location.assign("/dashboard/login"),
    onError: (e) => {
      const err = e as ApiError;
      setMsg({
        ok: false,
        text:
          err.fieldMessage("new_password") ?? err.fieldMessage("current_password") ?? err.message,
      });
    },
  });
  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (fd.get("new_password") !== fd.get("confirm"))
          return setMsg({ ok: false, text: "The new passwords don't match." });
        change.mutate({
          current_password: String(fd.get("current_password")),
          new_password: String(fd.get("new_password")),
        });
      }}
    >
      <div>
        <label className="label" htmlFor="current_password">
          Current password
        </label>
        <input
          id="current_password"
          name="current_password"
          type="password"
          autoComplete="current-password"
          className="field"
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="new_password">
          New password
        </label>
        <input
          id="new_password"
          name="new_password"
          type="password"
          autoComplete="new-password"
          minLength={14}
          className="field"
          required
        />
        <p className="mt-1 text-xs text-muted">
          At least 14 characters. You'll be signed out everywhere after changing it.
        </p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">
          Repeat new password
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          className="field"
          required
        />
      </div>
      <button className="btn btn-primary w-fit" disabled={change.isPending}>
        Change password
      </button>
      {msg && (
        <p role="alert" className={msg.ok ? "text-primary" : "field-error"}>
          {msg.text}
        </p>
      )}
    </form>
  );
}

function Devices() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin", "devices"],
    queryFn: () => api<Device[]>("/auth/devices/"),
  });
  const [pending, setPending] = useState<{ id: number; qr_png: string; config_url: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "devices"] });

  const start = useMutation({
    mutationFn: () =>
      api<{ id: number; qr_png: string; config_url: string }>("/auth/devices/", {
        method: "POST",
        body: { name: "Authenticator" },
      }),
    onSuccess: setPending,
  });
  const confirm = useMutation({
    mutationFn: (token: string) =>
      api(`/auth/devices/${pending!.id}/confirm/`, { method: "POST", body: { token } }),
    onSuccess: () => {
      setPending(null);
      setError("");
      refresh();
    },
    onError: (e) => setError((e as ApiError).message),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`/auth/devices/${id}/`, { method: "DELETE" }),
    onSuccess: refresh,
    onError: (e) => setError((e as ApiError).message),
  });

  return (
    <div className="grid gap-4">
      <ul className="grid gap-2">
        {data
          .filter((d) => d.confirmed)
          .map((d) => (
            <li key={d.id} className="glass flex items-center justify-between rounded-xl p-3">
              <span>{d.name}</span>
              <button
                type="button"
                className="text-sm text-muted underline hover:text-ink"
                onClick={() => window.confirm("Remove this authenticator?") && remove.mutate(d.id)}
              >
                Remove
              </button>
            </li>
          ))}
      </ul>
      {pending ? (
        <form
          className="glass grid max-w-md gap-4 rounded-md p-5"
          onSubmit={(e) => {
            e.preventDefault();
            confirm.mutate(String(new FormData(e.currentTarget).get("token")));
          }}
        >
          <p className="text-sm">
            Scan this code with your authenticator app, then enter the 6-digit code it shows.
          </p>
          <img
            src={pending.qr_png}
            alt="QR code for your authenticator app"
            className="w-48 rounded-lg bg-white p-2"
          />
          <details className="text-xs text-muted">
            <summary>Can't scan it?</summary>
            <p className="mt-2 break-all">{pending.config_url}</p>
          </details>
          <input
            name="token"
            className="field"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            aria-label="6-digit code"
          />
          <button className="btn btn-primary w-fit">Confirm authenticator</button>
        </form>
      ) : (
        <button type="button" className="btn btn-ghost w-fit" onClick={() => start.mutate()}>
          Add another authenticator
        </button>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function Sessions() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin", "sessions"],
    queryFn: () => api<SessionRow[]>("/auth/sessions/"),
  });
  const revoke = useMutation({
    mutationFn: (id: number) => api(`/auth/sessions/${id}/`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "sessions"] }),
  });
  return (
    <ul className="grid gap-2">
      {data.map((s) => (
        <li
          key={s.id}
          className="glass flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 text-sm"
        >
          <div className="min-w-0">
            <p className="truncate font-medium">{s.user_agent || "Unknown browser"}</p>
            <p className="text-muted">
              Signed in {when.format(new Date(s.created_at))} · last active{" "}
              {when.format(new Date(s.last_seen))}
            </p>
          </div>
          {s.is_current ? (
            <span className="text-primary">This browser</span>
          ) : (
            <button
              type="button"
              className="btn btn-ghost py-1.5 text-sm"
              onClick={() => revoke.mutate(s.id)}
            >
              Sign out
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SecurityPage() {
  return (
    <div className="grid max-w-3xl gap-12">
      <h1 className="font-display text-3xl font-bold">Security</h1>
      <section aria-labelledby="pw">
        <h2 id="pw" className="mb-4 font-display text-xl font-semibold">
          Password
        </h2>
        <PasswordForm />
      </section>
      <section aria-labelledby="2fa">
        <h2 id="2fa" className="mb-4 font-display text-xl font-semibold">
          Two-factor authentication
        </h2>
        <Devices />
      </section>
      <section aria-labelledby="sess">
        <h2 id="sess" className="mb-4 font-display text-xl font-semibold">
          Active sessions
        </h2>
        <Sessions />
      </section>
    </div>
  );
}
