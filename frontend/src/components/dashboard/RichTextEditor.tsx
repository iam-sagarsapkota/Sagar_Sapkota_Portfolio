import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";

/** TipTap editor. Output is re-sanitized by the server (nh3) on save. */
export default function RichTextEditor({
  value,
  onChange,
  id,
}: {
  value: string;
  onChange: (html: string) => void;
  id: string;
}) {
  // Last HTML this editor emitted: lets us tell our own updates from external ones.
  const lastEmitted = useRef(value);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { protocols: ["https", "mailto"], openOnClick: false },
      }),
    ],
    content: value,
    injectCSS: false, // a <style> tag would violate the CSP
    editorProps: {
      attributes: {
        id,
        class: "prose-safe field min-h-48 focus:outline-none",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor: e }) => {
      lastEmitted.current = e.getHTML();
      onChange(lastEmitted.current);
    },
  });

  useEffect(() => {
    // StrictMode mounts twice: never touch an editor that was already destroyed.
    if (!editor || editor.isDestroyed || value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  if (!editor) return null;
  const btn = (label: string, active: boolean, run: () => void) => (
    <button
      type="button"
      onClick={run}
      aria-pressed={active}
      className={`rounded-md px-2.5 py-1 text-sm ${active ? "bg-primary text-[#1a1c3a]" : "hover:bg-surface"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="grid gap-2">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1">
        {btn("Bold", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run())}
        {btn("Italic", editor.isActive("italic"), () =>
          editor.chain().focus().toggleItalic().run(),
        )}
        {btn("Heading", editor.isActive("heading", { level: 2 }), () =>
          editor.chain().focus().toggleHeading({ level: 2 }).run(),
        )}
        {btn("Bullets", editor.isActive("bulletList"), () =>
          editor.chain().focus().toggleBulletList().run(),
        )}
        {btn("Numbers", editor.isActive("orderedList"), () =>
          editor.chain().focus().toggleOrderedList().run(),
        )}
        {btn("Quote", editor.isActive("blockquote"), () =>
          editor.chain().focus().toggleBlockquote().run(),
        )}
        {btn("Code", editor.isActive("codeBlock"), () =>
          editor.chain().focus().toggleCodeBlock().run(),
        )}
        {btn("Link", editor.isActive("link"), () => {
          const url = window.prompt(
            "Link address (https://…)",
            editor.getAttributes("link").href ?? "https://",
          );
          if (url === null) return;
          if (url === "") editor.chain().focus().unsetLink().run();
          else if (/^(https:|mailto:)/.test(url))
            editor.chain().focus().setLink({ href: url }).run();
        })}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
