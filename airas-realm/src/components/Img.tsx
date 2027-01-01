import Image from 'next/image';

const supa = (() => { try { return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : ''; } catch { return ''; } })();

/** One place for pictures: optimised when we host them, plain when they live somewhere else. */
export default function Img({ src, alt = '', sizes = '(max-width: 700px) 50vw, 240px', priority = false, className }: { src: string; alt?: string; sizes?: string; priority?: boolean; className?: string }) {
  const own = src.startsWith('/') || (supa && src.includes(supa));
  // eslint-disable-next-line @next/next/no-img-element
  if (!own) return <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" className={className} />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />;
}
