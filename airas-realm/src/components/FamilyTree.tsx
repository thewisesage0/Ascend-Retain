import Link from 'next/link';
import { layoutTree, type TreeEdge } from '@/lib/tree';
import type { Character } from '@/lib/types';

/** Family tree drawn as plain HTML plus one SVG for the lines, so it prints, scales and reads aloud well. */
export default function FamilyTree({ people, edges }: { people: Character[]; edges: TreeEdge[] }) {
  const family = edges.filter((e) => ['parent', 'partner', 'sibling'].includes(e.kind));
  const inTree = new Set(family.flatMap((e) => [e.from, e.to]));
  const list = people.filter((p) => inTree.has(p.id));
  if (!list.length) return null;
  const { nodes, gens, cols } = layoutTree(list.map((p) => p.id), family);
  const W = 150, H = 120, pos = new Map(nodes.map((n) => [n.id, { x: n.col * W + W / 2, y: n.gen * H + 40 }]));
  const byId = new Map(list.map((p) => [p.id, p]));
  const lines = family.filter((e) => pos.has(e.from) && pos.has(e.to));
  return (
    <div className="tree scroll-x" role="group" aria-label="Family tree">
      <div className="tree-in" style={{ width: cols * W, height: gens * H }}>
        <svg width={cols * W} height={gens * H} aria-hidden="true">
          {lines.map((e, i) => {
            const a = pos.get(e.from)!, b = pos.get(e.to)!;
            if (e.kind === 'parent') return <path key={i} d={`M${a.x},${a.y + 34} C${a.x},${a.y + 70} ${b.x},${b.y - 70} ${b.x},${b.y - 34}`} className="l-parent" />;
            const top = Math.min(a.y, b.y);
            return <path key={i} d={a.y === b.y ? `M${Math.min(a.x, b.x) + 34},${a.y} H${Math.max(a.x, b.x) - 34}` : `M${a.x},${a.y} L${b.x},${b.y}`} className={e.kind === 'partner' ? 'l-partner' : 'l-sib'} data-y={top} />;
          })}
        </svg>
        {nodes.map((n) => {
          const p = byId.get(n.id)!;
          return (
            <Link key={n.id} href={`/cast/${p.slug}`} className="t-node" style={{ left: n.col * W + W / 2, top: n.gen * H + 40, ['--a' as string]: p.accent_color || '#5a17ff' }}>
              <span className="pic">{p.image_url ? <img src={p.image_url} alt="" /> : <b>{p.name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</span>
              <span className="nm">{p.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
