/* The opening scene: one book in a dark room.
   Scrolling opens it, light pours out of the pages until the room is white, and then every turn of the page is one of her novels.
   A single number, `beat`, drives everything: 0 closed, 1 open, then one beat per page turn, then the dive into the last blank page. */
import * as T from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const PI = Math.PI, W = 1.5, H = 2, THICK = .2, SERIF = '"Playfair Variable", Georgia, serif', TEXT = '"Newsreader Variable", Georgia, serif';
const INK = '#150636';

export function mountBook(root, { books, title, tagline, penName }) {
  const $ = (q) => root.querySelector(q), stage = $('canvas'), pin = $('.room'), btn = $('.turn-cta'), cap = $('.turn-cap');
  const N = books.length, LEAVES = N + 1, END = 1 + LEAVES, TOTAL = END + 1;
  const offs = []; let dead = false, raf = 0;
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
  let gl;
  try { gl = new T.WebGLRenderer({ canvas: stage, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch { root.classList.add('flat'); document.body.dataset.room = 'dark'; return () => { delete document.body.dataset.room; }; }

  const phone = Math.min(screen.width, screen.height) < 700, TW = phone ? 900 : 1200, TH = TW / .75;
  let dpr = Math.min(devicePixelRatio || 1, 2);
  gl.setClearColor(0, 0); gl.toneMapping = T.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .02, 60), TAN = Math.tan(14 * PI / 180);

  /* ---------- Light: a studio seen only in the foil, one key lamp that throws the shadows ---------- */
  const env = (() => {
    const s = new T.Scene(), box = (k, x, y, z, w, h, c = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#120a24', side: 1 })));
    box(9, -6, 5, 6, 2.4, 9); box(6, 8, 2, 4, 1.4, 11, '#cdbcff'); box(4, 0, 9, 3, 12, 3); box(3, 2, -7, 7, 9, 2, '#b79dff');
    const p = new T.PMREMGenerator(gl), t = p.fromScene(s, .02).texture; p.dispose(); return t;
  })();
  scene.environment = env;
  const key = new T.DirectionalLight('#fff', 2); key.position.set(-2.2, 3.2, 5); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); key.shadow.radius = 7; key.shadow.bias = -.0006; key.shadow.normalBias = .012;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.2, bottom: -2.2, near: .5, far: 12 });
  const fill = new T.AmbientLight('#fff', .3); scene.add(key, key.target, fill);

  /* ---------- Printing ---------- */
  const sheet = (w = TW, h = TH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const aniso = gl.capabilities.getMaxAnisotropy();
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const U = TW / 1200; // one printing unit
  function paper(side) { // side: which edge meets the spine
    const [c, x] = sheet(); x.fillStyle = '#fff'; x.fillRect(0, 0, TW, TH);
    const g = side === 'l' ? x.createLinearGradient(0, 0, TW * .22, 0) : x.createLinearGradient(TW, 0, TW * .78, 0);
    g.addColorStop(0, '#2a165c52'); g.addColorStop(.25, '#2a165c1f'); g.addColorStop(1, '#2a165c00'); x.fillStyle = g; x.fillRect(0, 0, TW, TH); return [c, x];
  }
  const lines = (x, text, max) => { const out = []; let l = ''; for (const w of text.split(/\s+/)) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; };
  const even = (x, text, max) => { const n = lines(x, text, max).length; let w = max; while (w > max * .5 && lines(x, text, w - 12 * U).length === n) w -= 12 * U; return lines(x, text, w); }; // no widows
  function fleuron(x, cx, cy, s, color) { // a small printer's flower
    x.save(); x.translate(cx, cy); x.strokeStyle = x.fillStyle = color; x.lineWidth = 2 * U; x.lineCap = 'round';
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(d * s * .5, 0); x.bezierCurveTo(d * s * 1.2, -s * .7, d * s * 1.9, s * .55, d * s * 2.9, 0); x.stroke(); x.beginPath(); x.arc(d * s * 3.15, 0, 3.4 * U, 0, 7); x.fill(); }
    x.beginPath(); x.moveTo(0, -s * .5); x.quadraticCurveTo(s * .1, -s * .1, s * .34, 0); x.quadraticCurveTo(s * .1, s * .1, 0, s * .5); x.quadraticCurveTo(-s * .1, s * .1, -s * .34, 0); x.quadraticCurveTo(-s * .1, -s * .1, 0, -s * .5); x.fill(); x.restore();
  }
  function titlePage() {
    const [c, x] = paper('l'), cx = TW * .53; x.textAlign = 'center'; x.fillStyle = INK;
    const w = title.split(/\s+/), rows = w.length > 1 ? [w.slice(0, -1).join(' '), w.at(-1)] : w; let s = 210 * U; x.font = `400 ${s}px ${SERIF}`;
    s *= Math.min(1, TW * .74 / Math.max(...rows.map((r) => x.measureText(r).width))); x.font = `400 ${s}px ${SERIF}`; rows.forEach((r, i) => press(x, r, cx, TH * .33 + i * s * .98));
    fleuron(x, cx, TH * .33 + rows.length * s * .98 - s * .25, 26 * U, '#5a17ff');
    x.font = `italic 400 ${50 * U}px ${TEXT}`; even(x, tagline, TW * .62).forEach((l, i) => press(x, l, cx, TH * .6 + i * 68 * U, 1.1));
    if (penName) { x.font = `400 ${46 * U}px ${SERIF}`; x.fillText(penName, cx, TH * .88); } return tex(c);
  }
  const press = (x, t, X, Y, k = 3.2) => { x.save(); x.lineWidth = k * U; x.strokeStyle = x.fillStyle; x.lineJoin = 'round'; x.strokeText(t, X, Y); x.fillText(t, X, Y); x.restore(); }; // metal type bites the paper: hairlines print a little fat
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  function textPage(b, i) {
    const [c, x] = paper('l'), cx = TW * .53; x.textAlign = 'center'; x.fillStyle = '#655a7d'; x.font = `italic 400 ${36 * U}px ${TEXT}`; x.fillText(title, cx, TH * .075);
    x.fillStyle = '#5a17ff'; x.font = `400 ${120 * U}px ${SERIF}`; press(x, String(ROMAN[i] ?? i + 1), cx, TH * .225);
    let s = 128 * U, rows; x.fillStyle = INK; do { x.font = `400 ${s}px ${SERIF}`; rows = lines(x, b.name, TW * .76); s *= .94; } while ((rows.length > 3 || rows.some((r) => x.measureText(r).width > TW * .78)) && s > 50 * U);
    rows.forEach((r, k) => press(x, r, cx, TH * .345 + k * s * 1.13)); let y = TH * .345 + rows.length * s * 1.13;
    x.fillStyle = '#655a7d'; x.font = `italic 400 ${44 * U}px ${TEXT}`; x.fillText(b.kind, cx, y - 14 * U); fleuron(x, cx, y + 56 * U, 20 * U, '#5a17ff');
    x.fillStyle = INK; x.font = `400 ${52 * U}px ${TEXT}`; if (b.line) even(x, b.line, TW * .64).slice(0, 4).forEach((l, k) => press(x, l, cx, y + 158 * U + k * 70 * U, 1.1));
    x.fillStyle = '#655a7d'; x.font = `400 ${34 * U}px ${TEXT}`; x.fillText(String(i * 2 + 3), cx, TH * .945); return tex(c);
  }
  function plate(img) {
    const [c, x] = sheet(), r = Math.max(TW / img.width, TH / img.height), w = img.width * r, h = img.height * r; x.drawImage(img, (TW - w) / 2, (TH - h) * .85, w, h);
    const g = x.createLinearGradient(TW, 0, TW * .84, 0); g.addColorStop(0, '#0009'); g.addColorStop(.3, '#0003'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, TW, TH); return tex(c);
  }
  const blank = (side) => tex(paper(side)[0]);
  function endpaper() { // marbled in midnight ink, the way old binders did it
    const w = 300, h = 400, [c, x] = sheet(w, h), d = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let u = i / 60, v = j / 60; for (let k = 1; k < 6; k++) { const a = u; u += .62 / k * Math.sin(k * v * 1.25 + k * 1.7); v += .5 / k * Math.cos(k * a * 1.15 + k * 2.3); }
      const f = .5 + .5 * Math.sin(u * 1.7 + v * 1.1), k = Math.pow(1 - Math.abs(Math.sin(u * 1.1 - v * 1.6 + f * 1.4)), 5), o = (j * w + i) * 4;
      d.data[o] = 26 + 46 * f + 130 * k; d.data[o + 1] = 8 + 14 * f + 110 * k; d.data[o + 2] = 66 + 92 * f + 97 * k; d.data[o + 3] = 255;
    }
    x.putImageData(d, 0, 0); const [b, y] = sheet(900, 1200); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 900, 1200); return tex(b);
  }
  /* The binding: midnight cloth, stamped with silver foil. Three drawings of the same block: colour, metal and depth. */
  function binding() {
    const draw = (x, fg) => {
      x.strokeStyle = x.fillStyle = fg; x.lineCap = 'round'; const S = 1200, V = 1600, cx = S / 2, cy = V * .47;
      const frame = (m, lw, r) => { x.lineWidth = lw; x.beginPath(); x.moveTo(m + r, m); x.lineTo(S - m - r, m); x.arc(S - m, m, r, PI, PI / 2, true); x.lineTo(S - m, V - m - r); x.arc(S - m, V - m, r, -PI / 2, PI, true); x.lineTo(m + r, V - m); x.arc(m, V - m, r, 0, -PI / 2, true); x.lineTo(m, m + r); x.arc(m, m, r, PI / 2, 0, true); x.stroke(); };
      frame(74, 7, 86); frame(98, 2.5, 78);
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.save(); x.translate(a > 0 ? 74 : S - 74, b > 0 ? 74 : V - 74); x.scale(a, b); star(x, 34, 34, 20); x.restore(); }
      /* rays, long and short, broken by the moon's circle */
      for (let i = 0; i < 96; i++) { const a = i / 96 * PI * 2, l = i % 8 === 0 ? 420 : i % 4 === 0 ? 372 : i % 2 ? 318 : 338; x.lineWidth = i % 4 ? 2.2 : 3.4; x.beginPath(); x.moveTo(cx + Math.cos(a) * 288, cy + Math.sin(a) * 288); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.stroke(); if (i % 8 === 0) star(x, cx + Math.cos(a) * 446, cy + Math.sin(a) * 446, 13); }
      x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, 268, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 254, 0, 7); x.stroke();
      /* crescent */
      x.beginPath(); x.arc(cx, cy - 40, 150, .35, PI * 2 - 1.25); x.arc(cx + 62, cy - 78, 118, PI * 2 - 1.42, .62, true); x.closePath(); x.fill();
      star(x, cx + 74, cy - 92, 34); star(x, cx + 132, cy - 20, 14); star(x, cx + 20, cy - 30, 11);
      /* the open book the moon rises from */
      for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { x.lineWidth = k ? 3 : 6; const q = k * 13; x.beginPath(); x.moveTo(cx, cy + 176 - q); x.bezierCurveTo(cx + d * 46, cy + 128 - q, cx + d * 120, cy + 126 - q, cx + d * (178 - k * 5), cy + 148 - q); x.stroke(); }
      /* moon phases, head and foot */
      [-2, -1, 0, 1, 2].forEach((p) => { const X = cx + p * 84, Y = V * .105, r = 24; x.lineWidth = 2.5; x.beginPath(); x.arc(X, Y, r, 0, 7); p ? x.stroke() : x.fill(); if (p) { const s = Math.sign(p), q = Math.abs(p) === 1 ? .1 : .62; x.beginPath(); x.arc(X, Y, r, -PI / 2, PI / 2, s > 0); x.ellipse(X, Y, r * q, r, 0, PI / 2, -PI / 2, s > 0 === (Math.abs(p) === 2)); x.fill(); } });
      x.textAlign = 'center'; let f = 86; x.font = `400 ${f}px ${SERIF}`; f *= Math.min(1, 760 / x.measureText(title).width); x.font = `400 ${f}px ${SERIF}`; x.fillText(title, cx, V * .868);
    };
    const mk = (bg, fg, grain) => { const [c, x] = sheet(1200, 1600); x.fillStyle = bg; x.fillRect(0, 0, 1200, 1600); if (grain) { const n = 128, [p, y] = sheet(n, n), d = y.createImageData(n, n); for (let i = 0; i < n * n; i++) { const a = (i % n) % 4 < 2 ? 1 : 0, b = (i / n | 0) % 4 < 2 ? 1 : 0, v = grain[0] + ((a ^ b) * 2 - 1) * grain[1] + (Math.random() - .5) * grain[1]; d.data.set([v * grain[2][0], v * grain[2][1], v * grain[2][2], 255], i * 4); } y.putImageData(d, 0, 0); x.fillStyle = x.createPattern(p, 'repeat'); x.fillRect(0, 0, 1200, 1600); } draw(x, fg); return c; };
    return { map: tex(mk('#12053a', '#f4efff', [1, .16, [19, 5, 62]])), metal: tex(mk('#000', '#fff'), false), rough: tex(mk('#e6e6e6', '#3c3c3c'), false), bump: tex(mk('#aaa', '#555', [1, .12, [170, 170, 170]]), false) };
  }
  function star(x, X, Y, r) { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, q = i % 2 ? r * .26 : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); x.fill(); }

  /* ---------- Binding the book ---------- */
  const book = new T.Group(); scene.add(book);
  const PAPER = []; // every white page shares one dimmer, so they can wake with the light
  const sheetMat = (map, flip) => { const m = new T.MeshStandardMaterial({ map, roughness: .86, envMapIntensity: .25, emissive: '#fff', emissiveMap: map, emissiveIntensity: .1, side: flip ? T.BackSide : T.FrontSide }); PAPER.push(m); return m; };
  const mirror = (t) => { t.wrapS = T.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; return t; };
  const add = (geo, mat, parent = book) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const edge = (() => { const [c, x] = sheet(64, 256); for (let i = 0; i < 256; i++) { const v = 238 - (i % 3 ? 0 : 34) - Math.random() * 12; x.fillStyle = `rgb(${v},${v - 4},${v + 4})`; x.fillRect(0, i, 64, 1); } return tex(c); })();
  const edgeTurned = edge.clone(); edgeTurned.rotation = PI / 2; edgeTurned.needsUpdate = true;
  let pages = [], leaves = [], front, spine, blockR, blockL, topR, topL, shadow, glyphs;
  const SEG = 36, ROWS = 8;
  function leafGeo() { const g = new T.PlaneGeometry(W, H, SEG, ROWS); g.translate(W / 2, 0, 0); return g; }
  /* A sheet of paper being turned: each strip leans a little later than the one outside it, so the page peels, arcs over and settles. */
  function bend(g, t, lift) {
    const p = g.attributes.position, ds = W / SEG;
    for (let r = 0; r <= ROWS; r++) {
      const y = H / 2 - r * H / ROWS; let x = 0, z = lift; const tt = clamp(t * 1.07 - .07 * (r / ROWS) * (1 - t));
      for (let i = 0; i <= SEG; i++) {
        p.setXYZ(r * (SEG + 1) + i, x, y, z); const s = (i + .5) / SEG, a = PI * ease(clamp(tt * 1.55 - .55 * (1 - Math.pow(s, .7)))), rest = .34 * Math.exp(-s * 9) - .035 * s;
        const A = a < PI / 2 ? a + rest * (1 - a / (PI / 2)) : a - rest * (a / (PI / 2) - 1); x += Math.cos(A) * ds; z += Math.sin(A) * ds;
      }
    }
    p.needsUpdate = true; g.computeVertexNormals();
  }
  function bind(imgs) {
    const b = binding(), cloth = new T.MeshStandardMaterial({ map: b.map, metalnessMap: b.metal, metalness: 1, roughnessMap: b.rough, roughness: 1, bumpMap: b.bump, bumpScale: 1.1, envMapIntensity: 1.15 });
    const plain = new T.MeshStandardMaterial({ color: '#12053a', roughness: .85, envMapIntensity: .6 }), inside = new T.MeshStandardMaterial({ map: endpaper(), roughness: .7, envMapIntensity: .4 });
    const o = .035, board = new T.BoxGeometry(W + o, H + o * 2, .03); board.translate((W + o) / 2, 0, 0);
    const back = add(board, plain); back.position.z = -THICK - .016;
    front = new T.Group(); book.add(front); add(board, [plain, plain, plain, plain, cloth, inside], front).position.z = .016;
    spine = add(new T.BoxGeometry(.03, H + o * 2, 1), plain);
    const mats = [new T.MeshStandardMaterial({ map: edgeTurned, roughness: .95 }), new T.MeshStandardMaterial({ map: edge, roughness: .95 })], blk = new T.BoxGeometry(W - .012, H - .01, 1); blk.translate((W - .012) / 2, 0, -.5);
    const face = new T.MeshStandardMaterial({ color: '#fff', roughness: .9, envMapIntensity: .25, emissive: '#fff', emissiveIntensity: .1 }); PAPER.push(face); blockR = add(blk, [mats[0], mats[0], mats[1], mats[1], face, face]); blockL = add(blk, blockR.material); blockL.rotation.z = PI;
    const fronts = [titlePage(), ...books.map(textPage)], backs = [...imgs.map(plate), blank('r')];
    fronts.forEach((f, i) => { const g = leafGeo(), m = new T.Group(); add(g, sheetMat(f), m); add(g, sheetMat(mirror(backs[i]), true), m).castShadow = false; book.add(m); leaves.push({ g, m, t: -1 }); });
    const last = leafGeo(); bend(last, 0, 0); topR = add(last, sheetMat(blank('l'))); topR.position.z = .0005;
    const [sc, sx] = sheet(512, 512); sx.filter = 'blur(34px)'; sx.fillStyle = '#1a0648'; sx.fillRect(96, 96, 320, 320);
    shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex(sc), transparent: true, opacity: .5, depthWrite: false })); shadow.renderOrder = -1; book.add(shadow);
  }

  /* ---------- Words lift off the page ---------- */
  function letters() {
    const set = 'AIRSELMabcdefghilmnorstuwy&?!,;“”¶fgkz', [c, x] = sheet(512, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 36; i++) { x.font = `${i % 3 ? 'italic ' : ''}400 62px ${SERIF}`; x.fillText(set[i], (i % 6 + .5) * 85.33, ((i / 6 | 0) + .5) * 85.33); }
    const n = phone ? 110 : 220, g = new T.BufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    g.setAttribute('position', new T.BufferAttribute(b, 3)); g.setAttribute('s', new T.BufferAttribute(a, 4));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: tex(c) }, t: { value: 0 }, open: { value: 0 }, lit: { value: 0 }, px: { value: 1 }, asp: { value: 1 } },
      vertexShader: `attribute vec4 s;uniform float t,open,px,asp;varying vec2 c;varying float a,r;
      void main(){float life=fract(s.x+t*(.018+.02*s.y)),ang=s.z*6.283+t*.15+life*2.2;
        vec3 idle=vec3((s.y-.5)*5.6*max(asp,.6),(life-.5)*3.6,(s.z-.5)*3.);
        float b=fract(s.x+open*.9);vec3 burst=vec3(cos(ang)*(.15+b*2.3)*(.5+s.y),(b-.3)*2.2*(.4+s.w)+sin(ang)*.3,.1+b*3.4*(.3+s.w));
        float k=smoothstep(.05,.45,open);vec4 p=modelViewMatrix*vec4(mix(idle,burst,k),1.);gl_Position=projectionMatrix*p;
        float i=floor(s.w*36.);c=vec2(mod(i,6.),5.-floor(i/6.));r=(s.z-.5)*1.4+t*.1*(s.y-.5);
        a=mix(sin(life*3.1416)*.5,sin(b*3.1416),k);gl_PointSize=px*(.03+.06*s.y*s.y)*(1.+k*.6)/-p.z;}`,
      fragmentShader: `uniform sampler2D map;uniform float lit,open;varying vec2 c;varying float a,r;void main(){vec2 q=gl_PointCoord-.5;q=mat2(cos(r),-sin(r),sin(r),cos(r))*q;if(max(abs(q.x),abs(q.y))>.49)discard;q=vec2(q.x,-q.y)+.5;float v=texture2D(map,(c+q)/6.).a*a*(1.-smoothstep(.55,.95,open));if(v<.01)discard;gl_FragColor=vec4(mix(vec3(.86,.8,1.),vec3(.2,.05,.6),lit),v);}` });
    glyphs = new T.Points(g, m); glyphs.frustumCulled = false; glyphs.renderOrder = 5; scene.add(glyphs);
  }

  /* ---------- Framing ---------- */
  let vw = 0, vh = 0, tall = false, dist = {};
  function layout() {
    vw = pin.clientWidth; vh = pin.clientHeight; if (!vw) return; const asp = vw / vh; tall = asp < 1;
    gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); cam.aspect = asp; cam.updateProjectionMatrix();
    const fit = (w, h, fw, fh) => Math.max(h / (fh * 2 * TAN), w / (fw * 2 * TAN * asp));
    dist.shut = tall ? fit(W, H, .68, .5) : fit(W, H, .5, .74); dist.open = tall ? fit(W, H, .84, .62) : fit(W * 2 + .1, H, .8, .78); last = 0; measure(); wake();
  }
  let want = 0, beat = 0, top = 0, span = 1;
  const measure = () => { const r = root.getBoundingClientRect(); top = r.top + scrollY; span = Math.max(1, root.offsetHeight - vh); read(); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const read = () => { want = clamp((scrollY - top) / span) * TOTAL; if (calm) want = Math.round(want); wake(); };
  on(window, 'scroll', read, { passive: true }); on(window, 'resize', () => layout());
  let mx = 0, my = 0, tx = 0, ty = 0; on(window, 'pointermove', (e) => { if (e.pointerType !== 'mouse') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; wake(); });

  /* ---------- One frame ---------- */
  let last = 0, clock = 0, born = 0, ready = false, seen = true, shown = -2, room = '', slow = 0, frames = 0;
  const v = new T.Vector3();
  function pose() {
    const open = clamp(beat), oe = ease(open), dive = clamp(beat - END), de = ease(dive), rise = calm ? 1 : 1 - Math.pow(1 - clamp(born / 2.4), 4);
    const turned = leaves.map((_, i) => clamp((beat - 1 - i - .14) / .72)), done = turned.reduce((a, b) => a + b, 0), lit = ease(clamp((beat - .22) / .62));
    /* cover and spine */
    const ang = ease(clamp(beat * 1.08)) * PI; front.rotation.y = -ang; const k = (1 - Math.cos(ang)) / 2; front.position.set(-.03 * k, 0, mix(0, -THICK - .016, k));
    const sz = front.position.z + THICK; spine.scale.z = Math.max(.001, sz + .03); spine.position.set(-.012, 0, -THICK + sz / 2); spine.visible = sz > .01;
    /* the two stacks of pages */
    const moved = clamp(done / LEAVES) * .5 + .0001, zr = -THICK * moved * .55, zl = -THICK * (1 - moved * .55); blockR.scale.z = THICK + zr; blockR.position.z = zr - .003; blockL.scale.z = THICK * moved * .45; blockL.position.z = zl; blockL.visible = done > .02; topR.position.z = zr;
    const press = mix(.03, 1, ease(clamp(beat * 1.6))); topR.scale.z = press;
    leaves.forEach((l, i) => { const t = turned[i]; l.m.scale.z = press; l.m.position.z = mix(zr + (LEAVES - i) * .0022, zl + (i + 1) * .0022, t); if (l.t !== t) { bend(l.g, t, 0); l.t = t; } l.m.visible = (t < 1 || turned[i + 1] !== 1) && (t > 0 || i === 0 || turned[i - 1] > 0 || i === LEAVES); });
    /* lights */
    for (const m of PAPER) { m.emissiveIntensity = mix(.02, .3, lit); } key.intensity = mix(2.3, 2.0, lit); fill.intensity = mix(.16, .72, lit); scene.environmentIntensity = mix(1, .5, lit); shadow.material.opacity = mix(0, .5, lit) * (1 - de);
    /* camera and the way the book is held */
    const flat = ease(clamp(beat - .55)), gx = tall ? mix(mix(-W / 2, -W / 2, oe), W / 2, ease(clamp((beat - 1.05) / .8))) : mix(-W / 2, 0, oe), exit = tall ? mix(gx, -W / 2, ease(clamp(beat - END + .75))) : mix(gx, -W / 2, de);
    const float = calm ? 0 : Math.sin(clock * .8) * (1 - lit);
    book.rotation.set(mix(mix(-.1, -.3, flat), 0, de) + my * .05 * (1 - de) + float * .012, mix(mix(.52, .0, oe), 0, de) + (1 - rise) * -2.6 + mx * mix(.16, .05, lit) * (1 - de), mix(mix(-.045, 0, oe), 0, de));
    const c = Math.cos(book.rotation.y), s = Math.sin(book.rotation.y); book.position.set(exit * c, (tall ? mix(-.16, .14, oe) : mix(.02, .06, oe)) * (1 - de) + float * .02 - (1 - rise) * 1.2, -exit * s * .999);
    cam.position.set(0, 0, mix(mix(dist.shut, dist.open, oe), .3, Math.pow(de, .85)));
    const wd = mix(W, W * 2, oe) * 1.5; shadow.scale.set(wd * 1.06, H * 1.62, 1); shadow.position.set(mix(W / 2, 0, oe), -.1, -THICK - .05);
    /* letters */
    const g = glyphs.material.uniforms; g.t.value = clock; g.open.value = clamp(beat / 1.08); g.lit.value = lit; g.px.value = vh * dpr / TAN / 2 * 2; g.asp.value = vw / vh; glyphs.visible = beat < 1.1; glyphs.position.y = 0;
    /* what the page itself has to know */
    root.style.setProperty('--lit', lit.toFixed(3)); root.style.setProperty('--shut', clamp(1 - beat * 3.2).toFixed(3)); root.style.setProperty('--gone', clamp((dive - .5) / .32).toFixed(3));
    const r = scrollY > top + span + vh * .5 ? 'page' : lit > .55 ? 'light' : 'dark'; if (r !== room) document.body.dataset.room = room = r;
    const i = beat > 1.72 && beat < END - .2 ? Math.floor(beat - 1.72) : -1, ok = i >= 0 && i < N;
    if ((ok ? i : -1) !== shown) { shown = ok ? i : -1; root.classList.toggle('on', ok); if (ok) { const b = books[i]; btn.href = '/books/' + b.slug; btn.textContent = b.cta; cap.querySelector('b').textContent = b.name; cap.querySelector('i').textContent = b.kind; } }
    if (!tall && ok) { book.updateMatrixWorld(); v.set(W * .53, -H * .345, .05).applyMatrix4(book.matrixWorld).project(cam); btn.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2 * vw).toFixed(1)}px,${((1 - v.y) / 2 * vh).toFixed(1)}px)`; } else btn.style.transform = '';
  }
  function frame(now) {
    raf = 0; if (dead || !ready) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt; born += dt;
    beat = calm ? want : Math.abs(want - beat) < .0004 ? want : mix(beat, want, 1 - Math.exp(-dt * 7)); mx = mix(mx, tx, 1 - Math.exp(-dt * 4)); my = mix(my, ty, 1 - Math.exp(-dt * 4));
    pose(); gl.render(scene, cam); if (born > .1 && !root.classList.contains('up')) root.classList.add('up');
    if (born > 3 && ++frames > 20) { slow = mix(slow || .016, dt, .05); if (slow > .025 && dpr > 1.25) { dpr = Math.max(1.25, dpr - .35); slow = 0; frames = -30; layout(); } }
    if (!calm && (beat < 1.5 || beat !== want || Math.abs(mx - tx) + Math.abs(my - ty) > .002)) wake();
  }
  function wake() { if (!raf && !dead && ready && seen && !document.hidden && vw) { raf = requestAnimationFrame(frame); } }
  on(document, 'visibilitychange', () => { last = 0; wake(); });
  const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; last = 0; if (!seen && ready) { room = 'page'; document.body.dataset.room = 'page'; } wake(); }); io.observe(root);
  document.body.dataset.room = 'dark';

  /* ---------- Load ---------- */
  const spare = (b) => { const [c, x] = sheet(600, 800), g = x.createLinearGradient(0, 0, 400, 800); g.addColorStop(0, '#12052e'); g.addColorStop(1, '#4a1bd0'); x.fillStyle = g; x.fillRect(0, 0, 600, 800); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `400 64px ${SERIF}`; lines(x, b.name, 480).forEach((l, k) => x.fillText(l, 300, 330 + k * 74)); return c; };
  const load = (b) => new Promise((ok) => { const i = new Image(); try { if (new URL(b.cover, location.href).origin !== location.origin) i.crossOrigin = 'anonymous'; } catch { /* keep going */ } i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => ok(spare(b)); i.src = b.cover; });
  const fonts = Promise.race([Promise.all([`400 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `400 40px ${TEXT}`, `italic 400 40px ${TEXT}`].map((f) => document.fonts.load(f, 'Aa'))), new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
  Promise.all([fonts, ...books.map(load)]).then(async ([, ...imgs]) => {
    if (dead) return; bind(imgs); letters(); layout(); beat = want; pose();
    scene.traverse((o) => [].concat(o.material || []).forEach((m) => { for (const k of ['map', 'metalnessMap', 'roughnessMap', 'bumpMap']) if (m[k]) gl.initTexture(m[k]); }));
    await gl.compileAsync(scene, cam).catch(() => {}); if (dead) return; ready = true; last = performance.now(); root.dataset.ready = '1'; wake();
  }).catch((e) => { console.error(e); root.classList.add('flat', 'up'); });
  const ro = new ResizeObserver(() => ready && layout()); ro.observe(root);
  on(stage, 'webglcontextlost', (e) => { e.preventDefault(); seen = false; }); on(stage, 'webglcontextrestored', () => { seen = true; wake(); });
  return () => { dead = true; cancelAnimationFrame(raf); offs.forEach((f) => f()); io.disconnect(); ro.disconnect(); delete document.body.dataset.room; scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }); }); env.dispose(); gl.dispose(); gl.forceContextLoss?.(); };
}
