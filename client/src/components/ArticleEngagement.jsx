import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, MessageSquare, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { formatRelativeTime } from "../lib/formatRelativeTime";
import UserAvatar from "./dash/UserAvatar";

const MAX = 1000;

// "Was this helpful?" like / dislike plus a comment thread, under an article.
// Anyone can read; reacting and commenting need a signed-in (verified) account.
export default function ArticleEngagement({ slug }) {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setData(null);
    api
      .getArticleEngagement(slug, token)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [slug, token]);

  async function run(fn) {
    setBusy(true);
    setError(null);
    try {
      setData(await fn());
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const react = (value) => run(() => api.reactToArticle(slug, data.my_reaction === value ? 0 : value, token));
  const submit = async (e) => {
    e.preventDefault();
    if (await run(() => api.commentOnArticle(slug, text, token))) setText("");
  };

  const signInLink = (
    <Link to="/sign-in" state={{ from: window.location.pathname }} className="font-semibold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4">
      Sign in
    </Link>
  );

  const btn = (active, tone) =>
    `inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${
      active ? `${tone} text-white` : "border-concrete-300 bg-white text-ink-900 hover:bg-concrete-50"
    }`;

  return (
    <section data-no-reveal className="mt-10 border-t border-concrete-200 pt-8" aria-label="Reactions and comments">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-semibold text-ink-900">Was this article helpful?</p>
        <div className="flex gap-2">
          <button type="button" disabled={!user || busy || !data} onClick={() => react(1)} aria-pressed={data?.my_reaction === 1} title={user ? "Like" : "Sign in to react"} className={btn(data?.my_reaction === 1, "border-emerald-600 bg-emerald-600")}>
            <ThumbsUp className="h-4 w-4" /> {data ? data.likes : "–"}
          </button>
          <button type="button" disabled={!user || busy || !data} onClick={() => react(-1)} aria-pressed={data?.my_reaction === -1} title={user ? "Dislike" : "Sign in to react"} className={btn(data?.my_reaction === -1, "border-slate-700 bg-slate-700")}>
            <ThumbsDown className="h-4 w-4" /> {data ? data.dislikes : "–"}
          </button>
        </div>
      </div>
      {!user && <p className="mt-2 text-sm text-slate-500">{signInLink} to like, dislike or comment.</p>}

      <h2 className="mt-8 flex items-center gap-2 text-lg font-semibold text-ink-900">
        <MessageSquare className="h-5 w-5 text-slate-400" /> Comments{data ? ` (${data.comments.length})` : ""}
      </h2>

      {user && (
        <form onSubmit={submit} className="mt-4 flex gap-3">
          <UserAvatar user={user} className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX}
              rows={3}
              placeholder="Add a comment"
              className="w-full rounded-md border border-concrete-300 bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-slate-400 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">{text.length}/{MAX}</span>
              <button
                type="submit"
                disabled={busy || text.trim().length < 2}
                className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-accent-400 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Post comment
              </button>
            </div>
          </div>
        </form>
      )}

      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {!data && !error && <p className="mt-4 text-sm text-slate-500">Loading comments…</p>}
      {data && data.comments.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">No comments yet. {user ? "Start the conversation." : <>{signInLink} to start the conversation.</>}</p>
      )}

      {data && data.comments.length > 0 && (
        <ul className="mt-6 space-y-5">
          {data.comments.map((c) => (
            <li key={c.id} className="flex gap-3">
              <UserAvatar user={c.author} className="h-9 w-9" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  <span className="font-semibold text-ink-900">{c.author.full_name}</span>
                  {c.author.is_staff && <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[11px] font-semibold text-accent-500">CivilBridge team</span>}
                  <span className="text-xs text-slate-400">{formatRelativeTime(c.created_at)}</span>
                </p>
                <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{c.body}</p>
                {c.can_delete && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => window.confirm("Delete this comment?") && run(() => api.deleteArticleComment(slug, c.id, token))}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
