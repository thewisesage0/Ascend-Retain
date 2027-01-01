import type { Metadata } from 'next';
import Link from 'next/link';
import AuthForm from '@/components/AuthForm';
import { safeNext } from '@/lib/format';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams, next = safeNext(sp.next);
  return (
    <div className="wrap auth-wrap">
      <div className="card auth-card stack" style={{ ['--gap' as string]: '18px' }}>
        <span className="eyebrow"><b>¶</b> Sign in</span>
        <h1 className="h2">Welcome back.</h1>
        {sp.error && <p className="form-msg err">That link did not work or has expired. Please try again.</p>}
        <AuthForm mode="login" next={next} />
        <p className="small muted">New here? <Link className="linkish" href={`/signup?next=${encodeURIComponent(next)}`}>Create a free account</Link></p>
      </div>
    </div>
  );
}
