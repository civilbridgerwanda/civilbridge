import sanitizeHtml from "sanitize-html";

// Rich-text descriptions are written in the admin editor as HTML. Anything
// stored is cleaned here so a pasted or hand-crafted payload can never carry
// scripts, event handlers or odd styles to the visitors who read it.
const OPTIONS = {
  allowedTags: [
    "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s",
    "ul", "ol", "li", "blockquote", "hr", "a", "img", "mark", "span", "code", "pre",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title", "data-align"],
    span: ["style"],
    mark: ["style", "data-color"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowedStyles: {
    span: { color: [/^#[0-9a-f]{3,8}$/i] },
    mark: { "background-color": [/^#[0-9a-f]{3,8}$/i] },
  },
  transformTags: {
    a: (tag, attribs) => ({
      tagName: "a",
      attribs: { ...attribs, rel: "noopener noreferrer nofollow", ...(attribs.target ? { target: "_blank" } : {}) },
    }),
  },
};

export function sanitizeRich(value) {
  if (value == null) return value;
  const text = String(value);
  // Legacy plain-text descriptions (no tags) are left as they were.
  if (!/<\/?[a-z][\s\S]*>/i.test(text)) return text;
  return sanitizeHtml(text, OPTIONS).trim();
}
