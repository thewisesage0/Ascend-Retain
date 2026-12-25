"use server";
import { headers } from "next/headers";
import { emailCode } from "@/lib/login";

export async function sendCode(email: string) {
  const h = await headers();
  return emailCode(email, h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "unknown");
}
