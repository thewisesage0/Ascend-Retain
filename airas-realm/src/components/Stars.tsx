export default function Stars({ value, count, size = 16 }: { value: number; count?: number; size?: number }) {
  const on = Math.round(value);
  return (
    <span className="stars" style={{ ['--s' as string]: `${size}px` }} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= on ? 'on' : ''} />)}
      {count !== undefined && <b>{value.toFixed(1)} <span className="muted" style={{ fontWeight: 400 }}>({count})</span></b>}
    </span>
  );
}
