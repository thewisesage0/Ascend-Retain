'use client';
/** A button that asks "are you sure?" first. */
export function ConfirmButton({ children, message, className, name, value }: { children: React.ReactNode; message: string; className?: string; name?: string; value?: string }) {
  return <button className={className ?? 'btn small danger'} name={name} value={value} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}
