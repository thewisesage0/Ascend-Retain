import type { Metadata } from 'next';
import AskRealm from '@/components/AskRealm';
import { getSettings, getViewer } from '@/lib/data';

export const metadata: Metadata = { title: 'Ask the Realm', description: 'A spoiler-safe AI guide to the characters, places and secrets of the books.', alternates: { canonical: '/ask' } };

export default async function Ask() {
  const [s, v] = await Promise.all([getSettings(), getViewer()]);
  return (
    <div className="wrap narrow" style={{ paddingBlock: 'clamp(32px,6vw,80px)' }}>
      <span className="eyebrow"><b>Chapter Five</b> The realm keeper</span>
      <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,72px)', marginBlock: '12px 12px' }}>Ask the Realm.</h1>
      <p className="lede" style={{ marginBottom: 32 }}>Forgot who betrayed whom? Ask. The keeper only knows what you have already read.</p>
      {s.ai_enabled ? <AskRealm signedIn={!!v.user} guestOk={s.allow_guest_ai} /> : <div className="empty"><p className="h3">The keeper is asleep.</p><p>It wakes up soon.</p></div>}
    </div>
  );
}
