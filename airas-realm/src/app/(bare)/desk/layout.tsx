import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import DeskNav from '@/components/desk/DeskNav';
import { getSettings, getViewer } from '@/lib/data';
import { hasSupabase } from '@/lib/env';

export const metadata: Metadata = { title: { default: 'The Writing Desk', template: '%s · Writing Desk' }, robots: { index: false, follow: false } };

export default async function Desk({ children }: { children: React.ReactNode }) {
  const [v, s] = await Promise.all([getViewer(), getSettings()]);
  if (hasSupabase) {
    if (!v.user) redirect('/login?next=/desk');
    if (!v.isAuthor) return <div className="d-locked"><div className="card stack center"><span className="eyebrow" style={{ justifyContent: 'center' }}><b>🔒</b> Authors only</span><h1 className="h2">This is the writing desk.</h1><p className="muted">Your account is not the author account. If this is your site, follow step 6 of the setup guide to make your account the author.</p><Link className="btn" href="/">Back to the site</Link></div></div>;
  }
  return (
    <div className="desk">
      <DeskNav pen={s.pen_name} />
      <main className="d-main" id="main">
        {!hasSupabase && <p className="d-preview"><b>Preview mode.</b> This is how the desk looks with sample content. Saving switches on once the database is connected.</p>}
        {children}
      </main>
    </div>
  );
}
