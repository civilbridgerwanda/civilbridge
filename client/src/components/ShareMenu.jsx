import { useEffect, useRef, useState } from "react";
import { Check, Facebook, Instagram, Link2, Linkedin, Mail, MessageCircle, Send, Share2 } from "lucide-react";

function XIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// One share control for every page: a button that opens a small menu with
// copy-link, the common messaging/social networks, email, and (on phones and
// other browsers that have it) the device's own share sheet.
//   <ShareMenu title="Modern 4-bedroom house" />   // shares the current page
export default function ShareMenu({ title, text = "", url, label = "Share", align = "right", className = "", inline = false }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const ref = useRef(null);
  const link = () => url || (typeof window !== "undefined" ? window.location.href : "");

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
    } catch {
      // Older browsers / blocked clipboard: fall back to a hidden textarea.
      const t = document.createElement("textarea");
      t.value = link();
      document.body.appendChild(t);
      t.select();
      try {
        document.execCommand("copy");
      } catch {
        /* nothing more we can do */
      }
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Instagram has no "share this link" address (unlike the other networks),
  // so the honest version is: copy the link, then open Instagram to paste it
  // into a story, a post caption, the bio or a message.
  async function instagram() {
    await copy();
    setNote("Link copied. Paste it into your Instagram story, post or message.");
    setTimeout(() => setNote(""), 6000);
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  }

  const u = encodeURIComponent(link());
  const msg = encodeURIComponent(text ? `${title} - ${text}` : title);
  const targets = [
    { name: "WhatsApp", icon: MessageCircle, color: "bg-[#25D366]", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${link()}`)}` },
    { name: "Facebook", icon: Facebook, color: "bg-[#1877F2]", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "X", icon: XIcon, color: "bg-black", href: `https://twitter.com/intent/tweet?text=${msg}&url=${u}` },
    { name: "LinkedIn", icon: Linkedin, color: "bg-[#0A66C2]", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: "Instagram", icon: Instagram, color: "bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]", onClick: instagram },
    { name: "Telegram", icon: Send, color: "bg-[#229ED9]", href: `https://t.me/share/url?url=${u}&text=${msg}` },
    { name: "Email", icon: Mail, color: "bg-slate-600", href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n${link()}`)}` },
  ];
  const canNative = typeof navigator !== "undefined" && typeof navigator.share === "function";

  if (inline) {
    // Always-visible row of icons (end of an article).
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        {targets.map(({ name, icon: Icon, color, href, onClick }) => {
          const cls = `flex h-10 w-10 items-center justify-center rounded-full text-white transition-opacity hover:opacity-85 ${color}`;
          return onClick ? (
            <button key={name} type="button" onClick={onClick} aria-label={`Share on ${name}`} title={name} className={cls}>
              <Icon className="h-5 w-5" />
            </button>
          ) : (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${name}`} title={name} className={cls}>
              <Icon className="h-5 w-5" />
            </a>
          );
        })}
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-concrete-300 bg-white px-4 text-sm font-medium text-ink-900 hover:bg-concrete-50"
        >
          {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
          {copied ? "Link copied" : "Copy link"}
        </button>
        {note && <p className="w-full text-xs text-emerald-700">{note}</p>}
      </div>
    );
  }

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-md border border-concrete-300 bg-white px-3 py-1.5 text-sm font-medium text-ink-900 hover:bg-concrete-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-concrete-300"
      >
        <Share2 className="h-4 w-4" /> {label}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-50 mt-2 w-80 rounded-md border border-concrete-200 bg-white p-3 shadow-overlay ${align === "left" ? "left-0" : "right-0"}`}
        >
          <p className="px-1 pb-2 text-sm font-semibold text-ink-900">Share this page</p>
          <div className="grid grid-cols-4 gap-1">
            {targets.map(({ name, icon: Icon, color, href, onClick }) => {
              const inner = (
                <>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full text-white ${color}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {name}
                </>
              );
              const cls = "flex flex-col items-center gap-1.5 rounded-md px-1 py-2.5 text-xs text-slate-600 hover:bg-concrete-50";
              return onClick ? (
                <button key={name} type="button" role="menuitem" onClick={onClick} className={cls}>
                  {inner}
                </button>
              ) : (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" role="menuitem" onClick={() => setOpen(false)} className={cls}>
                  {inner}
                </a>
              );
            })}
          </div>
          {note && <p className="mt-1 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{note}</p>}
          <div className="mt-2 flex items-center gap-2 rounded-md border border-concrete-200 bg-concrete-50 p-1.5 pl-3">
            <span className="min-w-0 flex-1 truncate text-xs text-slate-500">{link().replace(/^https?:\/\//, "")}</span>
            <button
              type="button"
              onClick={copy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-800"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          {canNative && (
            <button
              type="button"
              onClick={() => navigator.share({ title, text, url: link() }).catch(() => {}).finally(() => setOpen(false))}
              className="mt-2 w-full rounded-md px-3 py-2 text-left text-sm text-slate-600 hover:bg-concrete-50"
            >
              More options…
            </button>
          )}
        </div>
      )}
    </div>
  );
}
