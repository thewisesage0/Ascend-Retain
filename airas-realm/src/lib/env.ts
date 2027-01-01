export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** False while the database is not connected yet: the site then shows demo content. */
export const hasSupabase = !!(SUPABASE_URL && SUPABASE_KEY);

export const siteUrl = (): string => {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (explicit || (vercel ? `https://${vercel}` : 'http://localhost:3000')).replace(/\/$/, '');
};

export const serverFlags = () => ({
  paystack: !!process.env.PAYSTACK_SECRET_KEY,
  email: !!process.env.RESEND_API_KEY,
  ai: !!process.env.ANTHROPIC_API_KEY,
  admin: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
});
