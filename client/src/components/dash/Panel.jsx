// The one container used for every block on a dashboard page: a white panel
// with a title row (optional subtitle and right-hand action) and a body.
export default function Panel({ title, subtitle, action, children, className = "", bodyClassName = "p-5", as: Tag = "section" }) {
  return (
    <Tag className={`rounded-md border border-slate-200 bg-white shadow-card-rest ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-base font-bold text-ink-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}
