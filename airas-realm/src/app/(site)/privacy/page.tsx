import type { Metadata } from 'next';
import { getSettings } from '@/lib/data';

export const metadata: Metadata = { title: 'Privacy policy', alternates: { canonical: '/privacy' } };

export default async function Privacy() {
  const s = await getSettings();
  return (
    <div className="wrap narrow prose" style={{ paddingBlock: 'clamp(32px,6vw,80px)' }}>
      <span className="eyebrow"><b>Legal</b></span>
      <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,64px)', marginBlock: '12px 24px' }}>Privacy policy</h1>
      <p className="note">Draft for the author to read and approve. Have a lawyer check it before the site goes live.</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Your account:</strong> email, display name, and a password (stored only as a one-way hash by our sign-in provider).</li>
        <li><strong>Your reading:</strong> the books you own, your wishlist, your reviews, and the chapter you stopped at, so we can save your place.</li>
        <li><strong>Your orders:</strong> what you bought, the amount and the Paystack reference. We never see or store your card number. Paystack handles payment.</li>
        <li><strong>Your email list choice:</strong> your email, if you join the letters, and whether you confirmed.</li>
        <li><strong>Visits:</strong> simple page-view counts with your country and device type. We do not use tracking cookies for this, and we do not store your IP address.</li>
      </ul>
      <h2>Cookies</h2>
      <p>We use cookies that keep you signed in. If you accept, Google AdSense may set its own cookies to show ads on free public pages. You can change your mind at any time by clearing your browser data. Ads are never shown inside paid books or the reader.</p>
      <h2>Who else sees it</h2>
      <ul>
        <li>Supabase (database and sign-in), Paystack (payments), Resend (email), Anthropic (the &ldquo;Ask the Realm&rdquo; guide reads only the question you type and public book text), Vercel (hosting), and Google AdSense if you accept ad cookies.</li>
        <li>We never sell your data.</li>
      </ul>
      <h2>Your choices</h2>
      <p>You can change your name, turn off emails, or leave the newsletter at any time from your account or the link in any email. To delete your account and data, write to <a href={`mailto:${s.contact_email ?? ''}`}>{s.contact_email ?? 'the contact page'}</a> and we will do it.</p>
      <h2>Age</h2>
      <p>Some books contain adult romance and are marked 18+. Do not use the site if you are under 13.</p>
      <p className="small muted">Last updated: when the author approves this page.</p>
    </div>
  );
}
