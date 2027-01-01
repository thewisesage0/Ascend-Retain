import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getSettings, getViewer } from '@/lib/data';
import { hasSupabase } from '@/lib/env';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, v] = await Promise.all([getSettings(), getViewer()]);
  return (
    <>
      <SiteHeader title={s.site_title} signedIn={!!v.user} isAuthor={v.isAuthor} name={v.name} avatar={v.avatar} chat={s.chat_enabled} ai={s.ai_enabled} membership={s.membership_enabled} preview={!hasSupabase} />
      <div id="main">{children}</div>
      <SiteFooter s={s} preview={!hasSupabase} />
    </>
  );
}
