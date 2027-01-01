'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/** Asks readers to confirm they are 18 or older before opening a mature book. Remembered on this device. */
export default function AgeGate() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (localStorage.getItem('aira_18') !== '1') setOpen(true); }, []);
  useEffect(() => { document.documentElement.style.overflow = open ? 'hidden' : ''; return () => { document.documentElement.style.overflow = ''; }; }, [open]);
  if (!open) return null;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="age-t">
      <div className="box">
        <span className="eyebrow"><b>18+</b> Mature romance</span>
        <h2 className="h3" id="age-t">This book is for grown-up readers.</h2>
        <p className="muted">It has adult themes. Please confirm that you are 18 or older to continue.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn" onClick={() => { localStorage.setItem('aira_18', '1'); setOpen(false); }}>I am 18 or older</button>
          <Link className="btn ghost" href="/">Take me back</Link>
        </div>
      </div>
    </div>
  );
}
