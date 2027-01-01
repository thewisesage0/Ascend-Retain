export default function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} aria-hidden="true">
      <circle cx="22" cy="22" r="10.5" fill="currentColor" />
      <ellipse cx="22" cy="22" rx="20" ry="6" transform="rotate(-22 22 22)" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
