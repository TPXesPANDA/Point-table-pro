export default function Notice({ title, children, actions }) {
  return (
    <div className="pt-screen">
      <div className="pt-card">
        <h1 className="pt-brand">▦ Point Table Pro</h1>
        <h2>{title}</h2>
        {children && <p className="pt-muted">{children}</p>}
        {actions && <div className="pt-row">{actions}</div>}
      </div>
    </div>
  );
}
