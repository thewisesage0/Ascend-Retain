"use client";
import { useAccount } from "./account";

/** One clear next step after paying. `login` is false until email login is set up, so nobody meets a dead end. */
export function TrackOrder({ login }: { login: boolean }) {
  const { user } = useAccount();
  if (!user && !login) return null;
  return (
    <>
      <a className="btn btn-ink mt-8 w-full" href="/account">{user ? "See your orders" : "Track this order"}</a>
      {!user && <p className="mt-3 text-center text-sm text-soft">Log in with the email you used for this order.</p>}
    </>
  );
}
