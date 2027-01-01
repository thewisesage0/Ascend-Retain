import { redirect, notFound } from 'next/navigation';
import { getBook, getShelf, resumeChapter } from '@/lib/data';

export default async function Read({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await getBook(slug);
  if (!b) notFound();
  redirect(`/read/${slug}/${resumeChapter(await getShelf(), b.id)}`);
}
