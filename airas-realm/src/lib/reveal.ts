export type ProgressRow = { book_id: string; max_chapter_number: number; finished: boolean; chapter_number?: number; chapter_id?: string | null; position?: number };

/**
 * Spoiler gate for the cast, atlas and lore pages.
 * Things can be hidden "until chapter N of book B". A reader passes the gate when their saved progress reaches it.
 * The database applies the same rule for the AI guide; this copy decides what the pages show.
 */
export function isRevealed(progress: ProgressRow[] | undefined, book: string | null | undefined, chapter: number | null | undefined, isAuthor = false): boolean {
  if (!book || isAuthor) return true;
  const p = progress?.find((r) => r.book_id === book);
  return !!p && (p.finished || p.max_chapter_number >= (chapter ?? 1));
}
