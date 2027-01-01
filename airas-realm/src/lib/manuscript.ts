import { wordCount } from './format.ts';

export type ParsedChapter = { number: number; title: string; body: string; words: number };

const NUM_WORDS = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred';
const HEAD = new RegExp(String.raw`^\s*(?:#{1,3}\s*)?(?:\*\*)?\s*(?:chapter|ch\.?)\s+(?:\d+|[ivxlcdm]+|(?:${NUM_WORDS})(?:[\s-](?:${NUM_WORDS}))*)\b\s*(?:[:.\-–—)]\s*)?(.*?)(?:\*\*)?\s*$`, 'i');
const SPECIAL = /^\s*(?:#{1,3}\s*)?(?:\*\*)?\s*(prologue|epilogue|interlude|author'?s? note|afterword)\s*(?:\*\*)?\s*$/i;

/**
 * Splits one long manuscript into chapters at lines such as "Chapter 7", "Chapter Seven: The Tower",
 * "# Chapter 12 - Ash", "Prologue" or "Epilogue". Chapters are numbered in the order they appear.
 */
export function splitManuscript(text: string, startAt = 1): ParsedChapter[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const out: { title: string; lines: string[] }[] = [];
  let cur: { title: string; lines: string[] } | null = null;
  const preface: string[] = [];
  for (const line of lines) {
    const h = line.match(HEAD), sp = !h ? line.match(SPECIAL) : null;
    if (h || sp) {
      const label = h ? (h[1]?.trim() ? h[1].trim() : line.replace(/^[\s#*]+|[\s*]+$/g, '')) : sp![1].replace(/^./, (c) => c.toUpperCase());
      cur = { title: label, lines: [] }; out.push(cur);
    } else if (cur) cur.lines.push(line);
    else preface.push(line);
  }
  if (!out.length) {
    const body = tidy(lines.join('\n'));
    return body ? [{ number: startAt, title: 'Chapter 1', body, words: wordCount(body) }] : [];
  }
  const lead = tidy(preface.join('\n'));
  if (lead && wordCount(lead) > 30) out.unshift({ title: 'Opening', lines: lead.split('\n') });
  return out.map((c, i) => { const body = tidy(c.lines.join('\n')); return { number: startAt + i, title: c.title, body, words: wordCount(body) }; })
    .filter((c) => c.body.length > 0);
}

/** Trim and collapse runs of blank lines so paragraphs stay clean. */
export const tidy = (s: string) => s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
