'use client';
import { supabaseBrowser } from './supabase/browser';

/** Shrinks big photos in the browser first so uploads are fast on a phone connection. GIF and SVG are left as they are. */
async function shrink(file: File, max = 2000): Promise<{ blob: Blob; ext: string }> {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return { blob: file, ext: (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') };
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.88));
    if (blob && blob.size < file.size) return { blob, ext: 'webp' };
  } catch { /* fall back to the original file */ }
  return { blob: file, ext: (file.name.split('.').pop() || 'png').toLowerCase() };
}

export async function uploadImage(file: File, bucket: 'covers' | 'art'): Promise<string> {
  const { blob, ext } = await shrink(file);
  const path = `${crypto.randomUUID()}.${ext}`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: blob.type || undefined, cacheControl: '31536000' });
  if (error) throw new Error(/mime|type/i.test(error.message) ? 'That file type is not allowed. Use JPG, PNG or WebP.' : /size|large|exceed/i.test(error.message) ? 'That file is too large.' : 'The upload failed. Please try again.');
  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function uploadEbook(book: string, format: 'pdf' | 'epub', file: File): Promise<string> {
  const path = `${book}/${format}-${Date.now()}.${format}`;
  const { error } = await supabaseBrowser().storage.from('ebooks').upload(path, file, { contentType: format === 'pdf' ? 'application/pdf' : 'application/epub+zip' });
  if (error) throw new Error(/size|large|exceed/i.test(error.message) ? 'That file is over 100 MB.' : 'The upload failed. Please try again.');
  return path;
}
