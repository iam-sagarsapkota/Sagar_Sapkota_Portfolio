import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useMemo, useState } from "react";

import { adminListQuery, type Row } from "../../api/admin";
import { ApiError } from "../../api/client";
import { SKILL_ICONS } from "../../lib/skillIcons";
import { SOCIAL_ICONS } from "../../lib/socialIcons";
import { IconPicker } from "./IconPicker";
import { ImageInput } from "./ImageInput";
import type { FieldDef } from "./resources";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

const SOCIAL_PICKER = Object.fromEntries(
  Object.entries(SOCIAL_ICONS).map(([k, Icon]) => [k, { Icon, label: k }]),
);

function RelationOptions({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const { data = [] } = useQuery(adminListQuery(field.source!.resource));
  const label = (r: Row) => String(r[field.source!.labelKey] || `#${r.id}`);
  if (field.type === "fk") {
    return (
      <select
        id={field.name}
        className="field"
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">Choose…</option>
        {data.map((r) => (
          <option key={r.id} value={r.id}>
            {label(r)}
          </option>
        ))}
      </select>
    );
  }
  const selected = new Set((value as number[] | undefined) ?? []);
  return (
    <fieldset id={field.name} className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
      <legend className="sr-only">{field.label}</legend>
      {data.length === 0 && (
        <p className="text-sm text-muted">Nothing to choose yet. Add some first.</p>
      )}
      {data.map((r) => (
        <label
          key={r.id}
          className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${selected.has(r.id) ? "border-accent bg-accent text-[#1a1c3a]" : "border-line"}`}
        >
          <input
            type="checkbox"
            className="sr-only"
            checked={selected.has(r.id)}
            onChange={(e) => {
              const next = new Set(selected);
              if (e.target.checked) next.add(r.id);
              else next.delete(r.id);
              onChange([...next]);
            }}
          />
          {label(r)}
        </label>
      ))}
    </fieldset>
  );
}

function toLocalInput(iso: unknown): string {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function ResourceForm({
  fields,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  fields: FieldDef[];
  initial: Record<string, unknown>;
  submitLabel: string;
  onSubmit: (changes: Record<string, unknown>) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [changed, setChanged] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (name: string, v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    setChanged((s) => ({ ...s, [name]: v }));
    setSaved(false);
  };

  const missing = useMemo(
    () =>
      fields
        .filter(
          (f) =>
            f.required && f.type !== "image" && (values[f.name] === "" || values[f.name] == null),
        )
        .map((f) => f.name),
    [fields, values],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missing.length) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit(changed);
      setChanged({});
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, null));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
      {fields.map((f) => {
        const v = values[f.name];
        const fieldErr = error?.fieldMessage(f.name);
        const showRequired =
          f.required && missing.includes(f.name) && Object.keys(changed).length > 0;
        const common = {
          id: f.name,
          "aria-invalid": !!fieldErr,
          "aria-describedby": `${f.name}-help`,
        };
        let input: React.ReactNode;
        switch (f.type) {
          case "textarea":
            input = (
              <textarea
                {...common}
                rows={4}
                className="field"
                maxLength={f.max}
                value={String(v ?? "")}
                onChange={(e) => set(f.name, e.target.value)}
              />
            );
            break;
          case "richtext":
            input = (
              <Suspense fallback={<div className="field min-h-48" />}>
                <RichTextEditor
                  id={f.name}
                  value={String(v ?? "")}
                  onChange={(html) => set(f.name, html)}
                />
              </Suspense>
            );
            break;
          case "number":
            input = (
              <input
                {...common}
                type="number"
                className="field w-40"
                min={f.min}
                max={f.max}
                value={v == null ? "" : String(v)}
                onChange={(e) => set(f.name, e.target.value === "" ? 0 : Number(e.target.value))}
              />
            );
            break;
          case "boolean":
            input = (
              <input
                {...common}
                type="checkbox"
                className="size-5 accent-[var(--c-accent)]"
                checked={Boolean(v)}
                onChange={(e) => set(f.name, e.target.checked)}
              />
            );
            break;
          case "date":
            input = (
              <input
                {...common}
                type="date"
                className="field w-48"
                value={String(v ?? "")}
                onChange={(e) => set(f.name, e.target.value || null)}
              />
            );
            break;
          case "datetime":
            input = (
              <input
                {...common}
                type="datetime-local"
                className="field w-64"
                value={toLocalInput(v)}
                onChange={(e) =>
                  set(f.name, e.target.value ? new Date(e.target.value).toISOString() : null)
                }
              />
            );
            break;
          case "color":
            input = (
              <div className="flex items-center gap-3">
                <input
                  {...common}
                  type="color"
                  className="h-10 w-16 rounded"
                  value={String(v || "#8b9cff")}
                  onChange={(e) => set(f.name, e.target.value)}
                />
                <span className="text-sm text-muted">{String(v ?? "")}</span>
              </div>
            );
            break;
          case "image":
          case "pdf":
            input = (
              <ImageInput
                id={f.name}
                pdf={f.type === "pdf"}
                current={(v as string) ?? null}
                defaultAspect={f.aspect}
                onChange={(file) => file !== undefined && set(f.name, file)}
              />
            );
            break;
          case "list":
            input = (
              <textarea
                {...common}
                rows={4}
                className="field"
                value={((v as string[] | undefined) ?? []).join("\n")}
                onChange={(e) =>
                  set(
                    f.name,
                    e.target.value
                      .split("\n")
                      .map((s) => s.trimStart())
                      .filter((s, i, a) => s !== "" || i === a.length - 1),
                  )
                }
                onBlur={(e) =>
                  set(
                    f.name,
                    e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
            );
            break;
          case "skill-icon":
            input = (
              <IconPicker
                id={f.name}
                value={String(v ?? "")}
                onChange={(s) => set(f.name, s)}
                icons={SKILL_ICONS}
              />
            );
            break;
          case "social-icon":
            input = (
              <IconPicker
                id={f.name}
                value={String(v ?? "")}
                onChange={(s) => set(f.name, s)}
                icons={SOCIAL_PICKER}
              />
            );
            break;
          case "select":
            input = (
              <select
                {...common}
                className="field w-auto"
                value={String(v ?? "")}
                onChange={(e) => set(f.name, e.target.value)}
              >
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
            break;
          case "fk":
          case "m2m":
            input = <RelationOptions field={f} value={v} onChange={(nv) => set(f.name, nv)} />;
            break;
          default:
            input = (
              <input
                {...common}
                type={f.type === "email" ? "email" : f.type === "url" ? "url" : "text"}
                className="field"
                maxLength={f.max}
                value={String(v ?? "")}
                onChange={(e) => set(f.name, e.target.value)}
              />
            );
        }
        return (
          <div
            key={f.name}
            className={
              f.type === "boolean" ? "flex flex-row-reverse items-center justify-end gap-3" : ""
            }
          >
            <label className={f.type === "boolean" ? "font-medium" : "label"} htmlFor={f.name}>
              {f.label}
              {f.required && <span className="text-accent"> *</span>}
            </label>
            {input}
            {f.help && f.type !== "boolean" && (
              <p id={`${f.name}-help`} className="mt-1 text-xs text-muted">
                {f.help}
              </p>
            )}
            {fieldErr && <p className="field-error">{fieldErr}</p>}
            {showRequired && !fieldErr && <p className="field-error">{f.label} is required.</p>}
          </div>
        );
      })}

      <div
        className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-bg/90 py-4 backdrop-blur"
        aria-live="polite"
      >
        <button type="submit" className="btn btn-primary" disabled={saving || missing.length > 0}>
          {saving ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        {saved && <span className="text-sm text-primary">Saved</span>}
        {error && !error.fields && <span className="field-error">{error.message}</span>}
        {error?.fields && (
          <span className="field-error">Fix the highlighted fields and save again.</span>
        )}
      </div>
    </form>
  );
}
