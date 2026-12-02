import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, List, ListOrdered, Quote, Minus, Link2,
  ImagePlus, Undo2, Redo2, RemoveFormatting, ChevronDown, Palette, Highlighter, Loader2, AlertCircle,
  AlignLeft, AlignCenter, Maximize2, Unlink, Heading2, Heading3, Check, X,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";

// Curated, readable swatches - the brand blue and amber plus a few neutrals.
const TEXT_COLORS = [
  ["#0c2d6b", "Brand blue"], ["#1e293b", "Charcoal"], ["#475569", "Slate"], ["#b91c1c", "Red"],
  ["#c2410c", "Orange"], ["#15803d", "Green"], ["#0369a1", "Sky"], ["#7e22ce", "Purple"],
];
const MARKS = [
  ["#fde68a", "Amber"], ["#bbf7d0", "Green"], ["#bae6fd", "Sky"], ["#fecdd3", "Rose"], ["#e9d5ff", "Lilac"], ["#e2e8f0", "Grey"],
];

const ImageWithAlign = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "left",
        parseHTML: (el) => el.getAttribute("data-align") || "left",
        renderHTML: (attrs) => ({ "data-align": attrs.align }),
      },
    };
  },
});

const BLOCKS = [
  { key: "p", label: "Paragraph", hint: "Plain text", run: (c) => c.setParagraph() },
  { key: "h2", label: "Heading", hint: "Large section title", run: (c) => c.setHeading({ level: 2 }) },
  { key: "h3", label: "Subheading", hint: "Medium title", run: (c) => c.setHeading({ level: 3 }) },
  { key: "ul", label: "Bulleted list", hint: "Simple list", run: (c) => c.toggleBulletList() },
  { key: "ol", label: "Numbered list", hint: "Steps in order", run: (c) => c.toggleOrderedList() },
  { key: "quote", label: "Quote", hint: "Call out a point", run: (c) => c.toggleBlockquote() },
  { key: "hr", label: "Divider", hint: "Horizontal line", run: (c) => c.setHorizontalRule() },
  { key: "img", label: "Image", hint: "Upload a photo", special: "image" },
];

function Btn({ active, disabled, title, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active ? true : undefined}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md px-1.5 text-sm text-slate-600 transition-colors hover:bg-concrete-200 hover:text-ink-900 disabled:opacity-35 disabled:hover:bg-transparent ${active ? "bg-ink-900/10 text-ink-900" : ""} ${className}`}
    >
      {children}
    </button>
  );
}
const Sep = () => <span className="mx-1 h-5 w-px bg-concrete-300" aria-hidden="true" />;

function Pop({ children, className = "" }) {
  return <div className={`absolute z-30 mt-1 rounded-md border border-concrete-200 bg-white p-2 shadow-overlay ${className}`}>{children}</div>;
}

function Swatches({ colors, onPick, onReset, current }) {
  return (
    <div className="w-44">
      <div className="grid grid-cols-4 gap-2">
        {colors.map(([hex, name]) => (
          <button
            key={hex}
            type="button"
            title={name}
            aria-label={name}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(hex)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-black/10"
            style={{ background: hex }}
          >
            {current === hex && <Check className="h-4 w-4 text-slate-800" />}
          </button>
        ))}
      </div>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onReset} className="mt-2 w-full rounded-md border border-concrete-200 py-1.5 text-xs font-semibold text-slate-600 hover:bg-concrete-50">
        Reset to default
      </button>
    </div>
  );
}

export default function RichTextEditor({ value, onChange, placeholder = "Start writing...", minHeight = 220, maxLength, error, id }) {
  const { token } = useAuth();
  const [menu, setMenu] = useState(null); // "block" | "color" | "mark" | "link"
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [link, setLink] = useState({ url: "", text: "", blank: true });
  const [slash, setSlash] = useState(null); // { top, left, query, index }
  const fileRef = useRef(null);
  const slashRef = useRef(null);
  const wrapRef = useRef(null);
  const editorRef = useRef(null);
  const lastEmitted = useRef(value || "");

  const uploadAndInsert = useCallback(
    async (file) => {
      if (!file?.type?.startsWith("image/")) return setUploadError("Choose an image file (JPG or PNG).");
      if (file.size > 5 * 1024 * 1024) return setUploadError("That image is over 5 MB. Choose a smaller one.");
      setUploadError(null);
      setUploading(true);
      try {
        const up = await api.uploadImage(file, token);
        editorRef.current?.chain().focus().setImage({ src: up.url, alt: file.name.replace(/\.[^.]+$/, ""), align: "left" }).run();
      } catch (err) {
        setUploadError(`Couldn't upload the image: ${err.message}`);
      } finally {
        setUploading(false);
      }
    },
    [token],
  );

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow" } },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      ImageWithAlign.configure({ inline: false }),
      Placeholder.configure({ placeholder }),
      CharacterCount.configure({ limit: maxLength || null }),
    ],
    [placeholder, maxLength],
  );

  const editor = useEditor({
    extensions,
    content: value || "",
    editorProps: {
      attributes: { id: id || "", class: "rich-content px-4 py-3 outline-none", style: `min-height:${minHeight}px`, "aria-label": "Content editor" },
      // Strip colours / fonts coming from Word or web pages; structure is kept.
      transformPastedHTML: (html) =>
        html
          .replace(/\sstyle="[^"]*"/gi, "")
          .replace(/<\/?font[^>]*>/gi, "")
          .replace(/<!--[\s\S]*?-->/g, "")
          .replace(/<\/?o:p>/gi, ""),
      handlePaste: (_v, e) => {
        const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
        if (f) { uploadAndInsert(f); return true; }
        return false;
      },
      handleDrop: (_v, e) => {
        const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith("image/"));
        if (f) { e.preventDefault(); uploadAndInsert(f); return true; }
        return false;
      },
      handleKeyDown: (_v, e) => {
        const s = slashRef.current;
        if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openLink(); return true; }
        if (!s) return false;
        const items = filteredBlocks(s.query);
        if (e.key === "ArrowDown") { e.preventDefault(); setSlash({ ...s, index: (s.index + 1) % Math.max(items.length, 1) }); return true; }
        if (e.key === "ArrowUp") { e.preventDefault(); setSlash({ ...s, index: (s.index - 1 + items.length) % Math.max(items.length, 1) }); return true; }
        if (e.key === "Enter") { e.preventDefault(); if (items[s.index]) runBlock(items[s.index]); return true; }
        if (e.key === "Escape") { setSlash(null); return true; }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.isEmpty ? "" : ed.getHTML();
      lastEmitted.current = html;
      onChange?.(html);
      updateSlash(ed);
    },
    onSelectionUpdate: ({ editor: ed }) => updateSlash(ed),
  });

  useEffect(() => { editorRef.current = editor; }, [editor]);
  useEffect(() => { slashRef.current = slash; }, [slash]);

  // Reflect changes that come from outside (e.g. opening a different record).
  useEffect(() => {
    if (editor && (value || "") !== lastEmitted.current) {
      lastEmitted.current = value || "";
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  // Close open popovers on outside click.
  useEffect(() => {
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) { setMenu(null); } };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function filteredBlocks(q = "") {
    const s = q.toLowerCase();
    return BLOCKS.filter((b) => !s || b.label.toLowerCase().includes(s) || b.key.startsWith(s));
  }

  function updateSlash(ed) {
    const { $from, empty } = ed.state.selection;
    const text = $from.parent.textContent;
    if (empty && $from.parent.type.name === "paragraph" && /^\/[a-z]*$/i.test(text)) {
      const c = ed.view.coordsAtPos($from.pos);
      const box = wrapRef.current.getBoundingClientRect();
      setSlash((prev) => ({ top: c.bottom - box.top + 6, left: Math.max(8, c.left - box.left), query: text.slice(1), index: prev && prev.query === text.slice(1) ? prev.index : 0 }));
    } else setSlash(null);
  }

  function runBlock(b) {
    if (!editor) return;
    const { $from } = editor.state.selection;
    const from = $from.start();
    editor.chain().focus().deleteRange({ from, to: $from.end() }).run();
    setSlash(null);
    if (b.special === "image") return fileRef.current?.click();
    b.run(editor.chain().focus()).run();
  }

  function openLink() {
    const ed = editorRef.current;
    if (!ed) return;
    const { from, to, empty } = ed.state.selection;
    const href = ed.getAttributes("link").href || "";
    const sel = empty ? "" : ed.state.doc.textBetween(from, to, " ");
    setLink({ url: href, text: sel, blank: ed.getAttributes("link").target !== "_self" });
    setMenu("link");
  }

  function applyLink() {
    let url = link.url.trim();
    if (!url) return;
    if (!/^(https?:|mailto:|tel:)/i.test(url)) url = `https://${url}`;
    const attrs = { href: url, target: link.blank ? "_blank" : null };
    const chain = editor.chain().focus();
    const { empty } = editor.state.selection;
    if (empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: link.text.trim() || url, marks: [{ type: "link", attrs }] }).run();
    } else {
      chain.extendMarkRange("link").setLink(attrs).run();
      if (link.text.trim() && link.text !== editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, " ")) {
        editor.chain().focus().insertContent({ type: "text", text: link.text.trim(), marks: [{ type: "link", attrs }] }).run();
      }
    }
    setMenu(null);
  }

  if (!editor) return <div className="h-48 animate-pulse rounded-md border border-concrete-300 bg-concrete-50" />;

  const heading = editor.isActive("heading", { level: 2 }) ? "Heading" : editor.isActive("heading", { level: 3 }) ? "Subheading" : editor.isActive("heading", { level: 4 }) ? "Small heading" : "Paragraph";
  const chars = editor.storage.characterCount.characters();
  const words = editor.storage.characterCount.words();
  const imgSelected = editor.isActive("image");

  return (
    <div>
      <div
        ref={wrapRef}
        className={`relative rounded-md border bg-white transition-shadow focus-within:ring-2 ${error ? "border-red-400 focus-within:ring-red-100" : "border-concrete-300 focus-within:border-ink-700 focus-within:ring-concrete-200"}`}
      >
        {/* Fixed toolbar: sticks to the top of the scrolling area on long content */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center gap-0.5 rounded-t-md border-b border-concrete-200 bg-slate-50 px-2 py-1.5">
          <div className="relative">
            <Btn title="Text style" onClick={() => setMenu(menu === "block" ? null : "block")} className="w-28 justify-between px-2.5 font-medium">
              <span className="truncate">{heading}</span><ChevronDown className="h-3.5 w-3.5" />
            </Btn>
            {menu === "block" && (
              <Pop className="w-56 p-1">
                {[
                  ["Paragraph", "text-sm", () => editor.chain().focus().setParagraph().run()],
                  ["Heading", "text-xl font-bold text-ink-900", () => editor.chain().focus().setHeading({ level: 2 }).run()],
                  ["Subheading", "text-base font-bold text-ink-900", () => editor.chain().focus().setHeading({ level: 3 }).run()],
                  ["Small heading", "text-sm font-bold text-ink-900", () => editor.chain().focus().setHeading({ level: 4 }).run()],
                ].map(([label, cls, run]) => (
                  <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { run(); setMenu(null); }} className={`block w-full rounded px-3 py-2 text-left hover:bg-concrete-100 ${cls} ${heading === label ? "bg-concrete-100" : ""}`}>
                    {label}
                  </button>
                ))}
              </Pop>
            )}
          </div>
          <Sep />
          <Btn title="Bold (Ctrl+B)" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></Btn>
          <Btn title="Italic (Ctrl+I)" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></Btn>
          <Btn title="Underline (Ctrl+U)" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-4 w-4" /></Btn>
          <Btn title="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></Btn>
          <Sep />
          <div className="relative">
            <Btn title="Text colour" active={!!editor.getAttributes("textStyle").color} onClick={() => setMenu(menu === "color" ? null : "color")}>
              <Palette className="h-4 w-4" style={{ color: editor.getAttributes("textStyle").color }} /><ChevronDown className="h-3 w-3" />
            </Btn>
            {menu === "color" && (
              <Pop><Swatches colors={TEXT_COLORS} current={editor.getAttributes("textStyle").color} onPick={(c) => { editor.chain().focus().setColor(c).run(); setMenu(null); }} onReset={() => { editor.chain().focus().unsetColor().run(); setMenu(null); }} /></Pop>
            )}
          </div>
          <div className="relative">
            <Btn title="Highlight" active={editor.isActive("highlight")} onClick={() => setMenu(menu === "mark" ? null : "mark")}>
              <Highlighter className="h-4 w-4" /><ChevronDown className="h-3 w-3" />
            </Btn>
            {menu === "mark" && (
              <Pop><Swatches colors={MARKS} current={editor.getAttributes("highlight").color} onPick={(c) => { editor.chain().focus().setHighlight({ color: c }).run(); setMenu(null); }} onReset={() => { editor.chain().focus().unsetHighlight().run(); setMenu(null); }} /></Pop>
            )}
          </div>
          <Sep />
          <Btn title="Bulleted list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></Btn>
          <Btn title="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></Btn>
          <Btn title="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="h-4 w-4" /></Btn>
          <Btn title="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus className="h-4 w-4" /></Btn>
          <Sep />
          <Btn title="Link (Ctrl+K)" active={editor.isActive("link")} onClick={() => (menu === "link" ? setMenu(null) : openLink())}><Link2 className="h-4 w-4" /></Btn>
          <Btn title="Insert image" disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          </Btn>
          <span className="flex-1" />
          <Btn title="Clear formatting" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}><RemoveFormatting className="h-4 w-4" /></Btn>
          <Btn title="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="h-4 w-4" /></Btn>
          <Btn title="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="h-4 w-4" /></Btn>
        </div>

        {menu === "link" && (
          <div className="absolute left-2 right-2 top-12 z-30 max-w-md rounded-md border border-concrete-200 bg-white p-3 shadow-overlay sm:left-auto sm:right-auto sm:ml-48">
            <label className="block text-xs font-semibold text-ink-900">Web address</label>
            <input autoFocus value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyLink())} placeholder="https://" className="mt-1 h-9 w-full rounded-md border border-concrete-300 px-2.5 text-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200" />
            <label className="mt-2 block text-xs font-semibold text-ink-900">Text to show</label>
            <input value={link.text} onChange={(e) => setLink({ ...link, text: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyLink())} placeholder="Optional" className="mt-1 h-9 w-full rounded-md border border-concrete-300 px-2.5 text-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200" />
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={link.blank} onChange={(e) => setLink({ ...link, blank: e.target.checked })} className="h-4 w-4 rounded border-slate-300" /> Open in a new tab
            </label>
            <div className="mt-3 flex items-center gap-2">
              <button type="button" onClick={applyLink} disabled={!link.url.trim()} className="inline-flex h-9 items-center rounded-md bg-accent-500 px-3 text-sm font-semibold text-ink-900 hover:bg-accent-600 disabled:opacity-50">Apply link</button>
              {editor.isActive("link") && (
                <button type="button" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setMenu(null); }} className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600"><Unlink className="h-4 w-4" /> Remove link</button>
              )}
              <button type="button" onClick={() => setMenu(null)} className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-concrete-100" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
          </div>
        )}

        {/* Floating menu above selected text, or image controls */}
        <BubbleMenu editor={editor} options={{ placement: "top" }} shouldShow={({ editor: ed, state }) => ed.isEditable && (ed.isActive("image") || (!state.selection.empty && !ed.isActive("codeBlock")))}>
          <div className="flex items-center gap-0.5 rounded-md bg-ink-950 p-1 shadow-overlay">
            {imgSelected ? (
              <>
                {[["left", AlignLeft, "Align left"], ["center", AlignCenter, "Centre"], ["full", Maximize2, "Full width"]].map(([a, Icon, t]) => (
                  <button key={a} type="button" title={t} aria-label={t} onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().updateAttributes("image", { align: a }).run()} className={`flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/15 ${editor.getAttributes("image").align === a ? "bg-white/20 text-white" : ""}`}><Icon className="h-4 w-4" /></button>
                ))}
                <input
                  aria-label="Image description"
                  placeholder="Describe image"
                  defaultValue={editor.getAttributes("image").alt || ""}
                  key={editor.getAttributes("image").src}
                  onChange={(e) => editor.chain().updateAttributes("image", { alt: e.target.value }).run()}
                  className="mx-1 h-8 w-40 rounded bg-white/10 px-2 text-xs text-white placeholder:text-white/50 focus:outline-none"
                />
              </>
            ) : (
              <>
                <BubbleBtn t="Bold" on={editor.isActive("bold")} run={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></BubbleBtn>
                <BubbleBtn t="Italic" on={editor.isActive("italic")} run={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></BubbleBtn>
                <BubbleBtn t="Underline" on={editor.isActive("underline")} run={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-4 w-4" /></BubbleBtn>
                <BubbleBtn t="Heading" on={editor.isActive("heading", { level: 2 })} run={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></BubbleBtn>
                <BubbleBtn t="Subheading" on={editor.isActive("heading", { level: 3 })} run={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 className="h-4 w-4" /></BubbleBtn>
                <BubbleBtn t="Highlight" on={editor.isActive("highlight")} run={() => editor.chain().focus().toggleHighlight({ color: "#fde68a" }).run()}><Highlighter className="h-4 w-4" /></BubbleBtn>
                <BubbleBtn t="Link" on={editor.isActive("link")} run={openLink}><Link2 className="h-4 w-4" /></BubbleBtn>
              </>
            )}
          </div>
        </BubbleMenu>

        <EditorContent editor={editor} />

        {/* Slash menu */}
        {slash && filteredBlocks(slash.query).length > 0 && (
          <div className="absolute z-30 w-64 overflow-hidden rounded-md border border-concrete-200 bg-white p-1 shadow-overlay" style={{ top: slash.top, left: slash.left }} role="listbox" aria-label="Insert block">
            {filteredBlocks(slash.query).map((b, i) => (
              <button key={b.key} type="button" role="option" aria-selected={i === slash.index} onMouseDown={(e) => e.preventDefault()} onClick={() => runBlock(b)} className={`flex w-full flex-col rounded px-3 py-1.5 text-left ${i === slash.index ? "bg-concrete-100" : "hover:bg-concrete-50"}`}>
                <span className="text-sm font-semibold text-ink-900">{b.label}</span>
                <span className="text-xs text-slate-500">{b.hint}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-md border-t border-concrete-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500">
          <span>Type <kbd className="rounded border border-concrete-300 bg-white px-1">/</kbd> for headings, lists and images. Drop or paste a photo to add it.</span>
          <span>{words} {words === 1 ? "word" : "words"}{maxLength ? ` · ${chars} / ${maxLength}` : ""}</span>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) uploadAndInsert(f); }} />
      </div>
      {(error || uploadError) && (
        <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600"><AlertCircle className="h-3.5 w-3.5" /> {error || uploadError}</p>
      )}
    </div>
  );
}

function BubbleBtn({ t, on, run, children }) {
  return (
    <button type="button" title={t} aria-label={t} onMouseDown={(e) => e.preventDefault()} onClick={run} className={`flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/15 ${on ? "bg-white/20 text-white" : ""}`}>
      {children}
    </button>
  );
}
