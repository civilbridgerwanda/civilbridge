import { useMemo } from "react";
import DOMPurify from "dompurify";

const HTML_RE = /<\/?[a-z][\s\S]*>/i;

export function isHtml(value) {
  return HTML_RE.test(value || "");
}

// Plain text version, for meta descriptions and one-line previews.
export function htmlToText(value) {
  if (!value) return "";
  if (!isHtml(value)) return value;
  return value
    .replace(/<\/(p|h[1-6]|li|blockquote)>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

const PURIFY = {
  ALLOWED_TAGS: ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "hr", "a", "img", "mark", "span", "code", "pre"],
  ALLOWED_ATTR: ["href", "target", "rel", "src", "alt", "title", "style", "data-align", "data-color"],
};

// Renders a description. Old plain-text descriptions keep their line breaks;
// HTML written in the admin editor is cleaned again before it reaches the page.
export default function RichText({ value, empty = "No additional description provided.", className = "" }) {
  const html = useMemo(() => (isHtml(value) ? DOMPurify.sanitize(value, PURIFY) : null), [value]);
  if (!value) return <p className="text-slate-500">{empty}</p>;
  if (!html) return <p className={`max-w-prose whitespace-pre-line leading-relaxed text-slate-600 ${className}`}>{value}</p>;
  return <div className={`rich-content ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
