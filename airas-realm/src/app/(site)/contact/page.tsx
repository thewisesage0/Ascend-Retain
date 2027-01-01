import type { Metadata } from 'next';
import ContactForm from '@/components/ContactForm';

export const metadata: Metadata = { title: 'Contact', description: 'Send a message to the author.', alternates: { canonical: '/contact' } };

export default function Contact() {
  return (
    <div className="wrap narrow" style={{ paddingBlock: 'clamp(32px,6vw,80px)' }}>
      <span className="eyebrow"><b>Contact</b></span>
      <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,72px)', marginBlock: '12px 12px' }}>Say hello.</h1>
      <p className="lede" style={{ marginBottom: 32 }}>Questions, collabs, a problem with an order? Write here and she will answer.</p>
      <ContactForm />
    </div>
  );
}
