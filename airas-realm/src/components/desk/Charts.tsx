/** Small charts drawn as plain SVG, so they need no library and look the same everywhere. */
export function Bars({ data, label }: { data: { k: string; v: number; v2?: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.v)), W = 640, H = 160, bw = W / Math.max(1, data.length);
  return (
    <figure className="d-chart">
      <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label={label} preserveAspectRatio="none">
        {data.map((d, i) => { const h = (d.v / max) * H; return <g key={d.k}><title>{`${d.k}: ${d.v}`}</title><rect x={i * bw + bw * 0.16} y={H - h} width={bw * 0.68} height={Math.max(h, d.v ? 2 : 0)} rx={3} fill="url(#bar)" />
          {d.v2 != null && <rect x={i * bw + bw * 0.16} y={H - (d.v2 / max) * H} width={bw * 0.68} height={Math.max((d.v2 / max) * H, d.v2 ? 2 : 0)} rx={3} fill="#12052e" opacity=".85" />}</g>; })}
        <defs><linearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b4dff" /><stop offset="1" stopColor="#c9b6ff" /></linearGradient></defs>
        <line x1="0" x2={W} y1={H + .5} y2={H + .5} stroke="#12052e22" />
        {data.length > 1 && <><text x="0" y={H + 16} className="t">{data[0].k.slice(5) || data[0].k}</text><text x={W} y={H + 16} textAnchor="end" className="t">{data[data.length - 1].k.slice(5) || data[data.length - 1].k}</text></>}
      </svg>
    </figure>
  );
}

export function Ranked({ rows, empty = 'Nothing yet.' }: { rows: { k: string; v: number; sub?: string }[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  if (!rows.length) return <p className="muted">{empty}</p>;
  return <ol className="d-rank">{rows.map((r) => <li key={r.k}><span className="bar" style={{ width: `${(r.v / max) * 100}%` }} /><span className="k">{r.k}</span><b>{r.sub ?? r.v.toLocaleString('en')}</b></li>)}</ol>;
}
