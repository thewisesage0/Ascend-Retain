'use client';
import { useActionState } from 'react';
import { importManuscript, saveChapter } from '@/app/actions/desk';
import { DateTimeField } from './ImageField';

type Ch = { id?: string; number: number; title: string; published: boolean; early_access_until: string | null };

export function ChapterForm({ bookId, ch, body }: { bookId: string; ch: Ch; body: string }) {
  const [state, action, pending] = useActionState(saveChapter, null);
  return (
    <form action={action} className="dform">
      <input type="hidden" name="book_id" value={bookId} /><input type="hidden" name="_id" value={ch.id ?? ''} />
      <div className="dgrid">
        <div className="field half"><label htmlFor="c-num">Chapter number</label><input id="c-num" name="number" type="number" min={1} defaultValue={ch.number} required /></div>
        <div className="field half"><label htmlFor="c-title">Title</label><input id="c-title" name="title" defaultValue={ch.title} required /></div>
        <div className="field"><label htmlFor="c-body">The chapter</label><textarea id="c-body" name="body" rows={26} defaultValue={body} className="manuscript" /><span className="hint">Blank lines start a new paragraph. Use *** on its own line for a scene break. Your words are saved exactly as written.</span></div>
        <div className="field half isbool"><label htmlFor="c-pub">Published</label><label className="check"><input id="c-pub" type="checkbox" name="published" defaultChecked={ch.published} /> Readers can see it</label></div>
        <div className="field half"><label htmlFor="c-early">Members read it first until</label><DateTimeField name="early_access_until" value={ch.early_access_until ?? ''} label="Early access ends" /><span className="hint">Optional. After this time, everyone can read it.</span></div>
      </div>
      <div className="dbar"><button className="btn" disabled={pending}>{pending ? 'Saving…' : 'Save chapter'}</button>{state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}</div>
    </form>
  );
}

export function ImportForm({ bookId }: { bookId: string }) {
  const [state, action, pending] = useActionState(importManuscript, null);
  return (
    <form action={action} className="dform">
      <input type="hidden" name="book_id" value={bookId} />
      <div className="dgrid">
        <div className="field"><label htmlFor="m-file">Upload your manuscript</label><input id="m-file" type="file" name="file" accept=".docx,.txt,.md,.markdown" /><span className="hint">Word (.docx), text or markdown. We split it wherever a line says “Chapter 1”, “Chapter Two: …”, “Prologue” or “Epilogue”.</span></div>
        <div className="field"><label htmlFor="m-text">…or paste it here</label><textarea id="m-text" name="text" rows={6} className="manuscript" /></div>
        <div className="field isbool"><label className="check"><input type="checkbox" name="replace" /> Replace all existing chapters of this book</label></div>
      </div>
      <div className="dbar"><button className="btn" disabled={pending}>{pending ? 'Importing…' : 'Import as drafts'}</button>{state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}</div>
    </form>
  );
}
