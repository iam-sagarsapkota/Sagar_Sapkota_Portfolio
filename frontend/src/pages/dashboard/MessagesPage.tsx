import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { Paged } from "../../api/admin";
import { api } from "../../api/client";

interface Message {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  is_spam: boolean;
  created_at: string;
}

const when = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const BOXES = [
  { key: "inbox", label: "Inbox" },
  { key: "unread", label: "Unread" },
  { key: "spam", label: "Spam" },
];

export function MessagesPage() {
  const qc = useQueryClient();
  const [box, setBox] = useState("inbox");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const { data } = useQuery({
    queryKey: ["admin", "messages", box, page],
    queryFn: () => api<Paged<Message>>(`/admin-api/messages/?box=${box}&page=${page}`),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: number; is_read?: boolean; is_spam?: boolean }) =>
      api(`/admin-api/messages/${id}/`, { method: "PATCH", body }),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`/admin-api/messages/${id}/`, { method: "DELETE" }),
    onSettled: refresh,
  });

  return (
    <section aria-labelledby="msg-title">
      <h1 id="msg-title" className="font-display text-3xl font-bold">
        Messages
      </h1>
      <div role="tablist" aria-label="Mailbox" className="mt-6 flex gap-2">
        {BOXES.map((b) => (
          <button
            key={b.key}
            role="tab"
            aria-selected={box === b.key}
            type="button"
            onClick={() => {
              setBox(b.key);
              setPage(1);
            }}
            className={`rounded-full border px-4 py-1.5 text-sm ${box === b.key ? "border-accent bg-accent text-[#1a1c3a]" : "border-line"}`}
          >
            {b.label}
          </button>
        ))}
      </div>
      {data && data.results.length === 0 && <p className="mt-8 text-muted">No messages here.</p>}
      <ul className="mt-6 grid gap-2">
        {data?.results.map((m) => (
          <li key={m.id} className="glass rounded-xl">
            <button
              type="button"
              className="flex w-full flex-wrap items-baseline justify-between gap-2 p-4 text-left"
              aria-expanded={open === m.id}
              onClick={() => {
                setOpen(open === m.id ? null : m.id);
                if (!m.is_read) update.mutate({ id: m.id, is_read: true });
              }}
            >
              <span className={m.is_read ? "" : "font-semibold"}>
                {!m.is_read && (
                  <span
                    className="mr-2 inline-block size-2 rounded-full bg-accent"
                    aria-label="Unread"
                  />
                )}
                {m.name} <span className="text-muted">— {m.subject || "No subject"}</span>
              </span>
              <time className="text-sm text-muted" dateTime={m.created_at}>
                {when.format(new Date(m.created_at))}
              </time>
            </button>
            {open === m.id && (
              <div className="border-t border-line p-4">
                <p className="text-sm text-muted">{m.email}</p>
                {/* Plain text rendering: visitor input is never treated as HTML. */}
                <p className="mt-3 whitespace-pre-wrap">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    className="btn btn-primary py-2 text-sm"
                    href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject || "your message"}`)}`}
                  >
                    Reply by email
                  </a>
                  <button
                    type="button"
                    className="btn btn-ghost py-2 text-sm"
                    onClick={() => update.mutate({ id: m.id, is_read: false })}
                  >
                    Mark unread
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost py-2 text-sm"
                    onClick={() => update.mutate({ id: m.id, is_spam: !m.is_spam })}
                  >
                    {m.is_spam ? "Not spam" : "Mark as spam"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost py-2 text-sm"
                    onClick={() =>
                      window.confirm("Delete this message? This can't be undone.") &&
                      remove.mutate(m.id)
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {data && (data.next || data.previous) && (
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!data.previous}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!data.next}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
