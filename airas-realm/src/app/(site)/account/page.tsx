import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import ProfileForm from '@/components/ProfileForm';
import { signOut } from '@/app/actions/auth';
import { getShelf, getViewer } from '@/lib/data';
import { longDate } from '@/lib/format';

export const metadata: Metadata = { title: 'My account', robots: { index: false } };

export default async function Account() {
  const v = await getViewer();
  if (!v.user) redirect('/login?next=/account');
  const shelf = await getShelf();
  return (
    <div className="wrap narrow" style={{ paddingBlock: 'clamp(32px,6vw,80px)' }}>
      <span className="eyebrow"><b>Account</b></span>
      <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,72px)', marginBlock: '12px 32px' }}>Your details.</h1>
      <ProfileForm name={v.name ?? ''} avatar={v.avatar ?? ''} emailUpdates={v.emailUpdates} email={v.user.email} />
      <hr className="rule" />
      <div className="stack" style={{ ['--gap' as string]: '10px' }}>
        <span className="label">Membership</span>
        {shelf.member ? <p>{shelf.member.plan} · active until {longDate(shelf.member.until)}</p> : <p className="muted">You are not a member yet. <Link className="linkish" href="/membership">See the inner circle</Link></p>}
        <span className="label" style={{ marginTop: 16 }}>Password</span><p><Link className="linkish" href="/account/password">Change my password</Link></p>
        <form action={signOut} style={{ marginTop: 16 }}><button className="btn ghost">Sign out</button></form>
      </div>
    </div>
  );
}
