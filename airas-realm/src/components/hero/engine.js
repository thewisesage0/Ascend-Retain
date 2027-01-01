/* Aira's Realm hero.
   A white space, a world made of ink, and real books in orbit around it.
   One number, `spin.x`, says which book is in front. Dragging, tapping and autoplay all just move that number. */
import * as T from 'three';

/* The book list comes from the site: { slug, name, kind, cover, thumb, spine, crop } for each. `crop` marks the lettering on the cover, reused on the spine: [x, y, width, height] as fractions. */
export function mountHero(root, opts) {
const BOOKS = opts.books.map(b => ({ ...b, title: b.crop || null, spine: b.spine || '#070506', ratio: 0 }));
const N = BOOKS.length, BY = opts.penName || '', STAY = 6.5;
const FONT = '"Zalando Sans Expanded Variable","Zalando Sans Expanded"';
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const offs = []; let dead = false, cleanup = () => {};
const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
const $ = id => root.querySelector('#' + id), hero = root, stage = $('stage'), near = $('near'), rail = $('rail');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const wrap = (v, n) => ((v % n) + n) % n;
const PI = Math.PI;

/* A spring that keeps its speed, so every move flows into the next. */
class Spring {
  constructor(x, k = 30, z = 1) { this.x = this.to = x; this.v = 0; this.k = k; this.c = 2 * Math.sqrt(k) * z; }
  step(dt) { if (calm) { this.x = this.to; this.v = 0; return; } for (let n = Math.ceil(dt / .008), h = dt / n; n--;) { this.v += ((this.to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } }
}
const spin = new Spring(calm ? 0 : -3, 15, .95), dive = new Spring(0, 20, 1), yaw = new Spring(0, 22, .8), pitch = new Spring(0, 22, .9), orb = new Spring(0, 26, .52), grow = new Spring(0, 16, .8), word = new Spring(0, 5, 1), px = new Spring(0, 24, 1), py = new Spring(0, 24, 1);

/* ---------- Page controls ---------- */
rail.innerHTML = BOOKS.map((b, i) => `<button data-i="${i}" aria-pressed="false" aria-label="${esc(b.name)}"><img src="${esc(b.thumb)}" alt="" draggable="false"></button>`).join('')
  + (N > 1 ? '<button class="pp" id="pp"><svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="15.9" stroke="#12052e1f"/><circle id="arc" cx="18" cy="18" r="15.9" pathLength="100"/><path id="ppi" fill="currentColor"/></svg></button>' : '');
let cur = -1, playing = !calm && N > 1, wait = 0, diving = false, held = null, ready = false;
function show(i) {
  if (i === cur) return; const first = cur < 0; cur = i; const b = BOOKS[i], cap = root.querySelector('.cap'), fi = $('flatimg');
  rail.querySelectorAll('[data-i]').forEach((e, k) => e.setAttribute('aria-pressed', k === i));
  const put = () => { $('bt').textContent = $('nt').textContent = b.name; $('bg').textContent = $('ng').textContent = BY ? `${b.kind || 'Novel'} by\u00a0${BY}` : (b.kind || ''); $('bt').href = $('open').href = '/books/' + b.slug; if (fi) { fi.src = b.cover; fi.alt = b.name; } cap.classList.remove('off'); };
  if (first || calm) put(); else { cap.classList.add('off'); setTimeout(put, 240); }
}
function play(v) { if (N < 2) v = false; playing = v; if (!$('pp')) return; wait = 0; $('pp').setAttribute('aria-label', v ? 'Pause' : 'Play'); $('ppi').setAttribute('d', v ? 'M13.5 12h3v12h-3zM19.5 12h3v12h-3z' : 'M14.5 11.5 25 18l-10.5 6.5z'); $('arc').style.strokeDashoffset = 100; }
function to(n) { spin.to = n; wait = 0; show(wrap(n, N)); wake(); }
function pick(i) { let d = wrap(i - spin.to, N); if (d > N / 2) d -= N; to(spin.to + d); }
function look(v) {
  if (v === diving || (v && !ready)) return; diving = v; dive.to = +v; hero.classList.toggle('dive', v); near.hidden = !v;
  document.body.classList.toggle('dive', v); if (v) { play(false); spin.to = Math.round(spin.to); yaw.x = 0; yaw.to = calm ? 0 : PI * 2; } else { yaw.to = Math.round(yaw.x / PI / 2) * PI * 2; pitch.to = 0; }
  (v ? $('shut') : $('look')).focus({ preventScroll: true }); wake();
}
let wake = () => {};
show(0); play(playing);
rail.onclick = e => { const b = e.target.closest('button'); if (b) b.id === 'pp' ? play(!playing) : (play(false), pick(+b.dataset.i)); };
let seen = true;
$('look').onclick = () => look(true); $('shut').onclick = () => look(false);
on(window, 'keydown', e => { if (!seen || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable) return; if (e.metaKey || e.ctrlKey || e.altKey) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (e.key === 'Escape') look(false); else if (d && diving) { yaw.to += d * .6; wake(); } else if (d) { play(false); to(spin.to + d); } });

/* ---------- Stage ---------- */
let gl;
try { gl = new T.WebGLRenderer({ canvas: stage, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { hero.classList.add('flat', 'up'); }
if (gl) {
const D = 10, FOV = 24, TAN = Math.tan(FOV * PI / 360), BACK = -.4;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .5, 40); cam.position.z = D;
gl.setClearColor(0xffffff, 0); let dpr = Math.min(devicePixelRatio || 1, 2);

/* A photo studio, seen only in reflections: tall softboxes that sweep across the lamination as a book turns. */
const env = (() => { const s = new T.Scene(), box = (k, x, y, z, w, h, c = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#2c2836', side: 1 })));
  box(5, -7, 2, 5, .8, 12); box(4.5, 8.6, 1, 1.2, .8, 12); box(5, 0, 9, 2, 12, 4); box(1.4, 0, -9, 0, 18, 10, '#e9e0ff'); box(1.6, -9, 0, -6, 2, 9, '#cdb8ff'); box(2, 5, -7, 5, 6, 3, '#e9e0ff');
  const p = new T.PMREMGenerator(gl), t = p.fromScene(s, .012).texture; p.dispose(); return t; })();
scene.environment = env; scene.environmentIntensity = .5;
const sun = new T.DirectionalLight('#fff', 1.7); sun.position.set(-3, 4, 7); scene.add(sun, new T.AmbientLight('#fff', 1.1));

/* ---------- The ink world and the name, drawn together so the lettering can turn white and bend inside the glass ---------- */
const ink = new T.ShaderMaterial({ transparent: true, depthWrite: true, depthTest: true,
  uniforms: { res: { value: new T.Vector2() }, c: { value: new T.Vector2() }, R: { value: 1 }, R0: { value: 1 }, wob: { value: 0 }, t: { value: 0 }, dive: { value: 0 }, word: { value: 0 }, wordA: { value: 1 }, z: { value: 0 }, dpr: { value: 1 }, map: { value: null }, ptr: { value: new T.Vector2() }, sh: { value: new T.Vector4() } },
  vertexShader: 'varying vec2 u;uniform float z;void main(){u=uv;gl_Position=vec4(position.xy*2.,z,1.);}',
  fragmentShader: `precision highp float;
  varying vec2 u;uniform vec2 res,c,ptr;uniform float R,R0,wob,t,dive,word,wordA,dpr;uniform vec4 sh;uniform sampler2D map;
  float name(vec2 p){vec2 q=p/res;float e=clamp(word*2.2-q.x*1.1,0.,1.);e=1.-pow(1.-e,4.);return texture2D(map,q+vec2(0.,(1.-e)*.05)).r*e*wordA;}
  void main(){
    vec2 p=u*res,q=p-c;float r=length(q),a=atan(q.y,q.x);
    float E=R*(1.+wob*(sin(a*3.+t*2.1)*.5+sin(a*5.-t*2.7)*.28+sin(a*2.+t*1.3)*.42));
    float aa=.75/dpr,disc=1.-smoothstep(-aa,aa,r-E);
    /* ink outside the world: the name in midnight on white, and a soft shadow */
    vec2 g=(p-sh.xy)/sh.zw;float shade=exp(-dot(g,g)*2.4)*.3*(1.-dive);
    float n=name(p);vec3 mid=vec3(.071,.02,.18);
    vec3 col=mid;float al=max(n,shade*(1.-n));
    if(disc>.001){
      vec2 s=q/E;float rr=min(dot(s,s),1.),z=sqrt(1.-rr),edge=pow(rr,3.);
      vec2 st=s/(1.+z)*(E/R0)*2.1+ptr*.12;float T=t*.16;
      vec2 w=st+vec2(T*.35,-T*.2);
      for(float i=1.;i<6.;i++){w+=vec2(.62,.5)/i*vec2(sin(i*w.y*1.25+T*1.3+i*1.7),cos(i*w.x*1.15-T+i*2.3));}
      float f=.5+.5*sin(w.x*1.7+w.y*1.1),k=1.-abs(sin(w.x*1.1-w.y*1.6+f*1.4));
      vec3 b=mix(vec3(.035,.008,.105),vec3(.145,.03,.43),smoothstep(.1,.95,f));
      b=mix(b,vec3(.33,.07,.98),smoothstep(.55,1.,k)*.62);
      b+=vec3(.62,.46,1.)*pow(k,14.)*.55;
      /* glass: a bright limb on the light side, a deep one opposite, and one clean softbox */
      float solid=1.-dive,li=dot(s,normalize(vec2(-.62,.78)));
      b*=mix(1.,.55+.45*smoothstep(-1.,.4,li),solid);
      b+=solid*(vec3(.72,.58,1.)*pow(1.-z,3.2)*smoothstep(-.1,1.,li)*1.1+vec3(.35,.12,1.)*pow(1.-z,2.6)*smoothstep(.1,1.,-li)*.8);
      vec2 h=vec2(dot(s,normalize(vec2(-.62,.78))),dot(s,normalize(vec2(.78,.62))));
      float win=smoothstep(.80,.835,h.x)*(1.-smoothstep(.885,.905,length(s)))*(1.-smoothstep(.30,.42,abs(h.y)));
      b+=solid*win*.5;
      /* the name, bent by the glass with a trace of colour split at the rim */
      float bend=.05*edge*solid;vec3 nm=vec3(name(c+q*(1.-bend*.93)),name(c+q*(1.-bend)),name(c+q*(1.-bend*1.07)));
      b*=1.-dive*.3;b=mix(b,vec3(1.),nm);
      col=mix(col,b,disc);al=mix(al,1.,disc);
    }
    if(al<.003)discard;gl_FragColor=vec4(col,al);}` });
const inkMesh = new T.Mesh(new T.PlaneGeometry(1, 1), ink); inkMesh.frustumCulled = false; inkMesh.renderOrder = 1; scene.add(inkMesh); const U = ink.uniforms;

/* ---------- Books ---------- */
const H = 2, THICK = .3, BOARD = .026;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = s => { const t = new T.CanvasTexture(s); t.colorSpace = T.SRGBColorSpace; t.anisotropy = gl.capabilities.getMaxAnisotropy(); return t; };
/* Laminated print: true to the artwork's colours, with a clear gloss on top. */
const print = (map, extra) => new T.MeshPhysicalMaterial({ map, color: '#d2d2d2', emissive: '#fff', emissiveMap: map, emissiveIntensity: .3, roughness: .62, clearcoat: 1, clearcoatRoughness: .07, specularIntensity: .15, ...extra });
const groove = (() => { const [c, x] = canvas(512, 8); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 8); const g = x.createLinearGradient(10, 0, 40, 0); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#000'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(10, 0, 30, 8); return new T.CanvasTexture(c); })();
const pages = turn => { const [c, x] = canvas(turn ? 4 : 256, turn ? 256 : 4); for (let i = 0; i < 256; i++) { const v = 244 - (i % 3 ? 0 : 22) - Math.random() * 9; x.fillStyle = `rgb(${v},${v - 2},${v + 3})`; turn ? x.fillRect(0, i, 4, 1) : x.fillRect(i, 0, 1, 4); } return new T.MeshStandardMaterial({ map: tex(c), roughness: .95 }); };
const side = pages(false), top = pages(true);
function boardGeo(w, flip) {
  const s = new T.Shape(), r = .02, x = w / 2 - .005, y = H / 2 - .005; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth: BOARD - .01, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 3, curveSegments: 6 }), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, flip ? .5 - p.getX(i) / w : .5 + p.getX(i) / w, .5 + p.getY(i) / H); return g;
}
function spineArt(b, img) {
  const w = 256, h = Math.round(w * H / (THICK + .05)), [c, x] = canvas(w, h); x.fillStyle = b.spine; x.fillRect(0, 0, w, h);
  if (b.title) { const [fx, fy, fw, fh] = b.title, sw = fw * img.width, sh = fh * img.height, tall = w * .86, long = tall * sw / sh, [k, y] = canvas(Math.round(long), Math.round(tall));
  y.drawImage(img, fx * img.width, fy * img.height, sw, sh, 0, 0, k.width, k.height); y.globalCompositeOperation = 'destination-in';
  for (const [ax, ay, n] of [[1, 0, k.width], [0, 1, k.height]]) { const g = y.createLinearGradient(0, 0, ax * n, ay * n), e = ax ? .05 : .1; g.addColorStop(0, '#0000'); g.addColorStop(e, '#000'); g.addColorStop(1 - e, '#000'); g.addColorStop(1, '#0000'); y.fillStyle = g; y.fillRect(0, 0, k.width, k.height); }
  x.save(); x.translate(w / 2, h * .44); x.rotate(PI / 2); x.drawImage(k, -k.width / 2, -k.height / 2); x.restore(); }
  else { x.save(); x.translate(w / 2, h * .43); x.rotate(PI / 2); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '-1px'; x.font = `500 56px ${FONT}`;
  const lines = twoLines(b.name.toUpperCase()), widest = Math.max(...lines.map(l => x.measureText(l).width)), fit = Math.min(1, h * .6 / widest); x.scale(fit, fit);
  lines.forEach((l, k) => x.fillText(l, 0, lines.length > 1 ? (k ? 38 : -34) : 2)); x.restore(); }
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.save(); x.translate(w / 2, h * .83); x.rotate(PI / 2); x.textAlign = 'center'; x.letterSpacing = '9px'; x.font = `500 42px ${FONT}`; if (BY) x.fillText(BY.toUpperCase().slice(0, 18), 0, 2); x.restore();
  mark(x, w / 2, h * .07, 34); return tex(c);
}
function twoLines(t) { const w = t.split(/\s+/); if (w.length < 2) return [t]; let best = 1, gap = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < gap) { gap = d; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
function mark(x, a, b, r) { x.save(); x.translate(a, b); x.fillStyle = x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 0, r * .55, 0, 7); x.fill(); x.rotate(-.38); x.lineWidth = r * .08; x.beginPath(); x.ellipse(0, 0, r, r * .3, 0, 0, 7); x.stroke(); x.restore(); }
function backArt(b, img) {
  const w = 600, h = Math.round(w / b.ratio), [c, x] = canvas(w, h), [s, y] = canvas(24, 32); y.translate(24, 0); y.scale(-1, 1); y.drawImage(img, 0, 0, img.width, img.height * .66, 0, 0, 24, 32);
  x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h); x.globalAlpha = .62; x.fillStyle = b.spine; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
  mark(x, w / 2, h * .4, 58); x.fillStyle = '#fff'; x.textAlign = 'center'; x.letterSpacing = '4px'; x.font = `400 34px ${FONT}`; x.fillText(`${opts.titleA} ${opts.titleB}`, w / 2, h * .53); return tex(c);
}
function makeBook(b, img) {
  const w = H * b.ratio, g = new T.Group(), add = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const bump = { bumpMap: groove, bumpScale: 1.2 };
  add(boardGeo(w), print(tex(img), bump), 0, 0, THICK / 2 - BOARD + .005);
  add(boardGeo(w, true), print(backArt(b, img)), 0, 0, -THICK / 2 + .005);
  add(new T.BoxGeometry(w - .055, H - .075, THICK - BOARD * 2 + .004), [side, side, top, top, side, side], -.012);
  const s = new T.PlaneGeometry(THICK, H, 24, 1), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .042 * Math.sqrt(Math.max(0, 1 - (p.getX(i) / (THICK / 2)) ** 2))); s.computeVertexNormals(); s.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0)));
  add(s, print(spineArt(b, img), { side: 2 }), -w / 2 + .004); g.traverse(o => { o.renderOrder = 2; }); g.rotation.order = 'YXZ'; scene.add(g); return { g, w };
}

/* The orbit: a hairline of polished metal, and drops of the same ink. */
const ring = new T.Mesh(new T.TorusGeometry(1, .0042, 10, 260), new T.MeshStandardMaterial({ color: '#cbbcff', metalness: 1, roughness: .22, envMapIntensity: 2.6, transparent: true })); ring.renderOrder = 2; scene.add(ring);
const drops = [[.55, .062, 1.02], [1.35, .03, .97], [2.6, .046, 1.06], [3.9, .026, 1.0], [5.35, .052, .98], [5.75, .02, 1.05]].map(([a, r, k]) => { const m = new T.Mesh(new T.SphereGeometry(r, 40, 28), new T.MeshPhysicalMaterial({ color: '#1a0552', emissive: '#1d0470', emissiveIntensity: .5, roughness: .2, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.3 })); m.renderOrder = 2; scene.add(m); return { m, a, k }; });

/* ---------- Layout, measured in screen pixels ---------- */
let vw, vh, L = {}, K, books = [];
function layout() {
  vw = hero.clientWidth; vh = hero.clientHeight; if (!vw) return;
  const foot = root.querySelector('.foot').offsetTop, stacked = vw / vh < 1.05, gut = parseFloat(getComputedStyle(root.querySelector('.foot')).paddingLeft), y0 = 66, zone = foot - y0;
  const [c, x] = canvas(Math.round(vw * dpr), Math.round(vh * dpr)), font = s => { x.font = `300 ${s}px ${FONT},sans-serif`; x.letterSpacing = -s * .035 + 'px'; };
  x.scale(dpr, dpr); x.fillStyle = '#000'; x.fillRect(0, 0, vw, vh); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  const A = opts.titleA, B = opts.titleB, size = (s, w) => { font(100); const m = x.measureText(s); return w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * 100; }, CAP = .715;
  const put = (s, f, left, base) => { font(f); x.fillText(s, left + x.measureText(s).actualBoundingBoxLeft, base); };
  if (stacked) {
    const w = Math.min(vw - gut * 2, 900), f1 = Math.min(size(A, w), zone * .19 / CAP), f2 = Math.min(size(B, w), zone * .19 / CAP), f = Math.min(f1, f2), cap = f * CAP;
    L.front = Math.min(zone - cap * 1.55 - 26, vw * .74 / .75); L.cx = vw / 2; L.cy = y0 + (zone - 14) / 2 + 4;
    font(f); const lw = s => { const m = x.measureText(s); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
    put(A, f, (vw - lw(A)) / 2, L.cy - L.front / 2 + cap * .2); put(B, f, (vw - lw(B)) / 2, L.cy + L.front / 2 + cap * .8);
    L.R = Math.min(vw * .47, L.front / 2 + cap * .3); L.side = L.front * .62; L.rx = Math.max(vw * .5 + L.side * .06, L.R + L.side * .3);
  } else {
    L.front = Math.min(zone * .86, vw * .4); L.cx = vw / 2; L.cy = y0 + zone * .5 - 2; const gap = L.front * .77 + 44, w = (vw - gut * 2 - gap) / 2, f = Math.min(size(A, w), size(B, w), zone * .2 / CAP), cap = f * CAP, base = L.cy - L.front / 2 + cap + zone * .015;
    font(f); const m = x.measureText(B); put(A, f, gut, base); put(B, f, vw - gut - m.actualBoundingBoxLeft - m.actualBoundingBoxRight, base);
    L.R = Math.min(zone * .485, vw * .25); L.side = L.front * .56; L.rx = Math.min(vw * .345, L.R + L.side * .95); L.drop = Math.max(0, base + 22 - (L.cy - L.side / 2));
  }
  L.drop = stacked ? 0 : L.drop; L.stacked = stacked;
  if (U.map.value) U.map.value.dispose(); const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; U.map.value = t;
  gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); K = vh / 2 / TAN;
  U.res.value.set(vw, vh); U.dpr.value = dpr; U.R0.value = L.R; const v = new T.Vector3(0, 0, BACK).project(cam); U.z.value = v.z;
  cap0 = 0; wake();
}
let cap0 = 0;
const at = z => K / (D - z), place = (o, x, y, z) => o.position.set((x - vw / 2) / at(z), (vh / 2 - y) / at(z), z);

/* ---------- One frame ---------- */
let raf = 0, last = 0, clock = 0, slow = 0, frames = 0, born = 0;
function pose() {
  const d = smooth(dive.x), dv = dive.x, idle = calm ? 0 : 1, sp = spin.v;
  const dx = L.stacked ? vw / 2 : vw * .69, zone2 = L.stacked ? near.offsetTop || vh * .66 : vh, dy = L.stacked ? 60 + (zone2 - 60) / 2 : vh / 2, dh = L.stacked ? Math.min(zone2 - 104, vw * .86 / .75) : Math.min(vh * .76, vw * .5);
  books.forEach(({ g, w }, i) => {
    let a = wrap(i - spin.x + N / 2, N) - N / 2; const me = i === cur, phi = a * PI / 2 * (4 / N), s = Math.sin(phi), c = Math.cos(phi), f = smooth((c - .05) / .95) ** 1.4, z = c * 1.9, back = clamp(-c);
    let hgt = mix(L.side, L.front, f) * (1 - back * .3) * clamp(grow.x * 1.15), X = L.cx + s * L.rx, Y = L.cy + (1 - Math.abs(c)) * L.drop + Math.sin(clock * .7 + i * 1.7) * 5 * idle;
    let ry = phi * .56 + .34 * f, rx = .045 * f, rz = -sp * .035 * f;
    ry += sp * .1; ry += px.x * .16 * f; rx += py.x * .09 * f;
    if (me) { hgt = mix(hgt, dh, d); X = mix(X, dx, d); Y = mix(Y, dy, d); ry = mix(ry, .42 + px.x * .1, d) + yaw.x; rx = mix(rx, .05, d) + pitch.x; }
    else { X += Math.sign(s || 1) * d * vw * .6; hgt *= 1 - clamp(dv) * .5; }
    const k = Math.max(hgt, 0) / (H * at(z)); g.visible = k > .002; place(g, X, Y, z); g.scale.setScalar(k || .001); g.rotation.set(rx, ry, rz);
  });
  const rx = L.R * 1.13 / at(0), rz = 1.25; ring.material.opacity = clamp(1 - dv * 2.5); ring.visible = grow.x > .02 && ring.material.opacity > .01; place(ring, L.cx, L.cy, 0); ring.scale.set(rx * mix(.7, 1, grow.x) * (1 + d * 1.6), rz * (1 + d), 1); ring.rotation.set(PI / 2 - .2 + py.x * .04, -.1 + px.x * .03, 0);
  drops.forEach(({ m, a, k }, i) => { const q = a + clock * .05 * idle - spin.x * PI / 2 * .8, zz = Math.cos(q) * 1.15 * k, X = L.cx + Math.sin(q) * L.rx * k * (1 + d * 1.5), Y = L.cy + L.drop * .9 + Math.sin(clock * .6 + i * 2) * 9 * idle + (i % 2 ? -1 : 1) * L.side * (.36 + i * .05); place(m, X, Y, zz); m.scale.setScalar(clamp(grow.x) * (1 - d * .4) * (L.stacked ? .8 : 1)); });

  const far = Math.hypot(Math.max(L.cx, vw - L.cx), Math.max(L.cy, vh - L.cy)) + 60, breathe = 1 + Math.sin(clock * .5) * .006 * idle, base = ready ? Math.max(4, L.R * orb.x * breathe) : 5 + Math.sin(clock * 5) * 1.5;
  U.R.value = mix(base, far, clamp(dv) ** 1.6); U.c.value.set(L.cx, vh - L.cy); U.t.value = clock * 1 + spin.x * .6; U.dive.value = clamp(dv); U.word.value = clamp(word.x); U.wordA.value = 1 - smooth(dv * 2.2);
  U.wob.value = calm ? 0 : Math.min(.05, Math.abs(orb.v) * .012 + Math.abs(dive.v) * .02 + Math.abs(sp) * .0035); U.ptr.value.set(px.x, -py.x);
  U.sh.value.set(L.cx, vh - (L.cy + L.front / 2 + (L.stacked ? 4 : 14)), L.front * .5 * grow.x + .01, L.stacked ? 14 : 20);
}
function frame(now) {
  raf = 0; if (dead) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt;
  if (ready) {
    born += dt; orb.to = 1; if (born > .35 || calm) { grow.to = 1; word.to = 1; } if ((born > .35 || calm) && !hero.classList.contains('up')) hero.classList.add('up');
    if (!held) spin.step(dt); for (const s of [dive, orb, grow, word, px, py]) s.step(dt); if (!held || !diving) { yaw.step(dt); pitch.step(dt); }
    if (playing && !held && !diving && born > 3) { wait += dt; const v = Math.round(100 - wait / STAY * 100); if (v !== cap0) $('arc').style.strokeDashoffset = cap0 = v; if (wait > STAY) { to(spin.to + 1); } }
  }
  pose(); gl.render(scene, cam);
  /* lower the sharpness a step if a phone cannot keep up */
  if (ready && born > 4 && ++frames > 20) { slow = mix(slow || .016, dt, .05); if (slow > .024 && dpr > 1.3) { dpr = Math.max(1.3, dpr - .35); slow = 0; frames = -30; layout(); } }
  if (!calm) wake();
}
wake = () => { if (!dead && !raf && seen && !document.hidden && vw) raf = requestAnimationFrame(frame); };
on(document, 'visibilitychange', () => { last = performance.now(); wake(); });
const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; last = performance.now(); wake(); }); io.observe(hero);

/* ---------- Touch: the orbit follows the finger, then glides to the nearest book ---------- */
const ray = new T.Raycaster(), hit = e => { ray.setFromCamera(new T.Vector2(e.clientX / vw * 2 - 1, 1 - (e.clientY - stage.getBoundingClientRect().top) / vh * 2), cam); const h = ray.intersectObjects(books.filter(b => b.g.visible && b.g.position.z > -.5).map(b => b.g))[0]; return h ? books.findIndex(b => b.g === h.object.parent) : -1; };
stage.addEventListener('pointerdown', e => { if (!ready || e.button) return; held = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), v: 0, w: 0, go: false }; });
on(window, 'pointermove', e => {
  if (e.pointerType === 'mouse') { px.to = e.clientX / vw * 2 - 1; py.to = e.clientY / vh * 2 - 1; } if (!held) return;
  const n = performance.now(), dt = Math.max(1, n - held.t) / 1000, dx = e.clientX - held.lx, dy = e.clientY - held.ly; held.lx = e.clientX; held.ly = e.clientY; held.t = n;
  if (!held.go) { if (Math.abs(e.clientX - held.x) < 7) return; held.go = true; stage.classList.add('held'); try { stage.setPointerCapture(e.pointerId); } catch (_) {} if (!diving) play(false); }
  if (diving) { yaw.x += dx * .009; yaw.to = yaw.x; pitch.x = pitch.to = clamp(pitch.x + dy * .005, -.6, .6); held.w = mix(held.w, dx * .009 / dt, .4); }
  else { const s = -dx / (L.rx * 1.15); spin.x += s; held.v = mix(held.v, s / dt, .4); show(wrap(Math.round(spin.x), N)); } wake();
});
const drop = e => { if (!held) return; const h = held; held = null; stage.classList.remove('held'); const stale = performance.now() - h.t > 90;
  if (h.go) { if (diving) { yaw.v = stale ? 0 : h.w; yaw.to = yaw.x + (stale ? 0 : h.w * .35); pitch.to = 0; } else { spin.v = stale ? 0 : clamp(h.v, -7, 7); const start = Math.round(spin.x + spin.v * .22); to(start); } }
  else if (e.type === 'pointerup' && !diving) { const i = hit(e); if (i === cur) look(true); else if (i >= 0) { play(false); pick(i); } } wake(); };
on(window, 'pointerup', drop); on(window, 'pointercancel', drop);
stage.addEventListener('webglcontextlost', e => { e.preventDefault(); seen = false; }); stage.addEventListener('webglcontextrestored', () => { seen = true; wake(); });

/* ---------- Load everything, then let the drop of ink open ---------- */
const placeholder = b => { const [c, x] = canvas(600, 800), g = x.createLinearGradient(0, 0, 600, 800); g.addColorStop(0, '#12052e'); g.addColorStop(1, '#5a17ff'); x.fillStyle = g; x.fillRect(0, 0, 600, 800); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `300 52px ${FONT}`; twoLines(b.name.toUpperCase()).forEach((l, k) => x.fillText(l, 300, 380 + k * 64)); return c; };
const load = b => new Promise(ok => { const i = new Image(); try { if (new URL(b.cover, location.href).origin !== location.origin) i.crossOrigin = 'anonymous'; } catch (_) {} i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => ok(placeholder(b)); i.src = b.cover; });
const fonts = Promise.race([Promise.all([300, 400, 500].map(w => document.fonts.load(`${w} 40px "Zalando Sans Expanded Variable"`, 'A'))), new Promise(r => setTimeout(r, 3000))]).catch(() => {});
layout(); const ro = new ResizeObserver(layout); ro.observe(hero);
Promise.all([fonts, ...BOOKS.map(load)]).then(async ([, ...imgs]) => {
  if (dead) return; layout(); for (let i = 0; i < N; i++) { BOOKS[i].ratio = clamp(imgs[i].width / imgs[i].height, .5, .95); books.push(makeBook(BOOKS[i], imgs[i])); await new Promise(r => setTimeout(r)); if (dead) return; }
  scene.traverse(o => [].concat(o.material || []).forEach(m => { for (const k of ['map', 'emissiveMap', 'bumpMap']) if (m[k]) gl.initTexture(m[k]); }));
  await gl.compileAsync(scene, cam); if (dead) return; ready = true; spin.to = 0; last = performance.now(); wake();
}).catch(e => { console.error(e); hero.classList.add('flat', 'up'); });
cleanup = () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }); }); env.dispose?.(); gl.dispose(); gl.forceContextLoss?.(); };
}
else $('flatimg')?.setAttribute('src', BOOKS[0]?.cover || '');
return () => { dead = true; offs.forEach(f => f()); cleanup(); document.body.classList.remove('dive'); };
}
