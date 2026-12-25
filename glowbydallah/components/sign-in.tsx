"use client";
import { useEffect, useState, type FormEvent } from "react";
import { sendCode } from "@/app/account/actions";
import { useAccount } from "./account";

/** Email first, then the code from that email. The admin page also allows a password. */
export function SignIn({ password = false }: { password?: boolean }) {
  const { load } = useAccount();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code" | "password">("email");
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const attempt = async (job: () => Promise<string | null>) => {
    setBusy(true); setError("");
    try { const problem = await job(); if (problem) setError(problem); }
    catch { setError("You seem to be offline. Please try again."); }
    setBusy(false);
  };
  const send = () => attempt(async () => {
    const problem = await sendCode(email);
    if (!problem) { setStep("code"); setWait(45); }
    return problem;
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (step === "email") return send();
    attempt(async () => {
      const db = await load();
      const { error } = step === "code"
        ? await db.auth.verifyOtp({ email, token: String(f.get("code")).replace(/\D/g, ""), type: "email" })
        : await db.auth.signInWithPassword({ email, password: String(f.get("password")) });
      if (!error) return null;
      if (error.status === 429) return "Too many tries. Please wait a few minutes.";
      return step === "code" ? "That code is wrong or too old. Check it, or ask for a new one." : "That email or password is not right.";
    });
  };
  const link = "min-h-11 underline underline-offset-4 disabled:opacity-50";

  return (
    <form onSubmit={submit} className="space-y-4">
      {step === "code" ? (
        <>
          <p>We sent a code to <b className="break-all">{email}</b>. Check spam if you do not see it.</p>
          <label className="block text-sm font-medium">Code<input key="code" className="field mt-1.5 text-center !text-2xl tracking-[.3em]" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" title="The numbers from the email" required autoFocus /></label>
        </>
      ) : <label className="block text-sm font-medium">Email<input className="field mt-1.5" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value.trim())} /></label>}
      {step === "password" && <label className="block text-sm font-medium">Password<input className="field mt-1.5" name="password" type="password" autoComplete="current-password" required /></label>}
      {error && <p role="alert" className="rounded-2xl bg-petal px-4 py-3 text-sm">{error}</p>}
      <button className="btn btn-ink w-full" disabled={busy}>{busy ? "One moment…" : step === "email" ? "Email me a code" : "Log in"}</button>
      <div className="flex flex-wrap justify-between gap-x-5 text-sm">
        {step === "code" && <><button type="button" className={link} disabled={busy || wait > 0} onClick={send}>{wait ? `New code in ${wait}s` : "Send a new code"}</button><button type="button" className={link} onClick={() => { setStep("email"); setError(""); }}>Change email</button></>}
        {password && step !== "code" && <button type="button" className={link} onClick={() => { setStep(step === "email" ? "password" : "email"); setError(""); }}>{step === "email" ? "Use a password instead" : "Email me a code instead"}</button>}
      </div>
    </form>
  );
}
