import DeskForm from '@/components/desk/DeskForm';
import { getSettings } from '@/lib/data';
import { getRefs } from '@/lib/desk-data';
import { SETTINGS_FIELDS } from '@/lib/desk-config';
import { serverFlags } from '@/lib/env';

export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const [s, refs] = await Promise.all([getSettings(), getRefs()]), f = serverFlags();
  const rows: [string, boolean, string][] = [['Payments (Paystack)', f.paystack, 'PAYSTACK_SECRET_KEY'], ['Email (Resend)', f.email, 'RESEND_API_KEY'], ['Ask the Realm guide (Claude)', f.ai, 'ANTHROPIC_API_KEY'], ['Server access to the database', f.admin, 'SUPABASE_SERVICE_ROLE_KEY']];
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Settings</h1><p className="muted">Your name, your links, and which parts of the site are switched on.</p></div></div>
      <section className="d-card"><h2 className="d-h2">Connections</h2><ul className="d-list">{rows.map(([n, ok, k]) => <li key={k}><span>{n}</span><span className={`chip ${ok ? 'ok' : 'warn'}`}>{ok ? 'Connected' : `Add ${k}`}</span></li>)}</ul><p className="hint">Keys are added in your Vercel project settings, never on this page. The setup guide shows where.</p></section>
      <DeskForm resource="settings" fields={SETTINGS_FIELDS} row={s as unknown as Record<string, unknown>} refs={refs} settings />
    </>
  );
}
