import Anthropic from '@anthropic-ai/sdk';
import { NextResponse, type NextRequest } from 'next/server';
import { createHash } from 'node:crypto';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import { getSettings } from '@/lib/data';
import { serverFlags } from '@/lib/env';
import { cleanHistory, formatPassages, searchTerms, systemPrompt } from '@/lib/ai-prompt';

export const maxDuration = 60;
const DAILY_MEMBER = 30, DAILY_GUEST = 6;

/**
 * Ask the Realm. The passages come from the database through the reader's OWN connection,
 * so the database itself decides what they may see: nothing past the chapter they reached.
 */
export async function POST(req: NextRequest) {
  const s = await getSettings();
  if (!s.ai_enabled || !serverFlags().ai) return NextResponse.json({ error: 'The guide is resting. Please try again later.' }, { status: 503 });

  let body: { q?: string; history?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  const q = String(body.q ?? '').trim().slice(0, 500);
  if (q.length < 2) return NextResponse.json({ error: 'Please type a question.' }, { status: 400 });

  const sb = await supabaseServer();
  const { data: claims } = sb ? await sb.auth.getClaims() : { data: null };
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid && !s.allow_guest_ai) return NextResponse.json({ error: 'Please sign in to ask the guide.', signin: true }, { status: 401 });

  // A daily allowance stops anyone running up the bill. Guests are counted by a hash of their address.
  if (serverFlags().admin) {
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
    const actor = uid ? `u:${uid}` : `g:${createHash('sha256').update(ip + (process.env.ANALYTICS_SALT ?? '')).digest('hex').slice(0, 24)}`;
    const { data: ok } = await supabaseAdmin().rpc('bump_ai_usage', { p_actor: actor, p_limit: uid ? DAILY_MEMBER : DAILY_GUEST });
    if (ok === false) return NextResponse.json({ error: 'You have asked a lot today. The guide will be back tomorrow.' }, { status: 429 });
  }

  const { data: found } = sb ? await sb.rpc('ai_context', { p_query: searchTerms(q), p_limit: 8 }) : { data: [] };
  const chunks = ((found ?? []) as { source: string; title: string; snippet: string }[]).map(({ source, title, snippet }) => ({ source, title, snippet }));
  const history = cleanHistory(body.history);

  const client = new Anthropic();
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (o: object) => ctrl.enqueue(enc.encode(JSON.stringify(o) + '\n'));
      try {
        const st = client.beta.messages.stream({
          model: process.env.ANTHROPIC_MODEL || 'claude-opus-5-6',
          max_tokens: 4000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'low' },
          system: systemPrompt(s.pen_name, s.site_title),
          messages: [...history, { role: 'user', content: `${formatPassages(chunks)}\n\nReader's question: ${q}` }],
        });
        st.on('text', (t) => send({ t }));
        const final = await st.finalMessage();
        if (final.stop_reason === 'refusal') send({ t: '\n\nI cannot help with that one. Try asking about a character or a place.' });
        send({ done: true, sources: chunks.slice(0, 4).map((c) => c.title) });
      } catch (e) {
        console.error('ask failed', e instanceof Error ? e.message : e);
        send({ error: 'The guide could not answer just now. Please try again.' });
      }
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } });
}
