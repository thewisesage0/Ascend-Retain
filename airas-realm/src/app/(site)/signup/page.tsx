import type { Metadata } from 'next';
import Link from 'next/link';
import AuthForm from '@/components/AuthForm';
import { safeNext } from '@/lib/format';

export const metadata: Metadata = { title: 'Join the realm', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams, next = safeNext(sp.next);
  return (
    <div className="wrap auth-wrap">
      <div className="card auth-card stack" style={{ ['--gap' as string]: '18px' }}>
        <span className="eyebrow"><b>¶</b> Join the realm</span>
        <h1 className="h2">Make your shelf.</h1>
        {sp.error && <p className="form-msg err">That link did not work or has expired. Please try again.</p>}
        <AuthForm mode="signup" next={next} />
        <p className="small muted">Already a reader? <Link className="linkish" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
      </div>
    </div>
  );
}
