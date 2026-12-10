import { FaGithub } from "react-icons/fa6";

import type { OngoingProject } from "../../api/types";
import { timeAgo } from "../../lib/format";
import { Window } from "../wm/Window";

const ACTIVE_DAYS = 7;

function isActive(iso: string | null | undefined): boolean {
  if (!iso) return false;
  return Date.now() - new Date(iso).getTime() < ACTIVE_DAYS * 24 * 3600 * 1000;
}

function Progress({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between font-mono text-xs">
        <span className="text-muted">progress</span>
        <span className="font-semibold text-ink">{v}%</span>
      </div>
      <div
        className="wip-track mt-1.5"
        role="progressbar"
        aria-label={`${label} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v}
      >
        <div className="wip-fill" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

function OngoingCard({ item }: { item: OngoingProject }) {
  const gh = item.github;
  const name = item.repo.split("/")[1] ?? item.repo;
  const active = isActive(gh?.last_commit_at);
  return (
    <article className="win flex flex-col">
      <div className="win-bar justify-between" aria-hidden="true">
        <span className="truncate">~/wip/{name}</span>
        {active && (
          <span className="wip-live">
            <span className="wip-dot" /> active
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-semibold">{item.title}</h3>
        <a
          href={item.repo_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex max-w-full items-center gap-1.5 self-start font-mono text-xs text-muted hover:text-accent"
        >
          <FaGithub aria-hidden="true" className="shrink-0" />
          <span className="truncate">{item.repo}</span>
        </a>
        {item.description && <p className="mt-3 text-muted">{item.description}</p>}

        <Progress value={item.progress} label={item.title} />

        {gh ? (
          <div className="mt-5 border-t border-line pt-4">
            <p className="font-mono text-xs text-muted">
              <span className="text-ink">{gh.total_commits.toLocaleString("en")}</span> commits
              {gh.last_commit_at && <> · last push {timeAgo(gh.last_commit_at)}</>}
            </p>
            {gh.commits.length > 0 && (
              <ul className="mt-3 space-y-1.5 font-mono text-xs" aria-label="Latest commits">
                {gh.commits.map((c) => (
                  <li key={c.sha} className="flex items-baseline gap-2">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-accent hover:underline"
                      aria-label={`Commit ${c.sha}: ${c.message}`}
                    >
                      {c.sha}
                    </a>
                    <span className="min-w-0 flex-1 truncate" title={c.message}>
                      {c.message}
                    </span>
                    <span className="hidden shrink-0 text-muted sm:inline">{timeAgo(c.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <p className="mt-5 border-t border-line pt-4 font-mono text-xs text-muted">
            Commit history is unavailable right now.
          </p>
        )}
      </div>
    </article>
  );
}

export function Ongoing({ items }: { items: OngoingProject[] }) {
  return (
    <Window id="wip" title="git log --oneline ~/wip" labelledBy="wip-title">
      <h2 id="wip-title" className="section-title">
        Currently building
      </h2>
      {/* Two per row once there are two; a single project uses the full width. */}
      <div className={`mt-10 grid grid-cols-1 gap-6 ${items.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {items.map((item) => (
          <OngoingCard key={item.id} item={item} />
        ))}
      </div>
    </Window>
  );
}
