import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";

import { logout, meQuery } from "../../api/admin";
import { RESOURCES } from "../../components/dashboard/resources";
import { ThemeToggle } from "../../components/ui/ThemeToggle";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2 text-sm ${isActive ? "bg-primary/20 font-semibold text-ink" : "text-muted hover:text-ink"}`;

// In production the dashboard is on its own subdomain (logindash.<domain>);
// the public site is the bare domain. Locally both are the same origin.
const PUBLIC_SITE = window.location.hostname.startsWith("logindash.")
  ? `https://${window.location.hostname.slice("logindash.".length)}/`
  : "/";

export function DashboardLayout() {
  const qc = useQueryClient();
  const location = useLocation();
  const { data: me, isPending } = useQuery(meQuery);
  const out = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      qc.clear();
      window.location.assign("/dashboard/login");
    },
  });

  if (isPending) return <div className="min-h-svh" aria-busy="true" />;
  if (!me?.authenticated || !me.otp_verified) {
    return <Navigate to="/dashboard/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[15rem_1fr]">
      <title>Dashboard</title>
      <meta name="robots" content="noindex, nofollow" />
      <aside className="glass border-r border-line p-4 lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto">
        <div className="flex items-center justify-between">
          <p className="font-display text-lg font-bold">Dashboard</p>
          <ThemeToggle />
        </div>
        <nav aria-label="Dashboard" className="mt-6 grid gap-6">
          <ul className="grid gap-1">
            <li>
              <NavLink end to="/dashboard" className={linkClass}>
                Overview
              </NavLink>
            </li>
            <li>
              <NavLink to="/dashboard/messages" className={linkClass}>
                Messages
              </NavLink>
            </li>
          </ul>
          <div>
            <p className="px-3 text-xs text-muted">Content</p>
            <ul className="mt-1 grid gap-1">
              {RESOURCES.map((r) => (
                <li key={r.key}>
                  <NavLink to={`/dashboard/content/${r.key}`} className={linkClass}>
                    {r.title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
          <ul className="grid gap-1">
            <li>
              <NavLink to="/dashboard/profile" className={linkClass}>
                Profile
              </NavLink>
            </li>
            <li>
              <NavLink to="/dashboard/settings" className={linkClass}>
                Site settings
              </NavLink>
            </li>
            <li>
              <NavLink to="/dashboard/security" className={linkClass}>
                Security
              </NavLink>
            </li>
            <li>
              <a
                href={PUBLIC_SITE}
                target="_blank"
                rel="noopener"
                className="block rounded-lg px-3 py-2 text-sm text-muted hover:text-ink"
              >
                View live site
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={() => out.mutate()}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm text-muted hover:text-ink"
              >
                Sign out {me.username}
              </button>
            </li>
          </ul>
        </nav>
      </aside>
      <main id="main" className="p-5 sm:p-10">
        <Outlet />
      </main>
    </div>
  );
}
