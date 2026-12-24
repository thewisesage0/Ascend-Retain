import Image from "next/image";
import type { ReactNode } from "react";

export function Sheet({ children }: { children: ReactNode }) {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[radial-gradient(60%_60%_at_50%_40%,#fff,transparent),linear-gradient(165deg,#ffd3e0,#ff9dbc)] p-4">
      <Image src="/img/petal1.webp" alt="" width={300} height={300} className="float absolute left-[6%] top-[10%] w-[min(26vw,240px)]" />
      <Image src="/img/drops1.webp" alt="" width={300} height={300} className="float absolute bottom-[8%] right-[7%] w-[min(30vw,280px)]" />
      <div className="glass relative w-full max-w-[480px] rounded-[40px] p-8 md:p-10">{children}</div>
    </main>
  );
}
