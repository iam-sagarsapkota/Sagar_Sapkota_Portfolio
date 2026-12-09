import { useEffect, useState } from "react";

import { safeMediaUrl } from "../../lib/safeUrl";
import { prepareImage, sizeError } from "../../lib/uploads";

const ASPECTS = [
  { label: "Original", value: 0 },
  { label: "Square", value: 1 },
  { label: "Portrait 4:5", value: 4 / 5 },
  { label: "Wide 16:10", value: 16 / 10 },
  { label: "Share card 1.91:1", value: 1200 / 630 },
];

export function ImageInput({
  id,
  current,
  accept = "image/png,image/jpeg,image/webp,image/gif,image/avif",
  pdf = false,
  defaultAspect = 0,
  onChange,
}: {
  id: string;
  current: string | null;
  accept?: string;
  pdf?: boolean;
  defaultAspect?: number;
  onChange: (value: File | null | undefined) => void;
}) {
  const [source, setSource] = useState<File | null>(null);
  const [aspect, setAspect] = useState(defaultAspect);
  const [preview, setPreview] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!source || pdf) return;
    let url = "";
    let cancelled = false;
    prepareImage(source, aspect).then(
      (f) => {
        if (cancelled) return;
        const tooBig = sizeError(f);
        setProblem(tooBig);
        if (tooBig) {
          onChange(undefined); // keep the saved image; nothing to upload
          return;
        }
        url = URL.createObjectURL(f);
        setPreview(url);
        onChange(f);
      },
      () => {
        if (!cancelled) setProblem("This image could not be read. Try a JPG, PNG or WebP file.");
      },
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // onChange is stable enough for this widget; re-run only on file/aspect change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, aspect, pdf]);

  const shown = safeMediaUrl(preview ?? (cleared ? null : current));
  const currentPdf = safeMediaUrl(current);
  return (
    <div className="grid gap-3">
      {!pdf && shown && (
        <img
          src={shown}
          alt="Preview"
          className="max-h-48 w-fit rounded-xl border border-line object-contain"
        />
      )}
      {pdf && currentPdf && !cleared && !source && (
        <a
          href={currentPdf}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-primary underline"
        >
          Current PDF
        </a>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={id}
          type="file"
          accept={pdf ? "application/pdf" : accept}
          className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-[#1a1c3a]"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setCleared(false);
            setProblem(null);
            if (pdf) {
              const tooBig = f ? sizeError(f) : null;
              setProblem(tooBig);
              onChange(tooBig ? undefined : (f ?? undefined));
            } else setSource(f);
          }}
        />
        {!pdf && source && (
          <label className="flex items-center gap-2 text-sm">
            Crop
            <select
              className="field w-auto py-1.5"
              value={aspect}
              onChange={(e) => setAspect(Number(e.target.value))}
            >
              {ASPECTS.map((a) => (
                <option key={a.label} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {(current || source) && (
          <button
            type="button"
            className="text-sm text-muted underline hover:text-ink"
            onClick={() => {
              setSource(null);
              setPreview(null);
              setCleared(true);
              setProblem(null);
              onChange(null);
            }}
          >
            Remove
          </button>
        )}
      </div>
      {problem && (
        <p className="field-error" role="alert">
          {problem}
        </p>
      )}
      <p className="text-xs text-muted">
        {pdf
          ? "PDF only, up to 5 MB."
          : "JPG, PNG, WebP, GIF or AVIF. Large photos are resized automatically and saved as WebP with photo metadata removed."}
      </p>
    </div>
  );
}
