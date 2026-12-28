"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Db = SupabaseClient;
export type Person = { id: string; email: string };
export type Profile = { name: string; phone: string; address: string };
type Api = {
  /** undefined while loading, null for a guest. */
  user: Person | null | undefined;
  profile: Profile | null;
  db: Db | null;
  load: () => Promise<Db>;
  saveProfile: (p: Profile) => Promise<void>;
  signOut: () => Promise<void>;
};
const Ctx = createContext<Api>(null!);
export const useAccount = () => useContext(Ctx);

const KEY = "petalune-auth";
let client: Promise<Db> | undefined;
/** The login code is only downloaded when it is needed, so guests get a faster page. */
const connect = () =>
  (client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { storageKey: KEY } })));

export function Account({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Person | null>();
  const [db, setDb] = useState<Db | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const load = useCallback(async () => {
    const c = await connect();
    setDb(c);
    return c;
  }, []);
  useEffect(() => { if (localStorage.getItem(KEY)) load(); else setUser(null); }, [load]);
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_e, s) =>
      setUser((old) => (!s ? null : old?.id === s.user.id ? old : { id: s.user.id, email: s.user.email ?? "" })));
    return () => data.subscription.unsubscribe();
  }, [db]);
  useEffect(() => {
    setProfile(null);
    if (user && db) db.from("profiles").select("name, phone, address").maybeSingle().then(({ data }) => setProfile(data as Profile | null));
  }, [user, db]);

  const saveProfile = async (p: Profile) => {
    const { error } = await db!.from("profiles").upsert({ id: user!.id, ...p });
    if (error) throw new Error("Not saved");
    setProfile(p);
  };
  const signOut = async () => {
    await db?.auth.signOut({ scope: "local" });
    // The bag is safe in the account. Clearing it here protects people on shared phones.
    for (const k of ["petalune-bag", "petalune-bag-owner", "petalune-bag-dirty"]) localStorage.removeItem(k);
    location.reload();
  };
  return <Ctx value={{ user, profile, db, load, saveProfile, signOut }}>{children}</Ctx>;
}
