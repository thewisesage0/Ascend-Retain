'use client';
import { useState } from 'react';
import Link from 'next/link';
import { PIN_LABEL } from '@/lib/labels';

export type Pin = { id: string; x: number; y: number; label: string; description: string | null; kind: string; character?: { slug: string; name: string } | null };

/** A map you can zoom and explore: tap a pin to read about the place. */
export default function MapViewer({ title, image, pins }: { title: string; image: string; pins: Pin[] }) {
  const [sel, setSel] = useState<Pin | null>(null);
  const [zoom, setZoom] = useState(1);
  return (
    <figure className="map">
      <div className="map-tools">
        <button className="btn small ghost" onClick={() => setZoom(Math.max(1, zoom - .5))} aria-label="Zoom out" disabled={zoom <= 1}>−</button>
        <span className="eyebrow">{Math.round(zoom * 100)}%</span>
        <button className="btn small ghost" onClick={() => setZoom(Math.min(3, zoom + .5))} aria-label="Zoom in" disabled={zoom >= 3}>+</button>
      </div>
      <div className="map-frame">
        <div className="map-stage" style={{ width: `${zoom * 100}%` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={`Map: ${title}`} draggable={false} />
          {pins.map((p) => (
            <button key={p.id} className={`pin k-${p.kind}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={p.label} aria-pressed={sel?.id === p.id} onClick={() => setSel(sel?.id === p.id ? null : p)}><i /></button>
          ))}
        </div>
      </div>
      <figcaption>
        {sel ? (
          <div className="pin-card card flat">
            <span className="eyebrow"><b>{PIN_LABEL[sel.kind] ?? 'Place'}</b></span>
            <h3 className="h3">{sel.label}</h3>
            {sel.description && <p className="serif">{sel.description}</p>}
            {sel.character && <Link className="linkish" href={`/cast/${sel.character.slug}`}>Meet {sel.character.name} →</Link>}
          </div>
        ) : <span className="note">{pins.length ? 'tap a pin to explore' : title}</span>}
      </figcaption>
    </figure>
  );
}
