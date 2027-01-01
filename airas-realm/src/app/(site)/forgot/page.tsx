import type { Metadata } from 'next';
import Link from 'next/link';
import AuthForm from '@/components/AuthForm';
import { safeNext } from '@/lib/format';

export const metadata: Metadata = { title: 'Reset password', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams, next = safeNext(sp.next);
  return (
    <div className="wrap auth-wrap">
      <div className="card auth-card stack" style={{ ['--gap' as string]: '18px' }}>
        <span className="eyebrow"><b>¶</b> Reset password</span>
        <h1 className="h2">Forgot it? No problem.</h1>
        {sp.error && <p className="form-msg err">That link did not work or has expired. Please try again.</p>}
        <AuthForm mode="forgot" next={next} />
        <p className="small muted"><Link className="linkish" href="/login">Back to sign in</Link></p>
      </div>
    </div>
  );
}
