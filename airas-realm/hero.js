/* Aira's Realm hero.
   Each book has one number, `o`, from 0 (a spine on the shelf) to 1 (open, with its paper world standing).
   Every position, angle and fold is worked out from that number, so any move can be interrupted smoothly. */
{
const $ = id => document.getElementById(id);
const hero = $('hero'), stage = $('stage'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- The stories. Sample titles and text: replace with the real books. ---------- */
const BOOKS = [
  { title: 'The Crown She Buried', genre: 'Royal fantasy', cloth: '#1d0f49', foil: '#efe9ff', size: 1.03, world: 'palace',
    text: ['They came for my crown at dawn.', '“Kneel,” said the man who had once promised to marry me.', 'I looked at the swords. I looked at his hands. They were shaking.', '“You first,” I said.'] },
  { title: 'The Wolf at My Window', genre: 'Wolf romance', cloth: '#c9b7f3', foil: '#2a1260', size: .97, world: 'forest',
    text: ['He came back on the night I stopped waiting.', 'No knock. Just snow on his coat, and my name in his mouth like an apology.', '“You said seven days,” I told him. “It has been seven years.”', '“I know.”', 'Behind him, in the trees, something howled. He did not turn around.', '“Let me in,” he said. “I didn’t come back alone.”'] },
  { title: 'Daughter of the Drowned Sea', genre: 'Sea fantasy', cloth: '#5b3cb4', foil: '#f1ecff', size: 1, world: 'sea',
    text: ['My mother sold me to the sea for one good harvest.', 'The sea, it turns out, keeps better promises than she does.', '“What do you want?” it asked me, the first night.', 'No one had ever asked me that. I thought about it until morning.', '“A ship,” I said. “And a reason to go home in it.”'] },
  { title: 'His Wife, on Paper', genre: 'Modern drama', cloth: '#f3effc', foil: '#4a2a9c', size: .95, world: 'city',
    text: ['“Sign here,” said my husband, and slid the divorce papers across his desk.', 'I signed. Then I slid a folder back to him.', '“What is this?”', '“The building,” I said. “This one. I bought it on Tuesday.”', 'For the first time in three years, he looked at me.', '“You have until noon to clear your desk.”'] },
  { title: 'What the Roses Know', genre: 'Gothic mystery', cloth: '#3f1a70', foil: '#e3cdfa', size: 1.01, world: 'garden',
    text: ['Every rose in our garden is planted over a secret. My grandmother taught me that.', '“And this one?” I asked, the spring I turned twenty. “Who is it for?”', 'She kept digging.', '“Grandmother. The hole is empty.”', '“I know, love,” she said, and handed me the spade. “He arrives tonight.”'] }
];
const N = BOOKS.length;

/* ---------- Words on the page ---------- */
{ let n = 0;
  for (const w of document.querySelectorAll('h1 .w')) w.innerHTML = [...w.textContent].map(c => `<i style="--n:${n++}">${c}</i>`).join(''); }

const ICON = { pause: '<path d="M6 4v12M14 4v12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', play: '<path d="M6 4l10 6-10 6Z" fill="currentColor"/>' };
$('rail').innerHTML = BOOKS.map((b, i) => `<button data-i="${i}" aria-label="${b.title}" aria-pressed="false"><b style="--c:${b.cloth};--f:${b.foil};--h:${Math.round(38 * b.size + (i % 2) * 3)}px"></b></button>`).join('') + '<button class="pp" id="pp"></button>';

let cur = 0, turn = 0, reading = false, playing = !calm, wait = 0;
function words() {
  const b = BOOKS[cur];
  $('bt').textContent = b.title; $('bg').textContent = b.genre + ' · sample';
  $('page').innerHTML = `<h3>${b.title}, chapter one</h3>` + b.text.map(t => `<p>${t}</p>`).join('');
  document.querySelectorAll('#rail [data-i]').forEach((e, i) => e.setAttribute('aria-pressed', i === cur));
}
function setPlay(v) { playing = v; wait = 0; $('pp').setAttribute('aria-label', v ? 'Pause the stories' : 'Play the stories'); $('pp').innerHTML = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">${v ? ICON.pause : ICON.play}</svg>`; }
function go(i, auto) {
  i = ((i % N) + N) % N; wait = 0; if (!auto) setPlay(false);
  if (i === cur) return;
  let d = i - cur; if (d > N / 2) d -= N; if (d < -N / 2) d += N;
  turn += d; cur = i; $('cap').classList.add('off'); setTimeout(() => { words(); $('cap').classList.remove('off'); }, calm ? 0 : 380); wake();
}
function setRead(v) {
  if (v === reading) return; reading = v; hero.classList.toggle('reading', v); $('shut').hidden = !v; if (v) setPlay(false);
  (v ? $('shut') : $('read')).focus({ preventScroll: true }); wake();
}
let wake = () => {};
words(); setPlay(playing);
$('rail').onclick = e => { const b = e.target.closest('button'); if (!b) return; b.id === 'pp' ? setPlay(!playing) : go(+b.dataset.i); };
$('read').onclick = () => setRead(true); $('shut').onclick = () => setRead(false);
addEventListener('keydown', e => { if (e.key === 'Escape') setRead(false); if (reading || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });

/* ---------- Stars ---------- */
function stars() {
  const c = $('stars'), w = c.width = c.clientWidth * 2, h = c.height = c.clientHeight * 2, x = c.getContext('2d'); if (!w) return;
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w * h / 13000; i++) { const y = R() ** 1.7; x.globalAlpha = (1 - y) * (.25 + R() * .7); x.fillStyle = '#fff'; x.beginPath(); x.arc(R() * w, y * h, .7 + R() ** 4 * 2, 0, 7); x.fill(); }
}
stars();

/* ---------- 3D ---------- */
let gl = null;
try { gl = window.THREE && new THREE.WebGLRenderer({ canvas: stage, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) {}
if (!gl) hero.classList.add('flat', 'lit');
else Promise.race([
  Promise.all(['40px "Libre Caslon Display"', '40px "Libre Caslon Text"', 'italic 40px "Libre Caslon Text"'].map(f => document.fonts.load(f, 'Aa'))),
  new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(build);

function build() {
const T3 = THREE, W = 1.5, H = 2.1, T = .36, B = .034, PI = Math.PI, small = Math.min(innerWidth, innerHeight) < 600;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const seg = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
const back = t => { t = clamp(t); const c = 1.1; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

gl.shadowMap.enabled = true; gl.shadowMap.type = T3.PCFSoftShadowMap; gl.setClearColor(0, 0);
const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(26, 1, .1, 60);

/* Light: one soft key from the upper left, violet sky, white floor. */
scene.add(new T3.HemisphereLight('#f3efff', '#ffffff', 1.85));
const key = new T3.DirectionalLight('#fffaff', 2.2); key.position.set(-3.2, 5.4, 6.4); key.castShadow = true;
key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 4.5, bottom: -3.5, near: 1, far: 18 }); scene.add(key);
const glow = new T3.PointLight('#a98bff', 0, 4, 1.2); glow.position.set(0, .75, .3); scene.add(glow);
const floor = new T3.Mesh(new T3.PlaneGeometry(40, 24), new T3.ShadowMaterial({ color: '#3a1d86', opacity: .2 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);

/* A small studio for the foil to reflect. */
const env = (() => { const s = new T3.Scene(), box = (c, k, x, y, z, w, h) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T3.Mesh(new T3.SphereGeometry(20, 16, 12), new T3.MeshBasicMaterial({ color: '#4a3590', side: 1 })));
  box('#fff', 5, -6, 5, 6, 5, 9); box('#cbb8ff', 3, 7, 2, 5, 2, 9); box('#fff', 3, 0, 9, 0, 9, 3); box('#fff', 1.6, 0, -8, 3, 16, 8); box('#fff', 2.4, 1.5, 1, 10, 1.4, 8);
  const p = new T3.PMREMGenerator(gl), t = p.fromScene(s, .03).texture; p.dispose(); return t; })();

/* ---------- Drawing the books ---------- */
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); return t; };
const DISP = '"Libre Caslon Display",Didot,serif', TXT = '"Libre Caslon Text",Georgia,serif';
const WOLF = 'M.3 0L.42 0C.42 .12 .44 .2 .5 .26C.52 .14 .5 .06 .56 0L.86 0C.98 .02 1.08 .06 1.22 .01C1.18 .14 1.04 .17 .94 .14C.96 .3 .86 .46 .72 .56C.64 .64 .6 .72 .585 .8L.63 .93L.5 .9C.44 .97 .36 1.05 .26 1.15L.22 1.1C.26 1.02 .29 .94 .32 .86C.3 .74 .28 .6 .32 .44C.34 .3 .33 .14 .3 0Z';

const EMBLEM = {
  palace(x) { x.beginPath(); x.moveTo(-.4, .24); x.lineTo(-.5, -.2); x.lineTo(-.24, .02); x.lineTo(0, -.36); x.lineTo(.24, .02); x.lineTo(.5, -.2); x.lineTo(.4, .24); x.closePath(); x.fill(); x.fillRect(-.4, .29, .8, .05); for (const [a, b] of [[-.5, -.27], [0, -.44], [.5, -.27]]) { x.beginPath(); x.arc(a, b, .045, 0, 7); x.fill(); } },
  forest(x) { x.beginPath(); x.arc(.02, -.12, .37, 0, 7); x.stroke(); x.save(); x.translate(-.36, .4); x.scale(.52, -.52); x.fill(new Path2D(WOLF)); x.restore(); x.fillRect(-.5, .4, 1, .025); },
  sea(x) { for (let r = 0; r < 4; r++) { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = -.5 + i / 60, y = .1 + r * .1 + Math.sin(i / 60 * PI * 4 + r * 1.4) * .035; i ? x.lineTo(a, y) : x.moveTo(a, y); } x.stroke(); } x.beginPath(); x.moveTo(.02, -.46); x.quadraticCurveTo(.34, -.2, .28, -.08); x.lineTo(.02, -.08); x.closePath(); x.moveTo(-.03, -.36); x.quadraticCurveTo(-.26, -.18, -.24, -.08); x.lineTo(-.03, -.08); x.closePath(); x.moveTo(-.3, -.03); x.lineTo(.34, -.03); x.quadraticCurveTo(.22, .1, .1, .08); x.lineTo(-.16, .08); x.closePath(); x.fill(); },
  city(x) { x.lineWidth *= 2.6; x.beginPath(); x.arc(-.15, .1, .27, 0, 7); x.stroke(); x.beginPath(); x.arc(.17, .1, .27, 0, 7); x.stroke(); x.beginPath(); x.moveTo(.17, -.18); x.lineTo(.04, -.33); x.lineTo(.1, -.42); x.lineTo(.24, -.42); x.lineTo(.3, -.33); x.closePath(); x.fill(); },
  garden(x) { for (let i = 0; i < 5; i++) { x.beginPath(); const a = i * 1.257 - .5; x.arc(Math.cos(a) * .13, -.16 + Math.sin(a) * .13, .15, 0, 7); x.stroke(); } x.beginPath(); for (let a = 0; a < 13; a += .2) { const r = .016 * a; x.lineTo(Math.cos(a) * r * .62, -.16 + Math.sin(a) * r * .62); } x.stroke(); x.beginPath(); x.moveTo(0, .12); x.quadraticCurveTo(.05, .3, -.02, .52); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(.01, .36 - s * .04); x.quadraticCurveTo(s * .1, .16, s * .3, .2); x.quadraticCurveTo(s * .2, .36, .01, .36 - s * .04); x.fill(); } }
};
/* Draw once in colour and once as a metal map, so only the foil shines. */
function cloth(b, w, h, draw) {
  const [c, x] = cv(w, h), [m, y] = cv(w, h);
  x.fillStyle = b.cloth; x.fillRect(0, 0, w, h); y.fillStyle = 'rgb(0,205,0)'; y.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 26; i++) { const v = Math.random() > .5, l = 2 + Math.random() * 5; x.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(20,5,60,.06)'; x.fillRect(Math.random() * w, Math.random() * h, v ? 1 : l, v ? l : 1); }
  for (const [g, f] of [[x, b.foil], [y, 'rgb(0,62,215)']]) { g.fillStyle = g.strokeStyle = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); draw(g); g.restore(); }
  const mt = tex(m, false);
  return new T3.MeshStandardMaterial({ map: tex(c), metalnessMap: mt, roughnessMap: mt, metalness: 1, roughness: 1, envMap: env, envMapIntensity: .75 });
}
const lines = (t, max) => { const o = ['']; for (const w of t.split(' ')) { const l = o[o.length - 1]; l && (l + ' ' + w).length > max ? o.push(w) : o[o.length - 1] = l ? l + ' ' + w : w; } return o; };
const cover = b => cloth(b, 640, 896, g => {
  g.lineWidth = 2.5; g.strokeRect(30, 30, 580, 836); g.lineWidth = 1.2; g.strokeRect(40, 40, 560, 816);
  const ax = 320, ay = 330, r = 190; g.lineWidth = 3; g.beginPath(); g.moveTo(ax - r, 570); g.lineTo(ax - r, ay - 40); g.arc(ax, ay - 40, r, PI, 0); g.lineTo(ax + r, 570); g.closePath(); g.stroke();
  g.save(); g.clip(); g.lineWidth = 1; g.globalAlpha = .5; for (let i = 0; i <= 44; i++) { const a = PI + i / 44 * PI; g.beginPath(); g.moveTo(ax + Math.cos(a) * 205, 372 + Math.sin(a) * 205); g.lineTo(ax + Math.cos(a) * 520, 372 + Math.sin(a) * 520); g.stroke(); } g.restore();
  g.save(); g.translate(ax, 390); g.scale(290, 290); g.lineWidth = .014; EMBLEM[b.world](g); g.restore();
  const L = lines(b.title.toUpperCase(), 14), s = L.length > 2 ? 50 : 60; g.font = `400 ${s}px ${DISP}`; L.forEach((t, i) => g.fillText(t, ax, 690 + (i - (L.length - 1) / 2) * s * 1.06));
  g.font = `italic 400 25px ${TXT}`; g.fillText('Aira’s Realm', ax, 812);
});
const spine = b => cloth(b, 154, 896, g => {
  g.lineWidth = 2.5; for (const y of [54, 64, 832, 842]) { g.beginPath(); g.moveTo(12, y); g.lineTo(142, y); g.stroke(); }
  g.save(); g.translate(77, 128); g.scale(82, 82); g.lineWidth = .035; EMBLEM[b.world](g); g.restore();
  g.save(); g.translate(77, 470); g.rotate(PI / 2); let s = 62; do g.font = `400 ${s--}px ${DISP}`; while (g.measureText(b.title.toUpperCase()).width > 550); g.fillText(b.title.toUpperCase(), 0, 4); g.restore();
  g.font = `400 46px ${DISP}`; g.fillText('A', 77, 792);
});
const PAPER = '#fdfbff', INK = '#24124f';
function paperTex(w, h, draw, left) {
  const [c, g] = cv(w, h); g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  const s = g.createLinearGradient(left ? w : 0, 0, left ? w * .75 : w * .25, 0); s.addColorStop(0, 'rgba(70,40,140,.3)'); s.addColorStop(.3, 'rgba(70,40,140,.08)'); s.addColorStop(1, 'rgba(70,40,140,0)');
  g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = INK; g.textBaseline = 'middle'; draw(g);
  return new T3.MeshStandardMaterial({ map: tex(c), roughness: .95, envMapIntensity: 0 });
}
const titlePage = b => paperTex(640, 896, g => {
  g.textAlign = 'center'; g.save(); g.translate(310, 300); g.scale(190, 190); g.lineWidth = .016; EMBLEM[b.world](g); g.restore();
  g.font = `400 62px ${DISP}`; const L = lines(b.title, 13); L.forEach((t, i) => g.fillText(t, 310, 500 + i * 66)); g.font = `italic 400 24px ${TXT}`; g.fillText('Aira’s Realm', 310, 806);
}, true);
const textPage = b => paperTex(1024, 1434, g => {
  g.textAlign = 'center'; g.font = `italic 400 42px ${TXT}`; g.fillText('Chapter one', 525, 170); g.textAlign = 'left';
  const x0 = 124, x1 = 914; let s = 52, out;
  do { g.font = `400 ${s}px ${TXT}`; out = []; b.text.forEach((p, k) => { let l = '', ind = k ? s * 1.1 : 0; for (const w of p.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width + ind > x1 - x0) { out.push([l, ind]); l = w; ind = 0; } else l = t; } out.push([l, ind]); }); s--; } while (out.length * s * 1.52 > 1000);
  out.forEach(([l, i], n) => g.fillText(l, x0 + i, 300 + n * (s + 1) * 1.52)); g.textAlign = 'center'; g.font = `400 30px ${TXT}`; g.fillText('1', 525, 1354);
}, false);
const edgeMat = (() => { const [c, g] = cv(8, 128); for (let i = 0; i < 128; i++) { g.fillStyle = i % 3 ? '#fbf8ff' : '#d8cdef'; g.fillRect(0, i, 8, 1); } const t = tex(c); return new T3.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0 }); })();

const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const flat = (w, h, nx = 1) => new T3.PlaneGeometry(w, h, nx, 1).rotateX(-PI / 2);
const G = { board: new T3.BoxGeometry(W + .04, B, H + .09), block: new T3.BoxGeometry(W - .02, T / 2 - B, H), art: flat(W + .04, H + .09),
  page(side) { const g = flat(W, H, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (side < 0 ? W / 2 - p.getX(i) : p.getX(i) + W / 2) / W; p.setY(i, .085 * Math.sin(PI * Math.min(1, u ** .62)) ); } g.computeVertexNormals(); return g; },
  spine: (() => { const g = new T3.PlaneGeometry(T + .02, H + .09, 14, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .05 * Math.cos(p.getX(i) / (T + .02) * PI)); g.computeVertexNormals(); return g.applyMatrix4(new T3.Matrix4().makeBasis(new T3.Vector3(0, 1, 0), new T3.Vector3(0, 0, -1), new T3.Vector3(-1, 0, 0))); })() };
G.pr = G.page(1); G.pl = G.page(-1);

function makeBook(b, i) {
  const root = new T3.Group(), body = new T3.Group(), cv1 = cover(b), sp = spine(b), plain = new T3.MeshStandardMaterial({ color: b.cloth, roughness: .85, envMapIntensity: 0 });
  sp.side = 2; body.position.y = T / 2; root.add(body);
  const half = s => { const g = new T3.Group();
    g.add(mesh(G.board, plain, s * (W / 2 + .02), -T / 2 + B / 2), mesh(G.block, edgeMat, s * (W / 2), -(T / 2 - B) / 2 - .001)); return g; };
  const R = half(1), L = half(-1); L.children[1].position.y -= .001;
  const pr = mesh(G.pr, textPage(b), W / 2), pl = mesh(G.pl, titlePage(b), -W / 2); R.add(pr); L.add(pl);
  const art = mesh(G.art, cv1, -W / 2 - .02, -T / 2 - .002); art.rotation.z = PI; L.add(art);
  const spn = mesh(G.spine, sp); body.add(R, L, spn);
  const world = makeWorld(b.world); world.g.position.y = T / 2 + .015; root.add(world.g);
  root.scale.setScalar(b.size); root.traverse(o => o.userData.i = i); scene.add(root);
  return { root, L, spn, pr, pl, world, o: 0, size: b.size };
}

/* ---------- Paper worlds ---------- */
const path = (d, sx = 1, sy = sx, dx = 0, dy = 0) => { const s = new T3.Shape(), X = v => v * sx + dx, Y = v => v * sy + dy;
  for (const [, c, a] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) { const n = (a.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (c === 'M') s.moveTo(X(n[0]), Y(n[1])); if (c === 'L') for (let i = 0; i < n.length; i += 2) s.lineTo(X(n[i]), Y(n[i + 1]));
    if (c === 'Q') s.quadraticCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3])); if (c === 'C') s.bezierCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5])); } return s; };
const poly = p => { const s = new T3.Shape(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };
const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const disc = (x, y, r) => { const s = new T3.Shape(); s.absarc(x, y, r, 0, PI * 2); return s; };
const arch = (x, y, w, h) => { const s = new T3.Shape(); s.moveTo(x - w / 2, y); s.lineTo(x + w / 2, y); s.lineTo(x + w / 2, y + h - w / 2); s.absarc(x, y + h - w / 2, w / 2, 0, PI); s.lineTo(x - w / 2, y); return s; };
const hole = (s, ...h) => { s.holes.push(...h); return s; };
const land = (x0, x1, f, n = 60) => { const p = [[x0, 0]]; for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); p.push([x, f(x)]); } p.push([x1, 0]); return poly(p); };
const tower = (x, w, h, r, win = 2) => { const b = rect(x - w / 2, 0, w, h); for (let i = 0; i < win; i++) hole(b, arch(x, h - .2 - i * .26, w * .24, .13));
  return [b, rect(x - w * .62, h - .03, w * 1.24, .05), path('M-.66 0L.66 0C.3 .3 .1 .66 0 1.05C-.1 .66 -.3 .3 -.66 0Z', w, r, x, h + .02), rect(x - .006, h + r, .012, .14), poly([[x, h + r + .14], [x + .11, h + r + .105], [x, h + r + .07]])]; };
const wall = (x0, x1, h, gate) => { const p = [[x0, 0], [x0, h]], n = Math.round((x1 - x0) / .16), s = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * s; p.push([a, h + .055], [a + s * .55, h + .055], [a + s * .55, h], [a + s, h]); } p.push([x1, 0]); const w = poly(p); if (gate) hole(w, arch(gate[0], .001, gate[1], gate[2])); return w; };
const pine = (x, h, w = h * .36) => { const p = [[x - .012, 0], [x - .012, h * .1]], q = []; for (let i = 0; i < 6; i++) { const t = i / 6, y = h * (.1 + t * .9), r = w / 2 * (1 - t) ** .85 + .01; p.push([x - r, y], [x - r * .5, y + h * .13]); q.unshift([x + r * .5, y + h * .13], [x + r, y]); } return poly([...p, [x, h * 1.05], ...q, [x + .012, h * .1], [x + .012, 0]]); };
const cypress = (x, h) => path('M-.03 0L.03 0L.03 .1C.2 .2 .16 .7 0 1C-.16 .7 -.2 .2 -.03 .1Z', h * .9, h, x);
const rose = (x, y, r) => { const s = new T3.Shape(), n = 48; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, q = r * (.84 + .16 * Math.abs(Math.sin(a * 2.5))); i ? s.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : s.moveTo(x + q, y); } const c = new T3.Path(); c.absarc(x, y, r * .5, .3, 5.2, false); c.absarc(x, y, r * .38, 5.2, .3, true); s.holes.push(c); const d = new T3.Path(); d.absarc(x, y, r * .24, 3.4, 8, false); d.absarc(x, y, r * .12, 8, 3.4, true); s.holes.push(d); return s; };
const leaf = (x, y, a, l) => { const s = path('M0 0C.3 .28 .7 .24 1 0C.7 -.24 .3 -.28 0 0Z', l), p = s.getPoints(8).map(q => [x + q.x * Math.cos(a) - q.y * Math.sin(a), y + q.x * Math.sin(a) + q.y * Math.cos(a)]); return poly(p); };
const stem = (x, y, lean = 0) => poly([[x - lean - .012, 0], [x - lean + .012, 0], [x + .008, y], [x - .008, y]]);
const HER = ['M-.02 .87L.022 .87L.027 .82C.07 .81 .092 .79 .086 .74C.08 .69 .052 .66 .046 .61C.09 .45 .15 .2 .22 .07C.32 .03 .46 .012 .6 0L-.25 0C-.16 .2 -.08 .45 -.046 .61C-.052 .66 -.08 .69 -.086 .74C-.092 .79 -.07 .81 -.027 .82Z', 'M-.062 .92C-.066 1.01 .066 1.02 .072 .92C.08 .85 .16 .8 .15 .62C.1 .66 .05 .72 .03 .84L-.04 .855Z'];
const her = (h, x = 0, y = 0) => HER.map(d => path(d, h, h, x, y));
const FAR = '#8368cf', MID = '#b4a0ea', NEAR = '#d6c8f9', TOP = '#ffffff', HERS = '#1d0c46', LIT = '#fff';

const WORLDS = {
  palace: () => [
    { z: -.78, c: FAR, s: [...tower(-1.08, .24, .95, .42), ...tower(-.62, .28, 1.3, .5), ...tower(.66, .28, 1.22, .5), ...tower(1.1, .24, .88, .42)] },
    { z: -.44, c: MID, s: [...tower(0, .4, 1.45, .62, 3), ...tower(-.36, .24, 1.02, .42), ...tower(.36, .24, 1.08, .42), hole(rect(-.62, 0, 1.24, .82), arch(-.44, .42, .1, .2), arch(-.24, .42, .1, .2), arch(.24, .42, .1, .2), arch(.44, .42, .1, .2)), wall(-1.2, 1.2, .5)] },
    { z: -.02, c: NEAR, s: [wall(-1.36, 1.36, .34, [0, .3, .36]), ...tower(-.33, .2, .52, .3, 1), ...tower(.33, .2, .52, .3, 1), ...tower(-1.26, .2, .5, .3, 1), ...tower(1.26, .2, .5, .3, 1)] },
    { z: .38, c: TOP, s: [land(-1.42, -.3, x => .13 + .06 * Math.sin(x * 5)), land(.3, 1.42, x => .13 + .06 * Math.cos(x * 4)), cypress(-1.12, .6), cypress(-.86, .46), cypress(.9, .52), cypress(1.17, .64), cypress(-.6, .34), cypress(.64, .36)] },
    { z: .74, c: HERS, s: her(.5, -.02), her: 1 }],
  forest: () => [
    { z: -.86, c: '#f4efff', s: [disc(.34, 1.16, .5)], glow: 1 }, { z: -.84, c: FAR, s: [rect(.32, 0, .04, .7)] },
    { z: -.66, c: FAR, s: [[-1.3, 1.1], [-1.06, 1.5], [-.78, 1.2], [-.5, 1.62], [-.2, 1.1], [.7, .98], [.98, 1.4], [1.26, 1.15]].map(a => pine(...a)) },
    { z: -.28, c: MID, s: [land(-1.4, 1.4, x => .2 + .3 * Math.exp(-((x - .4) ** 2) * 5) + .03 * Math.sin(x * 9)), ...[[-1.18, 1.15], [-.88, .92], [-.6, 1.2], [1.02, .95], [1.28, 1.2]].map(a => pine(...a)), path(WOLF, .56, .56, .08, .44)] },
    { z: .12, c: NEAR, s: [land(-1.42, 1.42, x => .1 + .05 * Math.sin(x * 4 + 1)), ...[[-1.28, .85], [-1, .62], [-.72, .74], [.86, .6], [1.14, .82], [.62, .4]].map(a => pine(...a))] },
    { z: .48, c: TOP, s: [land(-1.42, -.35, x => .08 + .04 * Math.sin(x * 6)), land(.4, 1.42, x => .08 + .04 * Math.cos(x * 6)), pine(-1.14, .5), pine(-.88, .36), pine(1.2, .46), pine(.92, .32)] },
    { z: .76, c: HERS, s: her(.48, -.12), her: 1 }],
  sea: () => { const wave = (a, k, h, f) => land(-1.42, 1.42, x => { const t = ((x * k + f) % 1 + 1) % 1; return h + a * (t < .72 ? (t / .72) ** 2.2 : 1 - ((t - .72) / .28) ** .6); }, 170);
    const sail = (x, y, w, h) => path('M0 0C.5 .12 1.02 .5 .86 1C.5 .92 .2 .95 0 1C.12 .66 .12 .33 0 0Z', w, h, x, y);
    return [
    { z: -.8, c: '#a892e6', s: [disc(-.6, .98, .4)] }, { z: -.78, c: FAR, s: [rect(-.64, 0, .04, .7)] },
    { z: -.6, c: FAR, s: [wave(.2, 1.5, .42, .2)] },
    { z: -.26, k: .86, c: TOP, s: [path('M-.78 .62C-.62 .4 -.56 .3 -.5 .18L.56 .18C.7 .34 .8 .5 .98 .72L.6 .6L-.44 .56Z', 1), rect(-.06, .5, .03, 1.42), rect(.42, .5, .025, 1.05), rect(-.48, .5, .025, .95), sail(-.03, .78, .42, .5), sail(-.03, 1.32, .32, .42), sail(.445, .74, .32, .42), sail(.445, 1.18, .24, .28), sail(-.455, .72, .32, .4), sail(-.455, 1.14, .24, .24), poly([[-.045, 1.92], [.12, 1.87], [-.045, 1.82]])] },
    { z: .06, c: MID, s: [wave(.2, 1.25, .2, .65)] },
    { z: .36, c: NEAR, s: [wave(.17, 1.05, .1, .1)] },
    { z: .66, c: TOP, s: [wave(.13, .95, .04, .55)] },
    { z: -.2, k: .86, c: HERS, s: her(.44, .66, .585), her: 1 }]; },
  city: () => { const block = (x, w, h, r, c) => { const b = rect(x - w / 2, 0, w, h), n = Math.floor((h - .16) / .13), m = w / c; for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) if ((i * 7 + j * 5 + Math.round(x * 10)) % 4) hole(b, rect(x - w / 2 + m * (j + .28), .1 + i * .13, m * .44, .075)); return [b, ...(r === 1 ? [rect(x - w * .3, h, w * .6, .1), rect(x - w * .14, h + .1, w * .28, .1), rect(x - .008, h + .2, .016, .3)] : r === 2 ? [poly([[x - w / 2, h], [x + w / 2, h], [x + w / 2, h + .24]])] : [rect(x - w * .4, h, w * .3, .07)])]; };
    const lamp = x => [rect(x - .009, 0, .018, .5), path('M-.05 0L.05 0L.034 .1L-.034 .1Z', 1, 1, x, .5), rect(x - .035, 0, .07, .035)];
    return [
    { z: -.78, c: FAR, s: [...block(-1.12, .34, 1.05, 0, 3), ...block(-.7, .36, 1.42, 2, 3), ...block(.02, .44, 1.62, 1, 4), ...block(.62, .34, 1.3, 0, 3), ...block(1.1, .38, 1.12, 2, 3)] },
    { z: -.38, c: MID, s: [...block(-1.24, .3, .74, 0, 3), ...block(-.84, .34, 1.0, 1, 3), ...block(-.36, .36, .82, 0, 3), ...block(.38, .36, 1.12, 2, 3), ...block(.86, .34, .82, 0, 3), ...block(1.24, .3, 1.0, 1, 3)] },
    { z: .06, c: NEAR, s: [...block(-1.18, .42, .52, 0, 4), ...block(-.7, .38, .4, 0, 4), ...block(.72, .4, .46, 0, 4), ...block(1.2, .4, .6, 2, 4)] },
    { z: .44, c: TOP, s: [...lamp(-.95), ...lamp(.95), ...lamp(-.5), ...lamp(.5), land(-1.42, -.35, () => .05, 2), land(.35, 1.42, () => .05, 2)] },
    { z: .74, c: HERS, s: her(.5, -.02), her: 1 }]; },
  garden: () => { const bush = (x, k) => [stem(x, .3 * k, .03), rose(x, .36 * k, .1 * k), leaf(x - .02, .12 * k, 2.6, .15 * k), leaf(x, .18 * k, .4, .15 * k)];
    const ring = (r0, r1, y) => { const s = new T3.Shape(); s.moveTo(-r1, 0); s.lineTo(-r1, y); s.absarc(0, y, r1, PI, 0, true); s.lineTo(r1, 0); s.lineTo(r0, 0); s.lineTo(r0, y); s.absarc(0, y, r0, 0, PI, false); s.lineTo(-r0, 0); return s; };
    const on = (R, y, n, r) => Array.from({ length: n }, (_, i) => { const a = PI * i / (n - 1); return rose(Math.cos(a) * R, y + Math.sin(a) * R, r * (i % 2 ? .8 : 1.1)); });
    const sprig = (R, y) => Array.from({ length: 13 }, (_, i) => { const a = PI * (i + .5) / 13; return leaf(Math.cos(a) * R, y + Math.sin(a) * R, a + (i % 2 ? .7 : -.7), .17); });
    const gable = (x, w, h) => [hole(poly([[x - w / 2, 0], [x + w / 2, 0], [x + w / 2, h], [x, h + w * .8], [x - w / 2, h]]), arch(x, h - .12, w * .22, .26), arch(x - w * .24, h * .4, w * .16, .2), arch(x + w * .24, h * .4, w * .16, .2))];
    return [
    { z: -.78, c: FAR, s: [...gable(-.86, .56, .85), ...gable(.86, .56, .85), ...gable(0, .74, 1.15), rect(-1.2, 0, 2.4, .72), ...tower(-1.24, .2, 1.0, .4, 1), ...tower(1.24, .2, 1.0, .4, 1), rect(-.5, 1.1, .1, .45), rect(.42, 1.1, .1, .45)] },
    { z: -.32, c: MID, s: [ring(.66, .76, .72), ring(.5, .54, .72), ...sprig(.72, .72), ...on(.71, .72, 9, .1), ...[-.38, -.23, .23, .38].map(x => rect(x - .01, 0, .02, .72 + Math.sqrt(.25 - x * x))), rect(-.66, .5, .3, .03), rect(.36, .5, .3, .03)] },
    { z: .1, c: NEAR, s: [land(-1.42, -.4, x => .3 + .05 * Math.sin(x * 14)), land(.4, 1.42, x => .3 + .05 * Math.cos(x * 13)), ...[-1.26, -1, -.74, .72, .98, 1.26].map((x, i) => rose(x, .36 + (i % 2) * .06, .095))] },
    { z: .5, c: TOP, s: [[-1.24, 1.2], [-.96, .9], [-.68, 1.1], [-.42, .7], [.46, .75], [.72, 1.1], [1, .92], [1.26, 1.2]].flatMap(a => bush(...a)) },
    { z: .76, c: HERS, s: her(.48, -.02), her: 1 }]; }
};
function makeWorld(name) {
  const g = new T3.Group(), layers = WORLDS[name]().sort((a, b) => a.z - b.z).map((l, i, all) => {
    const geo = new T3.ExtrudeGeometry(l.s, { depth: .022, bevelEnabled: false, curveSegments: 14 }); if (l.k) geo.scale(l.k, l.k, 1);
    const m = mesh(geo, new T3.MeshStandardMaterial({ color: l.c, roughness: .95, envMapIntensity: 0, emissive: l.glow ? '#cdbcff' : '#000', emissiveIntensity: l.glow ? .3 : 0 }), 0, 0, l.z);
    if (l.glow) m.castShadow = false; m.userData.at = l.her ? .62 : i / all.length * .5; m.userData.her = l.her; g.add(m); return m; });
  return { g, layers };
}

const books = BOOKS.map(makeBook);

/* ---------- Letters that rise from the page and become stars ---------- */
const letters = (() => {
  const [c, x] = cv(512, 512), A = 'airelmswonthkdgyfbcuvpqzAREMSW&?!;,“”éxjQGKTHDLNBFCYVPOIUZXJf*gy&a'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) { x.font = `${i % 3 ? '' : 'italic '}400 44px ${TXT}`; x.fillText(A[i], i % 8 * 64 + 32, (i >> 3) * 64 + 32); }
  const n = small ? 80 : 130, s = new Float32Array(n * 4), k = new Float32Array(n), g = new T3.BufferGeometry(); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); for (let i = 0; i < n; i++) k[i] = i % 64;
  g.setAttribute('position', new T3.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new T3.BufferAttribute(s, 4)); g.setAttribute('k', new T3.BufferAttribute(k, 1));
  const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 }, px: { value: 1 }, map: { value: tex(c, false) } },
    vertexShader: `attribute vec4 s;attribute float k;uniform float t,px;varying float vk,va,vr;varying vec3 vc;
      void main(){float l=fract(t*(.028+.03*s.z)+s.x),e=l*l*(3.-2.*l);float r=.15+e*(1.1+s.w*1.5),q=s.y*6.283+l*2.4;
      vec3 p=vec3(cos(q)*r*1.25,.3+l*3.4,sin(q)*r*.5-.1);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
      gl_PointSize=px*mix(.13,.05,l)*(.6+s.w*.8)/-v.z;vk=k;vr=(s.y-.5)*3.+l*3.*(s.z-.5);va=smoothstep(0.,.14,l)*(1.-smoothstep(.62,1.,l))*.8;vc=mix(vec3(.4,.27,.74),vec3(1.),smoothstep(.5,1.5,p.y));}`,
    fragmentShader: `uniform sampler2D map;uniform float a;varying float vk,va,vr;varying vec3 vc;
      void main(){vec2 p=gl_PointCoord-.5;float c=cos(vr),s=sin(vr);p=mat2(c,-s,s,c)*p*1.3+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;
      vec2 cell=vec2(mod(vk,8.),floor(vk/8.));float o=texture2D(map,vec2((cell.x+p.x)/8.,1.-(cell.y+p.y)/8.)).a*va*a;if(o<.01)discard;gl_FragColor=vec4(vc,o);}` });
  const p = new T3.Points(g, m); p.frustumCulled = false; scene.add(p); return m.uniforms;
})();

/* ---------- Framing ---------- */
let vw, vh, dist, base, edge, tall, half, dpr = Math.min(devicePixelRatio || 1, 2);
const TAN = Math.tan(cam.fov * PI / 360), ELEV = .27;
function size() {
  vw = hero.clientWidth; vh = hero.clientHeight; tall = vw / vh < .8;
  gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); cam.aspect = vw / vh;
  dist = Math.max((tall ? (vh < 760 ? 7.2 : 6.6) : 4.75) / 2 / TAN, 3.45 / cam.aspect / 2 / TAN);
  base = tall ? (vw >= 600 ? .64 : vh < 760 ? .56 : .585) : vw < 1080 ? .62 : .675;
  half = (dist + 1.6) * TAN * cam.aspect; edge = tall ? half + .12 : clamp(half * .68, 2.35, 3.5);
  letters.px.value = vh * dpr / TAN / 2; stars(); wake();
}

/* ---------- Poses ---------- */
const Q = (x, y, z = 0) => new T3.Quaternion().setFromEuler(new T3.Euler(x, y, z, 'YXZ'));
const qSpine = Q(PI / 2, PI / 2), qFace = Q(PI / 2 - .2, .16), qLie = Q(0, 0), q = new T3.Quaternion(), v = new T3.Vector3(), c = new T3.Vector3(), a3 = new T3.Vector3(), b3 = new T3.Vector3();
const slot = d => { const s = Math.sign(d), m = Math.abs(d), e = edge * (1 + (1 - intro) * 1.4); return s * (m < 1 ? m * e : m < 2 ? e + (m - 1) * .46 : e + .46 + (m - 2) * 22); };
let u = 0, intro = 0, read = 0, px = 0, py = 0, mx = 0, my = 0;
function pose(b, i) {
  const o = b.o, out = seg(o, 0, .32), lie = seg(o, .42, .62), open = seg(o, .54, .78), up = clamp((o - .7) / .3);
  let d = ((i - u) % N + N) % N; if (d > N / 2) d -= N;
  /* shelf -> facing you -> lying open; books on the shelf sit further back, so they are drawn smaller */
  const k = b.size * mix(tall ? .86 : .78, 1, out); b.root.scale.setScalar(k);
  a3.set(slot(d), (H + .09) / 2 * k, -1.25 - W / 2); b3.set(0, H / 2 + .2, tall ? .1 : .5); v.copy(a3).lerp(b3, out); v.y += Math.sin(out * PI) * .16;
  b3.set(0, T / 2 + .015, 0); v.lerp(b3, lie); v.y += Math.sin(lie * PI) * .22;
  q.copy(qSpine).slerp(qFace, out).slerp(qLie, lie);
  c.set(W / 2 * (1 - open), T / 2, 0).multiplyScalar(k).applyQuaternion(q);
  b.root.position.copy(v).sub(c); b.root.quaternion.copy(q);
  b.root.visible = Math.abs(d) < 2.4 || o > 0;
  b.L.rotation.z = -PI * (1 - open); b.spn.rotation.z = open * PI / 2; b.spn.scale.x = 1 - open * .96; b.spn.position.set(-.004 * (1 - open), -T / 2 * open, 0);
  b.pr.scale.y = b.pl.scale.y = Math.max(.001, open);
  const p = up * (1 - seg(read, 0, .55)); b.world.g.visible = p > .001;
  for (const m of b.world.layers) { const t = back((p - m.userData.at * .62) / .62); m.visible = t > .001; m.rotation.x = -(1 - t) * PI / 2; m.scale.y = Math.max(.001, .35 + .65 * t); }
  return p;
}

/* ---------- Loop ---------- */
let last = 0, busy = true, seen = true, raf = 0, clock = 0, slow = 0, warm = 0, was = '';
function frame(now) {
  raf = 0; const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; clock += dt;
  const ease = k => 1 - Math.exp(-dt * k);
  /* step the books: the old one folds away before the new one opens */
  let moving = false; const free = books.every((b, i) => i === cur || b.o < .46);
  books.forEach((b, i) => { const g = i === cur ? 1 : 0, was = b.o; if (calm) b.o = g; else if (g) { if (free && clock > .5) b.o = Math.min(1, b.o + dt / 3.7); } else b.o = Math.max(0, b.o - dt / 1.9); if (b.o !== was) moving = true; });
  u = calm ? turn : mix(u, turn, ease(3)); intro = calm ? 1 : clamp(intro + dt / 3.4); read = calm ? +reading : mix(read, +reading, ease(3.2)); if (Math.abs(read - reading) < .0005) read = +reading;
  if (was !== (was = cur + '|' + reading)) moving = true;
  if (Math.abs(u - turn) > .0005 || intro < 1 || (read > 0 && read < 1)) moving = true;
  const ie = 1 - (1 - intro) ** 3, keep = intro; intro = ie; let p = 0; books.forEach((b, i) => { const r = pose(b, i); if (i === cur) p = r; }); intro = keep;
  letters.a.value = calm ? 0 : mix(letters.a.value, p * (1 - read), ease(2)); letters.t.value = clock; glow.intensity = p * .7;

  /* camera: a slow breath, a little parallax, and a move overhead to read */
  px = mix(px, mx, ease(2.4)); py = mix(py, my, ease(2.4));
  const r = seg(read, 0, 1), sway = calm ? 0 : Math.sin(clock * .22) * .035, az = (px * .12 + sway) * (1 - r), el = mix(ELEV - py * .045, 1.5, r);
  const push = 1 + (1 - ie) * -.16, rw = tall || vw < 760 ? W * 1.07 : W * 2.35, rd = Math.max(rw / cam.aspect, H * 1.12 * vh / (vh - 110)) / 2 / TAN;
  const D = mix(dist * push, rd, r), tx = tall || vw < 760 ? r * W / 2 * books[cur].size : 0;
  cam.position.set(tx + Math.sin(az) * Math.cos(el) * D, .2 + Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D); cam.lookAt(tx, .2, 0);
  cam.setViewOffset(vw, vh, 0, mix(-(base - .5) * vh, 34, r), vw, vh);
  sky.style.transform = `translate3d(0,${-50 * r}%,0)`;

  if (moving || busy) gl.shadowMap.needsUpdate = true; busy = moving; gl.render(scene, cam);
  if (!warm++) requestAnimationFrame(() => hero.classList.add('lit'));
  /* step resolution down if a phone cannot keep up */
  if (warm > 30 && dt < .1) { slow = mix(slow, dt, .04); if (slow > .026 && dpr > 1.25) { dpr = Math.max(1.25, dpr - .35); slow = 0; size(); } }
  if (playing && !reading && books[cur].o === 1 && (wait += dt) > 6) go(cur + 1, true);
  if (!calm || moving) wake();
}
const sky = document.querySelector('.sky');
wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); };
gl.shadowMap.autoUpdate = false;
new ResizeObserver(size).observe(hero); size();
new IntersectionObserver(e => { seen = e[0].isIntersecting; last = performance.now(); wake(); }).observe(hero);
document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
stage.addEventListener('webglcontextlost', e => { e.preventDefault(); seen = false; }); stage.addEventListener('webglcontextrestored', () => { seen = busy = true; wake(); });

/* ---------- Touch and pointer ---------- */
const ray = new T3.Raycaster(), pt = new T3.Vector2(); let down = null;
const hit = e => { const r = stage.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(books.filter(b => b.root.visible).map(b => b.root))[0]; return h ? h.object.userData.i : -1; };
hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / vw * 2 - 1; my = e.clientY / vh * 2 - 1; if (e.target === stage && !down) stage.classList.toggle('hit', !reading && hit(e) >= 0); } else if (down) mx = clamp((down.x - e.clientX) / 160, -1, 1); });
stage.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null; if (e.pointerType !== 'mouse') mx = 0; if (reading) return;
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1)); else if (Math.hypot(dx, dy) < 8 && e.target === stage) { const i = hit(e); if (i === cur) setRead(true); else if (i >= 0) go(i); } });
addEventListener('pointercancel', () => { down = null; mx = 0; });
}
}
