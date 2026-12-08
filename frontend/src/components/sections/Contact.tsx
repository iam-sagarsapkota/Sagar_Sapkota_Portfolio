import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile } from "@marsidev/react-turnstile";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FaCheck, FaCopy } from "react-icons/fa6";

import { sendContact } from "../../api/public";
import { ApiError } from "../../api/client";
import type { SitePayload } from "../../api/types";
import { getSocialIcon } from "../../lib/socialIcons";
import { Magnetic } from "../ui/Magnetic";
import { type ContactValues, contactSchema } from "./contactSchema";

export function Contact({ site }: { site: SitePayload }) {
  const { profile, settings, social_links: links, turnstile_site_key: siteKey } = site;
  const [token, setToken] = useState("");
  const [copied, setCopied] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });

  const mutation = useMutation({
    mutationFn: (v: ContactValues) => sendContact({ ...v, turnstile_token: token }),
    onSuccess: () => reset(),
  });

  const copyEmail = async () => {
    await navigator.clipboard.writeText(profile.public_email);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const serverError = mutation.error instanceof ApiError ? mutation.error : null;

  return (
    <section id="contact" className="section" aria-labelledby="contact-title">
      <div className="container-page grid gap-14 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 id="contact-title" className="section-title">
            Let&apos;s build something together
          </h2>
          <p className="mt-5 max-w-[45ch] text-lg text-muted">
            Tell me about the project, the team and the timeline. I reply within two working days.
          </p>
          {profile.public_email && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href={`mailto:${profile.public_email}`} className="font-display text-xl font-semibold hover:text-primary">
                {profile.public_email}
              </a>
              <button type="button" onClick={copyEmail} className="btn btn-ghost py-2 text-sm" aria-live="polite">
                {copied ? <FaCheck aria-hidden /> : <FaCopy aria-hidden />}
                {copied ? "Copied" : "Copy email"}
              </button>
            </div>
          )}
          {links.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-3">
              {links.map((l) => {
                const Icon = getSocialIcon(l.icon_slug);
                return (
                  <li key={l.url}>
                    <Magnetic strength={0.4}>
                      <a
                        href={l.url}
                        target={l.url.startsWith("mailto:") ? undefined : "_blank"}
                        rel="noopener noreferrer"
                        aria-label={l.platform}
                        className="grid size-12 place-items-center rounded-full border border-line text-lg hover:border-accent hover:text-accent"
                      >
                        <Icon aria-hidden />
                      </a>
                    </Magnetic>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {settings.contact_form_enabled ? (
          <form className="glass grid gap-5 rounded-3xl p-6 sm:p-8" noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="c-name">Name</label>
                <input id="c-name" className="field" autoComplete="name" aria-invalid={!!errors.name} aria-describedby="c-name-err" {...register("name")} />
                {errors.name && <p id="c-name-err" className="field-error">{errors.name.message}</p>}
              </div>
              <div>
                <label className="label" htmlFor="c-email">Email</label>
                <input id="c-email" type="email" className="field" autoComplete="email" aria-invalid={!!errors.email} aria-describedby="c-email-err" {...register("email")} />
                {errors.email && <p id="c-email-err" className="field-error">{errors.email.message}</p>}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="c-subject">Subject (optional)</label>
              <input id="c-subject" className="field" {...register("subject")} />
              {errors.subject && <p className="field-error">{errors.subject.message}</p>}
            </div>
            <div>
              <label className="label" htmlFor="c-message">Message</label>
              <textarea id="c-message" rows={6} className="field resize-y" aria-invalid={!!errors.message} aria-describedby="c-message-err" {...register("message")} />
              {errors.message && <p id="c-message-err" className="field-error">{errors.message.message}</p>}
            </div>
            {/* Honeypot: hidden from people and assistive tech, bots fill it in. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
              <label htmlFor="c-website">Website</label>
              <input id="c-website" tabIndex={-1} autoComplete="off" {...register("website")} />
            </div>
            {siteKey && (
              <Turnstile siteKey={siteKey} onSuccess={setToken} onExpire={() => setToken("")} options={{ theme: "auto" }} />
            )}
            <div className="flex flex-wrap items-center gap-4" aria-live="polite">
              <button type="submit" className="btn btn-primary" disabled={mutation.isPending || !token}>
                {mutation.isPending ? "Sending…" : "Send message"}
              </button>
              {!token && <span className="text-sm text-muted">Complete the verification to send.</span>}
              {mutation.isSuccess && <p className="text-sm font-medium text-primary">Message sent. I&apos;ll reply soon.</p>}
              {serverError && (
                <p className="field-error">
                  {serverError.status === 429
                    ? "You've sent several messages already. Try again in an hour, or email me directly."
                    : serverError.message}
                </p>
              )}
            </div>
          </form>
        ) : (
          <p className="glass rounded-3xl p-8 text-muted">
            The contact form is closed right now. Email me at the address on the left.
          </p>
        )}
      </div>
    </section>
  );
}
