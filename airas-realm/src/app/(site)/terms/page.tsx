import type { Metadata } from 'next';
import { getSettings } from '@/lib/data';

export const metadata: Metadata = { title: 'Terms of use', alternates: { canonical: '/terms' } };

export default async function Terms() {
  const s = await getSettings();
  return (
    <div className="wrap narrow prose" style={{ paddingBlock: 'clamp(32px,6vw,80px)' }}>
      <span className="eyebrow"><b>Legal</b></span>
      <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,64px)', marginBlock: '12px 24px' }}>Terms of use</h1>
      <p className="note">Draft for the author to read and approve. Have a lawyer check it before the site goes live.</p>
      <h2>Your books</h2>
      <p>When you buy a book you get a personal licence to read it and download it for yourself. Please do not share, resell, copy or post the files or text. Each download link is private to you, is logged, and there is a daily limit.</p>
      <h2>Payments and refunds</h2>
      <p>Payments are handled by Paystack in naira or US dollars. Because digital books can be read at once, purchases are generally final. If something went wrong, such as a double charge or a file that will not open, write to us and we will put it right.</p>
      <h2>Pre-orders</h2>
      <p>You are charged when you pre-order. The book opens on its release date.</p>
      <h2>Memberships</h2>
      <p>A membership gives access to members-only items and early chapters while it is active. You can stop renewing at any time; access continues until the end of the paid period.</p>
      <h2>Community</h2>
      <p>Be kind in the Salon. No hate, harassment, spoilers without warning, or spam. The author can mute or remove anyone who breaks these rules.</p>
      <h2>Reviews</h2>
      <p>Your reviews are your own words. We may remove any that break the community rules.</p>
      <h2>Copyright</h2>
      <p>All books, characters, maps and art on this site belong to {s.pen_name}. Quoting a short passage with a link back is welcome.</p>
      <h2>Contact</h2>
      <p>Questions? <a href="/contact">Write to us</a>.</p>
    </div>
  );
}
