import { getSettings } from '@/lib/data';

/** AdSense asks for this file at /ads.txt. It is built from the publisher id she types into Settings. */
export async function GET() {
  const id = (await getSettings()).adsense_client?.replace(/^ca-/, '');
  const body = id && /^pub-\d{8,20}$/.test(id) ? `google.com, ${id}, DIRECT, f08c47fec0942fa0\n` : '# No AdSense publisher id has been set yet.\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
