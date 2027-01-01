export type TreeEdge = { from: string; to: string; kind: string };
export type TreeNode = { id: string; gen: number; col: number };

/**
 * Lays out a family tree on a grid. Parents sit above their children, partners side by side, siblings on one row.
 * `parent` edges mean from = parent, to = child. Returns where every person goes; the page draws the lines.
 */
export function layoutTree(ids: string[], edges: TreeEdge[]): { nodes: TreeNode[]; gens: number; cols: number } {
  const set = new Set(ids);
  const e = edges.filter((x) => set.has(x.from) && set.has(x.to) && x.from !== x.to);
  const parents = new Map<string, string[]>(), partners = new Map<string, string[]>(), sibs = new Map<string, string[]>();
  const add = (m: Map<string, string[]>, a: string, b: string) => m.set(a, [...(m.get(a) ?? []), b]);
  for (const x of e) {
    if (x.kind === 'parent') add(parents, x.to, x.from);
    else if (x.kind === 'partner') { add(partners, x.from, x.to); add(partners, x.to, x.from); }
    else if (x.kind === 'sibling') { add(sibs, x.from, x.to); add(sibs, x.to, x.from); }
  }

  // Generation = one below the lowest parent. Partners and siblings are pulled onto the same row. Repeat until nothing moves.
  const gen = new Map<string, number>(ids.map((i) => [i, 0]));
  for (let pass = 0; pass < ids.length + 2; pass++) {
    let moved = false;
    const set1 = (id: string, g: number) => { if ((gen.get(id) ?? 0) < g) { gen.set(id, g); moved = true; } };
    for (const id of ids) {
      for (const p of parents.get(id) ?? []) set1(id, (gen.get(p) ?? 0) + 1);
      for (const o of [...(partners.get(id) ?? []), ...(sibs.get(id) ?? [])]) set1(o, gen.get(id) ?? 0);
    }
    if (!moved) break;
  }

  const gens = Math.max(0, ...ids.map((i) => gen.get(i) ?? 0)) + 1;
  const rows: string[][] = Array.from({ length: gens }, () => []);
  const placed = new Set<string>();
  const position = new Map<string, number>();

  // Row by row: order people by where their parents stand, keep partners next to each other.
  for (let g = 0; g < gens; g++) {
    const here = ids.filter((i) => gen.get(i) === g);
    const key = (i: string) => { const ps = (parents.get(i) ?? []).map((p) => position.get(p)).filter((v): v is number => v !== undefined); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 1e6 + ids.indexOf(i); };
    here.sort((a, b) => key(a) - key(b));
    for (const id of here) {
      if (placed.has(id)) continue;
      rows[g].push(id); placed.add(id);
      for (const o of partners.get(id) ?? []) if (gen.get(o) === g && !placed.has(o)) { rows[g].push(o); placed.add(o); }
    }
    rows[g].forEach((id, k) => position.set(id, k));
  }

  // Centre each row under the widest one so the tree looks balanced.
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const nodes: TreeNode[] = [];
  rows.forEach((r, g) => { const pad = (cols - r.length) / 2; r.forEach((id, k) => nodes.push({ id, gen: g, col: pad + k })); });
  return { nodes, gens, cols };
}
