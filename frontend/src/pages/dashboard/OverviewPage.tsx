import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { api } from "../../api/client";

interface Overview {
  unread_messages: number;
  total_messages: number;
  projects: number;
  published_projects: number;
  skills: number;
  messages_per_day: { day: string; count: number }[];
  recent_activity: {
    id: number;
    actor: string | null;
    action: string;
    model: string;
    timestamp: string;
  }[];
}

const when = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export function OverviewPage() {
  const { data } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => api<Overview>("/admin-api/overview/"),
  });
  if (!data) return <div aria-busy="true" />;
  const stats = [
    { label: "Unread messages", value: data.unread_messages, to: "/dashboard/messages" },
    {
      label: "Published projects",
      value: `${data.published_projects} of ${data.projects}`,
      to: "/dashboard/content/projects",
    },
    { label: "Skills", value: data.skills, to: "/dashboard/content/skills" },
  ];
  return (
    <div className="grid gap-10">
      <h1 className="font-display text-3xl font-bold">Overview</h1>
      <dl className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="glass rounded-md p-5 hover:border-primary">
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-1 font-display text-4xl font-bold">{s.value}</dd>
          </Link>
        ))}
      </dl>
      <section className="glass rounded-md p-5" aria-labelledby="chart-title">
        <h2 id="chart-title" className="font-display text-xl font-semibold">
          Messages in the last 30 days
        </h2>
        {data.messages_per_day.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No messages in the last 30 days.</p>
        ) : (
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <AreaChart data={data.messages_per_day}>
                <CartesianGrid stroke="var(--c-line)" vertical={false} />
                <XAxis dataKey="day" stroke="var(--c-muted)" fontSize={12} />
                <YAxis allowDecimals={false} stroke="var(--c-muted)" fontSize={12} width={30} />
                <Tooltip
                  contentStyle={{
                    background: "var(--c-surface-solid)",
                    border: "1px solid var(--c-line)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Messages"
                  stroke="var(--c-primary)"
                  fill="var(--c-primary)"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">
          Visitor numbers are in Cloudflare Web Analytics (cookie-free).
        </p>
      </section>
      <section aria-labelledby="activity-title">
        <h2 id="activity-title" className="font-display text-xl font-semibold">
          Recent activity
        </h2>
        <ul className="mt-4 grid gap-2">
          {data.recent_activity.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap justify-between gap-2 border-b border-line py-2 text-sm"
            >
              <span>
                <span className="font-medium">{a.actor ?? "Someone"}</span>{" "}
                {a.action.replace(/_/g, " ")}{" "}
                {a.model && <span className="text-muted">{a.model}</span>}
              </span>
              <time className="text-muted" dateTime={a.timestamp}>
                {when.format(new Date(a.timestamp))}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
