import { z } from "zod";
import { createOrder } from "@/lib/checkout";
import { customerSchema, itemsSchema } from "@/lib/schema";
import { ShopError } from "@/lib/shop";

const body = z.object({ items: itemsSchema, customer: customerSchema });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please check your details and try again." }, { status: 400 });
  try {
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "") || undefined;
    const { url } = await createOrder(parsed.data.items, parsed.data.customer, "website", token);
    return Response.json({ url });
  } catch (e) {
    if (e instanceof ShopError) return Response.json({ error: e.message }, { status: 422 });
    throw e;
  }
}
