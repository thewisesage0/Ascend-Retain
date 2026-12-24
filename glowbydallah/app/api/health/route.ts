import { connect, publicKey } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Called once a day by Vercel, so the free database is less likely to be paused for being quiet. */
export async function GET() {
  const { error } = await connect(publicKey()).from("settings").select("id").single();
  return Response.json({ ok: !error }, { status: error ? 503 : 200 });
}
