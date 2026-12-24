// =====================================================
//  رسالة إلى بطل — جدار شكر ثلاثي الأبعاد | حملة يامال العز
// =====================================================
import * as THREE from 'three';
import { firebaseConfig, SCHOOL, GRADES, EXTRA_BLOCKED_WORDS } from './config.js?v=3';

const gsap = window.gsap;
const $ = (s) => document.querySelector(s);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
let quality = MOBILE ? 1.5 : 2;   // أقصى كثافة بكسل

// ---------- إعدادات الجدار ----------
const R = 10;                // نصف قطر الجدار
const ROWS = 4;
const CW = 1.75, CH = 2.19;  // مقاس البطاقة
const ROW_Y = [3.75, 1.25, -1.25, -3.75];
const STEP = (CW + 0.32) / R;
const MAXCOL = 30;
const MAX_MSGS = 100;         // أحدث 60 رسالة تظهر على الجدار
const TEX_W = 360, TEX_H = 450;

// ---------- النصوص الثابتة ----------
$('#tagline').textContent = SCHOOL.tagline;
$('#schoolName').textContent = SCHOOL.name;
if ($('#ldName')) $('#ldName').textContent = SCHOOL.name;
$('#credits').innerHTML =
  `<span>${SCHOOL.name}</span><span class="dot"></span>` +
  `<span>${SCHOOL.creditLabel || 'إعداد'}: <b>${SCHOOL.designer}</b></span><span class="dot"></span>` +
  `<span>مديرة المدرسة: <b>${SCHOOL.principal}</b></span>`;
$('#fGrade').innerHTML = GRADES.map((g) => `<option>${g}</option>`).join('');

// =====================================================
//  فلتر المحتوى
// =====================================================
const norm = (s) => s.normalize('NFKC')
  .replace(/[ً-ٰٟـ]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/(.)\1{2,}/g, '$1').toLowerCase();

const BLOCKED = new Set([
  'كلب', 'كلبه', 'كلاب', 'حمار', 'حماره', 'حيوان', 'حيوانه', 'غبي', 'غبيه', 'اغبيا', 'تافه', 'تافهه',
  'حقير', 'حقيره', 'زق', 'خرا', 'خرى', 'وسخ', 'وسخه', 'لعن', 'يلعن', 'لعنه', 'ملعون', 'قذر', 'قذره',
  'منيوك', 'شرموط', 'شرموطه', 'عاهر', 'عاهره', 'زب', 'كس', 'طيز', 'نيك', 'سكس', 'خول', 'تفو',
  'fuck', 'shit', 'bitch', 'sex', 'porn', 'damn', 'ass',
  ...EXTRA_BLOCKED_WORDS.map(norm)
]);
// نزيل فقط «ال» و«يا» وما شابهها؛ إزالة حرف واحد (ف/و/ب/ل) كانت تحوّل كلمات سليمة مثل «فخرًا» إلى كلمات ممنوعة
const PREFIX = /^(وال|بال|فال|كال|لل|ال|يا)/;

function badWords(text) {
  const words = norm(text).split(/[^\p{L}]+/u).filter(Boolean);
  return words.some((w) => BLOCKED.has(w) || BLOCKED.has(w.replace(PREFIX, '')));
}
function hasLinkOrPhone(text) {
  const t = text.toLowerCase();
  return /(https?:|www\.|\.com|\.net|\.org|\.sa\b|t\.me|wa\.me|snapchat|instagram|tiktok|@[a-z0-9_])/i.test(t)
    || /\d{7,}/.test(t.replace(/[\s\-+()]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

// =====================================================
//  طبقة البيانات (Firebase أو وضع التجربة)
// =====================================================
const hasConfig = !!(firebaseConfig.apiKey && firebaseConfig.projectId);
const myIds = new Set();
let isAdmin = false;
const store = {};

const DEMO = [
  ['نورة', 'طالبة', 'ثاني ثانوي', 'إلى بطل الوطن..\nشكرًا لأنك تسهر لننام بأمان، دعواتنا لك في كل صلاة أن يحفظك الله ويردك لأهلك سالمًا.'],
  ['ريم', 'طالبة', 'أول ثانوي', 'يا من تقف على الحدود، أنت فخرنا وعزنا. يامال العز.'],
  ['هند', 'معلمة', '', 'إلى أسرة البطل..\nصبركم جزء من حماية الوطن، فشكرًا لكم من القلب.'],
  ['لمى', 'طالبة', 'ثالث ثانوي', 'نحن في فصولنا آمنات لأنكم هناك. شكرًا يا أبطال.'],
  ['منيرة', 'إدارية', '', 'كل حرف تتعلمه بناتنا اليوم هو ثمرة أمان صنعتموه. حفظكم الله.'],
  ['سارة', 'طالبة', 'ثاني ثانوي', 'أنتم السور الذي نستند إليه، والدعاء لكم لا ينقطع.'],
  ['جود', 'طالبة', 'أول ثانوي', 'شكرًا لكل جندي ترك بيته ليحمي بيوتنا.'],
  ['أمل', 'معلمة', '', 'رفع الله قدركم ورزقكم الثبات، ونحن نعلّم بناتنا أن يفخرن بكم.'],
  ['غلا', 'طالبة', 'ثالث ثانوي', 'إلى بطل الوطن..\nطالبات المدرسة يذكرنك بالخير دائمًا. يامال العز.']
].map(([name, role, grade, text], i) => ({ id: 'd' + i, name, role, grade, text, t: Date.now() - i * 6e5 }));

async function initStore(h) {
  if (!hasConfig) {
    $('#demo').hidden = false;
    let list = [...DEMO];
    store.add = async (m) => { const id = 'l' + Date.now(); myIds.add(id); const msg = { ...m, id, t: Date.now() }; list.unshift(msg); h.added(msg, true); h.count(list.length); };
    store.remove = async (id) => { list = list.filter((m) => m.id !== id); h.removed(id); h.count(list.length); };
    store.all = async () => list;
    store.login = async () => { setAdmin(true); };
    store.logout = async () => { setAdmin(false); };
    h.initial(list.slice(0, MAX_MSGS)); h.count(list.length + 1);
    h.pinned([{ id: 'p0', name: 'أ. أمل الشايع', role: 'مديرة المدرسة', grade: '', pinned: true, t: Date.now(), text: 'إلى أبطالنا المرابطين..\nباسم منسوبات وطالبات المدرسة نرفع لكم أسمى عبارات الشكر والعرفان، فأنتم الدرع الحصين، ودعواتنا لكم لا تنقطع.' }]);
    return;
  }
  const V = '10.14.1', base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js'), import(base + 'firebase-auth.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const db = fs.getFirestore(app);
  const auth = au.getAuth(app);
  const col = fs.collection(db, 'messages');
  const toMsg = (d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, name: x.name, role: x.role, grade: x.grade || '', text: x.text, t: x.createdAt?.toMillis?.() || Date.now(), pinned: x.pinned === true, label: x.label || '' }; };

  let first = true, countTimer;
  const refreshCount = () => { clearTimeout(countTimer); countTimer = setTimeout(async () => {
    try { const s = await fs.getCountFromServer(col); h.count(s.data().count); } catch (e) { console.warn(e); }
  }, 800); };

  fs.onSnapshot(fs.query(col, fs.orderBy('createdAt', 'desc'), fs.limit(MAX_MSGS)), (snap) => {
    if (first) { first = false; h.initial(snap.docs.map(toMsg)); refreshCount(); return; }
    snap.docChanges().forEach((c) => {
      if (c.type === 'added') h.added(toMsg(c.doc), myIds.has(c.doc.id));
      if (c.type === 'removed') h.removed(c.doc.id);
    });
    refreshCount();
  }, (e) => { console.error(e); h.initial([]); });

  // الرسائل المثبتة (يضاف لها الحقل pinned = true من لوحة Firebase)
  fs.onSnapshot(fs.query(col, fs.where('pinned', '==', true)), (snap) => h.pinned(snap.docs.map(toMsg)), (e) => console.warn(e));

  store.add = async (m) => {
    const ref = fs.doc(col); myIds.add(ref.id);
    await fs.setDoc(ref, { name: m.name, role: m.role, grade: m.grade, text: m.text, createdAt: fs.serverTimestamp() });
  };
  store.remove = (id) => fs.deleteDoc(fs.doc(db, 'messages', id));
  store.all = async () => (await fs.getDocs(fs.query(col, fs.orderBy('createdAt', 'desc'), fs.limit(2000)))).docs.map(toMsg);
  store.login = (e, p) => au.signInWithEmailAndPassword(auth, e, p);
  store.logout = () => au.signOut(auth);
  au.onAuthStateChanged(auth, (u) => setAdmin(!!u));
}

// =====================================================
//  رسم البطاقات (Canvas → Texture)
// =====================================================
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
let LOGO_Y, LOGO_E, LOGO_S;
const PEN = new Path2D('M13 21h8 M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z');

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrap(ctx, text, maxW) {
  const out = [];
  text.split('\n').forEach((para) => {
    const words = para.split(/\s+/).filter(Boolean); let line = '';
    words.forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
    out.push(line);
  });
  return out.filter((l, i, a) => !(l === '' && (i === 0 || i === a.length - 1)));
}
const sigOf = (m) => `${m.name} — ${m.role === 'طالبة' ? (m.grade || 'طالبة') : m.role}`;

function makeTex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MOBILE ? 1 : 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// لون التوهج حسب الفئة
const GLOW = { 'طالبة': '#FF7EB6', 'معلمة': '#F5A04F', 'إدارية': '#F5A04F', 'مديرة المدرسة': '#F5A04F', 'ولي أمر': '#4FC3F7' };
const PAD = 30;   // مساحة التوهج حول البطاقة داخل الصورة
function drawCard(m) {
  const pin = !!m.pinned, k = pin ? 1.4 : 1;
  const c = document.createElement('canvas'); c.width = (TEX_W + PAD * 2) * k; c.height = (TEX_H + PAD * 2) * k;
  const x = c.getContext('2d'); x.direction = 'rtl'; x.scale(k, k);
  const W = TEX_W, H = TEX_H;
  const glow = GLOW[m.role] || (pin ? '#F5A04F' : '#FF7EB6');
  x.save(); x.shadowColor = glow; x.shadowBlur = 26; x.fillStyle = glow;
  roundRect(x, PAD, PAD, W, H, 16); x.fill(); x.fill(); x.restore();
  x.translate(PAD, PAD);
  roundRect(x, 0, 0, W, H, 16); x.save(); x.clip();
  x.fillStyle = '#fbf9f1'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#14504a'; x.fillRect(0, 0, W, 12);
  x.fillStyle = pin ? '#E9954D' : '#1fa65a'; x.fillRect(0, 12, W, 4);
  if (LOGO_E) x.drawImage(LOGO_E, W - 22 - 66, 28, 66, 66 * LOGO_E.height / LOGO_E.width);
  if (LOGO_Y) x.drawImage(LOGO_Y, 22, 32, 80, 80 * LOGO_Y.height / LOGO_Y.width);
  x.textAlign = 'center'; x.fillStyle = '#14504a'; x.font = pin ? '800 22px Tajawal' : '800 25px Tajawal';
  x.fillText(pin ? (m.label || 'رسالة مديرة المدرسة') : 'رسالة إلى بطل', W / 2, 88);
  x.fillStyle = pin ? '#E9954D' : '#1fa65a'; x.fillRect(W / 2 - 20, 98, 40, 3);

  // النص بخط الرقعة مع سطور الورقة
  const top = 116, bottom = H - 78, maxW = W - 44;
  let size = 24, lh, lines;
  for (; size >= 15; size -= 1.5) {
    x.font = `400 ${size}px "Aref Ruqaa"`; lh = size * 1.6; lines = wrap(x, m.text, maxW);
    if (lines.length * lh <= bottom - top) break;
  }
  const maxLines = Math.floor((bottom - top) / lh);
  if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += '…'; }
  x.strokeStyle = '#e1e8e1'; x.lineWidth = 1.2;
  for (let y = top + lh; y <= bottom + 1; y += lh) { x.beginPath(); x.moveTo(18, y); x.lineTo(W - 18, y); x.stroke(); }
  x.fillStyle = '#173f47'; x.textAlign = 'right';
  lines.forEach((l, i) => x.fillText(l, W - 22, top + lh * (i + 1) - lh * 0.28));

  x.font = '400 17px "Aref Ruqaa"'; x.fillStyle = '#1d6a61';
  x.fillText(sigOf(m), W - 22, H - 50);
  x.fillStyle = '#eef2ee'; x.fillRect(0, H - 34, W, 34);
  x.font = '800 14px Tajawal'; x.fillStyle = '#1fa65a'; x.fillText('#يامال_العز', W - 16, H - 12);
  const sh = 20, sw = LOGO_S ? sh * LOGO_S.width / LOGO_S.height : 0; const ex = LOGO_S ? 12 + sw + 6 : 16; if (LOGO_S) x.drawImage(LOGO_S, 12, H - 27, sw, sh);
  x.textAlign = 'left'; x.font = '700 12.5px Tajawal'; x.fillStyle = '#16207F'; x.fillText(SCHOOL.name, ex, H - 12);
  x.fillStyle = '#7A9EBC'; x.fillRect(0, H - 34, 4, 34);
  x.restore();
  if (pin) { roundRect(x, 1.5, 1.5, W - 3, H - 3, 15); x.lineWidth = 3; x.strokeStyle = '#E9954D'; x.stroke(); }
  return makeTex(c);
}

function drawGhost() {
  const c = document.createElement('canvas'); c.width = TEX_W; c.height = TEX_H;
  const x = c.getContext('2d'); x.direction = 'rtl';
  roundRect(x, 4, 4, TEX_W - 8, TEX_H - 8, 16);
  x.fillStyle = 'rgba(255,255,255,0.045)'; x.fill();
  x.setLineDash([12, 10]); x.lineWidth = 3; x.strokeStyle = 'rgba(233,221,200,0.45)'; x.stroke(); x.setLineDash([]);
  x.save(); x.translate(TEX_W / 2 - 30, TEX_H / 2 - 92); x.scale(2.5, 2.5);
  x.strokeStyle = 'rgba(39,192,106,0.9)'; x.lineWidth = 1.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(PEN); x.restore();
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = '800 28px Tajawal';
  x.fillText('مكان رسالتك', TEX_W / 2, TEX_H / 2 + 22);
  x.fillStyle = 'rgba(255,255,255,0.5)'; x.font = '500 19px Tajawal';
  x.fillText('المسي هنا لتكتبي', TEX_W / 2, TEX_H / 2 + 58);
  return makeTex(c);
}

function drawShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return makeTex(c);
}

function drawGlow() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, 'rgba(233,149,77,0.55)'); g.addColorStop(0.5, 'rgba(233,149,77,0.18)'); g.addColorStop(1, 'rgba(233,149,77,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return makeTex(c);
}
let glowMat;

function drawBand() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 96;
  const x = c.getContext('2d'); x.direction = 'rtl';
  const items = ['يامال العز', 'رسالة إلى بطل', '#يامال_العز', SCHOOL.name];
  x.font = '800 44px Tajawal'; x.textBaseline = 'middle'; x.textAlign = 'center';
  const seg = 2048 / items.length;
  items.forEach((t, i) => {
    const cx = 2048 - seg * (i + 0.5);
    x.fillStyle = i === 2 ? '#27c06a' : (i === 3 ? '#C9DBF0' : 'rgba(255,255,255,0.9)');
    x.fillText(t, cx, 50);
    // شيفرون فاصل
    const sx = 2048 - seg * (i + 1); x.fillStyle = '#1fa65a';
    x.beginPath(); x.moveTo(sx - 8, 48); x.lineTo(sx + 10, 26); x.lineTo(sx + 20, 26); x.lineTo(sx + 2, 48); x.lineTo(sx + 20, 70); x.lineTo(sx + 10, 70); x.closePath(); x.fill();
  });
  const t = makeTex(c); t.wrapS = THREE.RepeatWrapping; return t;
}

function drawFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(512, 512, 30, 512, 512, 512);
  g.addColorStop(0, 'rgba(39,192,106,0.35)'); g.addColorStop(0.55, 'rgba(29,106,97,0.18)'); g.addColorStop(1, 'rgba(11,53,50,0)');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = 'rgba(233,221,200,0.12)';
  [180, 300, 420, 480].forEach((r, i) => { x.lineWidth = i === 3 ? 4 : 1.5; x.beginPath(); x.arc(512, 512, r, 0, Math.PI * 2); x.stroke(); });
  x.fillStyle = 'rgba(39,192,106,0.22)';
  for (let k = 0; k < 24; k++) { x.save(); x.translate(512, 512); x.rotate(k * Math.PI / 12); x.translate(0, -360);
    x.beginPath(); x.moveTo(-14, 0); x.lineTo(0, -16); x.lineTo(8, -16); x.lineTo(-6, 0); x.lineTo(8, 16); x.lineTo(0, 16); x.closePath(); x.fill(); x.restore(); }
  return makeTex(c);
}

// =====================================================
//  المشهد ثلاثي الأبعاد
// =====================================================
const canvas = $('#scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance', stencil: false });
} catch (e) {
  $('#loader .box').innerHTML = '<p style="max-width:280px;text-align:center;line-height:1.7">جهازك لا يدعم العرض ثلاثي الأبعاد، لكن يمكنك كتابة رسالتك من الزر بالأسفل.</p>';
}
const scene = new THREE.Scene();
const BG = new THREE.Color('#0b3532');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 13, 32);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 80);
const camBase = new THREE.Vector3(0, 0.35, 3.6);
const lookAt = new THREE.Vector3(0, -0.55, -R);

scene.add(new THREE.HemisphereLight(0xffffff, 0x0b3532, 1.4));
const dir = new THREE.DirectionalLight(0xffffff, 1.6); dir.position.set(3, 6, 5); scene.add(dir);

const wall = new THREE.Group(); scene.add(wall);
const cardGeo = new THREE.PlaneGeometry(CW, CH);
const cardGeoGlow = new THREE.PlaneGeometry(CW * (TEX_W + 60) / TEX_W, CH * (TEX_H + 60) / TEX_H);
let ghostMat;

// الشريط العلوي والسفلي
let bandTop, bandBottom;
function buildDecor() {
  const bt = drawBand();
  const mk = (y, h, rep, op) => {
    const tex = bt.clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(-rep, 1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R + 0.2, h, 96, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, opacity: op, depthWrite: false, fog: true }));
    m.position.y = y; wall.add(m); return m;
  };
  bandTop = mk(5.5, 0.62, 6, 1);
  bandBottom = mk(-5.3, 0.42, 8, 0.55);

  // خطوط ضوئية رفيعة
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x1fa65a, transparent: true, opacity: 0.75 });
  [5.13, 5.87].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(R + 0.2, 0.012, 6, 160), ringMat); r.rotation.x = Math.PI / 2; r.position.y = y; wall.add(r); });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1.5, 96),
    new THREE.MeshBasicMaterial({ map: drawFloor(), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5.8; wall.add(floor);
}

// الشيفرونات العائمة (من هوية الحملة)
const chevrons = [];
const chevGroup = new THREE.Group(); scene.add(chevGroup);
function buildChevrons() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(1, 1); s.lineTo(1.6, 1); s.lineTo(0.6, 0); s.lineTo(1.6, -1); s.lineTo(1, -1); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  geo.center();
  const defs = [
    // [x, y, z, scale, color, opacity]
    [-4.6, 3.4, -3.5, 0.9, 0x1fa65a, 0.45], [4.6, -2.8, -3, 1.9, 0xffffff, 0.06], [-3.6, -3.6, -1.5, 0.7, 0x1fa65a, 0.3],
    [3.6, 3.6, -2, 0.6, 0xe9dcc8, 0.28], [0.8, 4.3, -5.4, 0.45, 0x1fa65a, 0.45], [-6.2, 0.2, -6.5, 1.1, 0xffffff, 0.05],
    [5.6, 0.8, -5.6, 1.1, 0x1fa65a, 0.22], [1.8, -4, -2.6, 0.5, 0xe9954d, 0.32]
  ];
  (MOBILE ? defs.filter((_, i) => i % 2 === 0) : defs).forEach(([x, y, z, sc, col, op], i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }));
    m.position.set(x, y, z); m.scale.setScalar(sc); m.rotation.y = (x > 0 ? -1 : 1) * 0.4;
    m.userData = { base: m.position.clone(), ph: i * 1.3, sp: 0.3 + (i % 3) * 0.12 };
    chevGroup.add(m); chevrons.push(m);
  });
}

// الجزيئات المضيئة
let dust;
function buildDust() {
  const N = MOBILE ? 140 : 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), speed = new Float32Array(N);
  const cA = new THREE.Color('#ffffff'), cB = new THREE.Color('#27c06a'), cC = new THREE.Color('#E9DDC8');
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 6.2;
    pos.set([Math.sin(a) * r, -5.8 + Math.random() * 12, -Math.cos(a) * r], i * 3);
    const c = [cA, cB, cC][i % 3]; col.set([c.r, c.g, c.b], i * 3); speed[i] = 0.002 + Math.random() * 0.006;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sc = document.createElement('canvas'); sc.width = sc.height = 32; const x = sc.getContext('2d');
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, map: new THREE.CanvasTexture(sc), vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.userData.speed = speed; scene.add(dust);
}

// =====================================================
//  البطاقات على الجدار
// =====================================================
const cards = [];   // رسائل
const ghosts = [];  // أماكن فارغة
const view = { rot: 0 };

const pins = [];                         // الرسائل المثبتة (رسالة المديرة)
const pinIds = new Set();
// المثبتة تأخذ أول الأماكن في الجدار بنفس حجم بقية الرسائل
const regOffset = () => 0;
function baseSlot(j) { const col = Math.floor(j / ROWS); return { a: -col * STEP, y: ROW_Y[j % ROWS], s: 1, r: R }; }
function slotOf(i) { return baseSlot(i + pins.length); }
function pinSlot(k) { return baseSlot(k); }
let T = 0;
function slotsCount() {
  const n = cards.length + pins.length;
  return Math.min(MAXCOL * ROWS, Math.max(ROWS * 7, Math.ceil((n + 1) / ROWS) * ROWS + ROWS));
}
function makeObj(material, isGhost) {
  const obj = new THREE.Group();
  const mesh = new THREE.Mesh(isGhost ? cardGeo : cardGeoGlow, material); obj.add(mesh);
  obj.userData.mesh = mesh; mesh.userData.isGhost = isGhost;
  wall.add(obj); return obj;
}
function place(c) {
  const { a, y, r, s, tilt, hov } = c.st;
  const rr = r - hov * 0.45;
  c.obj.position.set(rr * Math.sin(a), y, -rr * Math.cos(a));
  c.obj.rotation.set(0, -a, tilt * (1 - hov));
  c.obj.scale.setScalar(s * (1 + hov * 0.05));
}
function newCard(m) {
  const mat = new THREE.MeshBasicMaterial({ map: drawCard(m), transparent: true });
  const c = { m, pin: !!m.pinned, obj: makeObj(mat, false), st: { a: 0, y: 0, r: R, s: 1, tilt: m.pinned ? 0 : (Math.random() - 0.5) * 0.06, hov: 0 } };
  c.obj.userData.mesh.userData.card = c; return c;
}
function disposeCard(c) {
  wall.remove(c.obj); gsap.killTweensOf(c.st); const mat = c.obj.userData.mesh.material;
  if (mat !== ghostMat) { mat.map?.dispose(); mat.dispose(); }
}
function syncGhosts(anim) {
  const need = slotsCount() - cards.length - pins.length;
  while (ghosts.length < need) {
    const g = { obj: makeObj(ghostMat, true), st: { a: 0, y: 0, r: R + 6, s: 1, tilt: 0, hov: 0 } };
    g.obj.userData.mesh.userData.card = g; const s = slotOf(cards.length + ghosts.length); g.st.a = s.a; g.st.y = s.y; ghosts.push(g);
  }
  while (ghosts.length > need) { const g = ghosts.pop(); gsap.killTweensOf(g.st); disposeCard(g); }
  ghosts.forEach((g, k) => {
    const s = slotOf(cards.length + k);
    if (anim) gsap.to(g.st, { a: s.a, y: s.y, r: R, duration: 1.1, ease: 'power3.inOut', delay: 0.02 * k, overwrite: 'auto' });
    else Object.assign(g.st, { a: s.a, y: s.y, r: R });
  });
}
function layout(anim = true, skip = null) {
  pins.forEach((c, k) => {
    const s = pinSlot(k);
    if (anim) gsap.to(c.st, { a: s.a, y: s.y, r: s.r, s: s.s, duration: 1.1, ease: 'power3.inOut', overwrite: 'auto' });
    else Object.assign(c.st, { a: s.a, y: s.y, r: s.r, s: s.s });
  });
  cards.forEach((c, i) => {
    if (c === skip) return; const s = slotOf(i);
    if (anim) gsap.to(c.st, { a: s.a, y: s.y, r: R, s: 1, duration: 1.1, ease: 'power3.inOut', delay: Math.min(i, 20) * 0.015, overwrite: 'auto' });
    else Object.assign(c.st, { a: s.a, y: s.y, r: R, s: 1 });
  });
  syncGhosts(anim);
}
const bounds = () => {
  const cols = slotsCount() / ROWS;
  return { min: -(regOffset() + (cols - 1) * STEP), max: 0, full: regOffset() + cols * STEP > Math.PI * 1.9 };
};

// ---------- البيانات → الجدار ----------
let ready = false, queued = [], pendingPins = null;
const handlers = {
  initial(list) {
    list.forEach((m) => cards.push(newCard(m)));
    // افتتاحية: البطاقات تأتي من العمق
    cards.forEach((c, i) => { const s = slotOf(i); Object.assign(c.st, { a: s.a + (Math.random() - 0.5) * 0.6, y: s.y + (Math.random() - 0.5) * 6, r: R + 10 + Math.random() * 6, s: 0.6 }); });
    syncGhosts(false); ghosts.forEach((g) => (g.st.r = R + 8));
    ready = true; intro(); queued.forEach(([m, mine]) => handlers.added(m, mine)); queued = [];
    if (pendingPins) { const p = pendingPins; pendingPins = null; handlers.pinned(p); }
  },
  pinned(list) {
    if (!ready) { pendingPins = list; return; }
    const ids = new Set(list.map((m) => m.id));
    for (let k = pins.length - 1; k >= 0; k--) if (!ids.has(pins[k].m.id)) { const [p] = pins.splice(k, 1); pinIds.delete(p.m.id); gsap.to(p.st, { s: 0, duration: 0.4, onComplete: () => disposeCard(p) }); }
    list.forEach((m) => {
      if (pinIds.has(m.id)) return;
      const i = cards.findIndex((c) => c.m.id === m.id);
      if (i >= 0) { const [old] = cards.splice(i, 1); disposeCard(old); }
      const c = newCard({ ...m, pinned: true }); pinIds.add(m.id);
      Object.assign(c.st, { a: 0, y: 6, r: R + 6, s: 0.5 }); pins.push(c);
    });
    layout(true);
    if (!gsap.isTweening(view) && idle < 4) gsap.to(view, { rot: homeRot(), duration: 1.2, ease: 'power2.inOut' });
  },
  added(m, mine) {
    if (!ready) { queued.push([m, mine]); return; }
    if (pinIds.has(m.id) || m.pinned || cards.some((c) => c.m.id === m.id)) return;
    const c = newCard(m); cards.unshift(c);
    if (cards.length > MAX_MSGS) { const old = cards.pop(); gsap.to(old.st, { s: 0, duration: 0.5, onComplete: () => disposeCard(old) }); }
    if (mine) flyIn(c); else { Object.assign(c.st, { a: 0, y: ROW_Y[0] + 4, r: R + 8, s: 0.5 }); layout(true); }
    idle = 0;
  },
  removed(id) {
    const pi = pins.findIndex((c) => c.m.id === id);
    if (pi >= 0) { const [p] = pins.splice(pi, 1); pinIds.delete(id); disposeCard(p); layout(true); return; }
    const i = cards.findIndex((c) => c.m.id === id); if (i < 0) return;
    const [c] = cards.splice(i, 1);
    gsap.to(c.st, { s: 0, r: R + 2, duration: 0.5, ease: 'back.in(2)', onComplete: () => { disposeCard(c); } });
    layout(true);
  },
  count(n) {
    const el = $('#count'); const o = { v: +el.dataset.v || 0 };
    gsap.to(o, { v: n, duration: 1.2, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('ar-SA'); } });
    el.dataset.v = n;
  }
};

// ---------- الحركات ----------
const homeRot = () => Math.max(bounds().min, camera.aspect < 0.8 ? -STEP * 0.5 : -STEP);
function intro() {
  $('#loader').classList.add('out');
  const d = REDUCED ? 0.01 : 1;
  camera.position.set(0, 3.5, 15);
  gsap.to(camera.position, { x: camBase.x, y: camBase.y, z: camBase.z, duration: 2.4 * d, ease: 'power3.inOut' });
  view.rot = 0.9;
  gsap.to(view, { rot: homeRot(), duration: 2.8 * d, ease: 'power3.inOut' });
  cards.forEach((c, i) => { const s = slotOf(i); gsap.to(c.st, { a: s.a, y: s.y, r: R, s: 1, duration: 1.8 * d, ease: 'expo.out', delay: (0.4 + i * 0.035) * d }); });
  ghosts.forEach((g, k) => gsap.to(g.st, { r: R, duration: 1.4 * d, ease: 'expo.out', delay: (0.9 + k * 0.03) * d }));
  setTimeout(() => { $('#hint').style.opacity = 0; }, 9000);
  setTimeout(() => { Object.assign(fps, { on: true, n: 0, t: 0, low: 0 }); }, 5000);
}

function flyIn(c) {
  vel = 0; idle = 0;
  const d = REDUCED ? 0.01 : 1;
  const s = slotOf(0);
  const tr = homeRot();
  gsap.killTweensOf(view); gsap.to(view, { rot: tr, duration: 0.9 * d, ease: 'power2.inOut' });
  // تبدأ البطاقة قريبة جدًا من العين ثم تطير إلى مكانها
  Object.assign(c.st, { a: tr, y: -0.2, r: -(camera.position.z - 2.4), s: 0.9, tilt: 0.25 });
  layout(true, c);
  gsap.timeline()
    .to(c.st, { r: -(camera.position.z - 2.9), tilt: -0.05, duration: 0.6 * d, ease: 'power2.out' })
    .to(c.st, { a: s.a, r: R, y: s.y, s: 1, tilt: (Math.random() - 0.5) * 0.06, duration: 1.4 * d, ease: 'power3.inOut', onComplete: () => burst(c) });
}

function burst(c) {
  const N = 70, pos = new Float32Array(N * 3), v = [];
  const p = new THREE.Vector3(); c.obj.getWorldPosition(p);
  for (let i = 0; i < N; i++) { pos.set([p.x, p.y, p.z], i * 3); v.push(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.3), (Math.random() - 0.2) + 0.4).multiplyScalar(0.09)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 0.12, map: dust.material.map, color: 0x27c06a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, mat); scene.add(pts);
  const o = { t: 0 };
  gsap.to(o, { t: 1, duration: 1.6, ease: 'power2.out', onUpdate: () => {
    for (let i = 0; i < N; i++) { pos[i * 3] += v[i].x * (1 - o.t); pos[i * 3 + 1] += v[i].y * (1 - o.t); pos[i * 3 + 2] += v[i].z * (1 - o.t); }
    g.attributes.position.needsUpdate = true; mat.opacity = 1 - o.t;
  }, onComplete: () => { scene.remove(pts); g.dispose(); mat.dispose(); } });
}

// =====================================================
//  التفاعل: سحب، لمس، عجلة، لوحة مفاتيح
// =====================================================
let dragging = false, lastX = 0, downX = 0, downY = 0, downT = 0, vel = 0, idle = 0, drift = -1;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), mouse = new THREE.Vector2();
let hovered = null;

function pick(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const meshes = [...pins, ...cards, ...ghosts].map((c) => c.obj.userData.mesh);
  const hit = ray.intersectObjects(meshes, false)[0];
  return hit ? hit.object.userData.card : null;
}
const dragK = () => (camera.fov * Math.PI / 180) * camera.aspect / innerWidth * 1.15;

canvas.addEventListener('pointerdown', (e) => {
  dragging = true; lastX = downX = e.clientX; downY = e.clientY; downT = performance.now(); vel = 0; idle = 0;
  gsap.killTweensOf(view); canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  if (dragging) {
    const dx = e.clientX - lastX; lastX = e.clientX;
    const d = -dx * dragK(); view.rot += d; vel = d; idle = 0;
    if (Math.abs(e.clientX - downX) > 10) $('#hint').style.opacity = 0;
  } else if (e.pointerType === 'mouse') {
    const c = pick(e);
    if (c !== hovered) {
      if (hovered) gsap.to(hovered.st, { hov: 0, duration: 0.35 });
      hovered = c; if (c) gsap.to(c.st, { hov: 1, duration: 0.35, ease: 'power2.out' });
      canvas.style.cursor = c ? 'pointer' : 'grab';
    }
  }
});
const endDrag = (e) => {
  if (!dragging) return; dragging = false;
  const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
  if (moved < 9 && performance.now() - downT < 600) {
    vel = 0; const c = pick(e);
    if (c) {
      gsap.fromTo(c.st, { hov: 0 }, { hov: 1, duration: 0.18, yoyo: true, repeat: 1 });
      if (c.obj.userData.mesh.userData.isGhost) openWrite(); else openRead(c.m);
    }
  }
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.rot += (e.deltaY + e.deltaX) * 0.0016; idle = 0; }, { passive: false });
addEventListener('keydown', (e) => {
  if (document.querySelector('.modal.open')) return;
  if (e.key === 'ArrowLeft') { gsap.to(view, { rot: view.rot - STEP, duration: 0.5 }); idle = 0; }
  if (e.key === 'ArrowRight') { gsap.to(view, { rot: view.rot + STEP, duration: 0.5 }); idle = 0; }
});

// =====================================================
//  الحلقة الرئيسية
// =====================================================
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer?.setPixelRatio(Math.min(devicePixelRatio, quality)); renderer?.setSize(w, h, false);
  camera.aspect = w / h;
  // على الجوال العمودي نبعد الكاميرا ونوسع الزاوية قليلاً
  camera.fov = camera.aspect < 0.8 ? 66 : 55;
  camBase.z = camera.aspect < 0.8 ? 4.4 : 3.6;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  if (document.hidden || !renderer) return;
  if (document.querySelector('.modal.open') && !gsap.isTweening(view)) { clock.getDelta(); return; }   // لا رسم خلف النوافذ
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, f = dt * 60;
  idle += dt;

  if (!dragging) {
    view.rot += vel * f; vel *= Math.pow(0.93, f);
    const b = bounds();
    if (idle > 4 && !REDUCED && !gsap.isTweening(view)) {
      view.rot += drift * 0.0009 * f;
      if (!b.full) { if (view.rot < b.min + 0.05) drift = 1; if (view.rot > b.max - 0.05) drift = -1; }
    }
    if (!b.full) {
      if (view.rot > b.max) { view.rot += (b.max - view.rot) * 0.12 * f; vel *= 0.6; }
      if (view.rot < b.min) { view.rot += (b.min - view.rot) * 0.12 * f; vel *= 0.6; }
    }
  }
  wall.rotation.y = view.rot;

  T = t; pins.forEach(place); cards.forEach(place); ghosts.forEach(place);
  ghostMat.opacity = 0.75 + Math.sin(t * 2) * 0.25;

  chevrons.forEach((m) => {
    const u = m.userData; m.position.y = u.base.y + Math.sin(t * u.sp + u.ph) * 0.25;
    m.rotation.z = Math.sin(t * u.sp * 0.7 + u.ph) * 0.12;
  });
  chevGroup.rotation.y = view.rot * 0.35;   // اختلاف منظر مع دوران الجدار

  const p = dust.geometry.attributes.position, sp = dust.userData.speed;
  for (let i = 0; i < sp.length; i++) { let y = p.getY(i) + sp[i] * f; if (y > 6.2) y = -5.8; p.setY(i, y); }
  p.needsUpdate = true;

  if (!gsap.isTweening(camera.position)) {
    camera.position.x += (camBase.x + mouse.x * 0.5 - camera.position.x) * 0.04;
    camera.position.y += (camBase.y - mouse.y * 0.35 - camera.position.y) * 0.04;
    camera.position.z += (camBase.z - camera.position.z) * 0.05;
  }
  camera.lookAt(lookAt);
  renderer.render(scene, camera);
  // قياس السرعة: إن كان الجهاز بطيئًا نخفض الجودة تلقائيًا
  // قياس مستمر: إن تقطّعت الحركة نخفف تدريجيًا (الجزيئات أولًا ثم الدقة قليلًا)
  if (fps.on) { fps.n++; fps.t += dt;
    if (fps.t > 3) { const avg = fps.n / fps.t; fps.n = 0; fps.t = 0;
      fps.low = avg < 42 ? fps.low + 1 : 0;
      if (fps.low >= 2) { fps.low = 0;
        if (dust.visible) dust.visible = false;
        else if (quality > 1.2) { quality = 1.2; resize(); }
        else if (quality > 1) { quality = 1; resize(); }
        else fps.on = false;
      } } }
}
const fps = { on: false, n: 0, t: 0, low: 0 };

// =====================================================
//  النوافذ
// =====================================================
function openModal(id) {
  const m = $(id); m.classList.add('open');
  gsap.fromTo(m.querySelector('.veil'), { opacity: 0 }, { opacity: 1, duration: 0.3 });
  gsap.fromTo(m.querySelector('.paper'), { y: 60, opacity: 0, rotateX: 12, scale: 0.96 }, { y: 0, opacity: 1, rotateX: 0, scale: 1, duration: 0.55, ease: 'back.out(1.4)' });
}
function closeModal(id) {
  const m = $(id); if (!m.classList.contains('open')) return Promise.resolve();
  return new Promise((res) => {
    gsap.to(m.querySelector('.veil'), { opacity: 0, duration: 0.25 });
    gsap.to(m.querySelector('.paper'), { y: 40, opacity: 0, duration: 0.25, onComplete: () => { m.classList.remove('open'); res(); } });
  });
}
document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal('#' + m.id); }));
addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach((m) => closeModal('#' + m.id)); });

// ---------- الكتابة ----------
const fName = $('#fName'), fText = $('#fText'), fGrade = $('#fGrade'), err = $('#err');
let role = 'طالبة';
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

function setRole(r) {
  role = r; document.querySelectorAll('#roles .chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.role === r));
  $('#gradeWrap').style.display = r === 'طالبة' ? '' : 'none';
}
$('#roles').addEventListener('click', (e) => { const b = e.target.closest('[data-role]'); if (b) setRole(b.dataset.role); });
document.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => {
  const s = b.dataset.start; let v = fText.value.replace(/^(إلى بطل الوطن\.\.|إلى أسرة البطل\.\.)\n?/, '');
  fText.value = (s + v).slice(0, 300); fText.focus(); updCount();
}));
function updCount() { const n = fText.value.length; const c = $('#cnt'); c.textContent = `${n.toLocaleString('ar-SA')} / ٣٠٠`; c.classList.toggle('warn', n > 280); }
fText.addEventListener('input', updCount);

function openWrite() {
  err.textContent = '';
  fName.value = ls.get('ym_name') || ''; setRole(ls.get('ym_role') || 'طالبة');
  const g = ls.get('ym_grade'); if (g) fGrade.value = g;
  updCount(); openModal('#mWrite');
}
$('#btnWrite').addEventListener('click', openWrite);

$('#form').addEventListener('submit', async (e) => {
  e.preventDefault(); err.textContent = '';
  const name = fName.value.trim().replace(/\s+/g, ' ');
  const text = fText.value.trim().replace(/\n{3,}/g, '\n\n').slice(0, 300);
  if (!/^[\p{L}\s]{2,20}$/u.test(name)) return (err.textContent = 'اكتبي اسمك الأول بالحروف فقط.');
  if (text.replace(/\s/g, '').length < 10 || !/[؀-ۿ]/.test(text)) return (err.textContent = 'الرسالة قصيرة.. اكتبي كلمات شكر أكثر لبطلك.');
  if (badWords(name) || badWords(text)) return (err.textContent = 'في الرسالة كلمات غير مناسبة، عدّليها لتليق بأبطال الوطن.');
  if (hasLinkOrPhone(text)) return (err.textContent = 'لا يمكن إضافة روابط أو أرقام هواتف أو حسابات.');
  const last = +ls.get('ym_last') || 0;
  if (Date.now() - last < 45000) return (err.textContent = 'انتظري قليلًا قبل إرسال رسالة أخرى.');

  const btn = $('#btnSend'); btn.disabled = true;
  try {
    ls.set('ym_name', name); ls.set('ym_role', role); ls.set('ym_grade', fGrade.value);
    await closeModal('#mWrite');
    const p = store.add({ name, role, grade: role === 'طالبة' ? fGrade.value : '', text });
    await p; ls.set('ym_last', Date.now()); fText.value = '';
    setTimeout(() => toast('وصلت رسالتك إلى جدار الأبطال.. شكرًا لك'), REDUCED ? 0 : 1900);
  } catch (ex) {
    console.error(ex); openModal('#mWrite');
    err.textContent = 'تعذّر الإرسال. تأكدي من الاتصال بالإنترنت وحاولي مرة أخرى.';
  } finally { btn.disabled = false; }
});

function toast(msg) {
  $('#toastText').textContent = msg; const t = $('#toast');
  gsap.killTweensOf(t);
  gsap.timeline().set(t, { xPercent: -50, yPercent: -220 })
    .to(t, { yPercent: 0, duration: 0.6, ease: 'back.out(1.6)' })
    .to(t, { yPercent: -220, duration: 0.5, ease: 'power2.in', delay: 3.4 });
}

// ---------- القراءة ----------
let reading = null;
// ترتيب القراءة = ترتيب الجدار (المثبتة أولًا ثم الأحدث فالأقدم)
const readList = () => [...pins, ...cards].map((c) => c.m);
function fillRead(m) {
  reading = m;
  $('#mRead h2').textContent = m.pinned ? (m.label || 'رسالة مديرة المدرسة') : 'رسالة إلى بطل';
  $('#rText').textContent = m.text; $('#rSig').textContent = sigOf(m);
  const L = readList(), i = L.findIndex((x) => x.id === m.id);
  $('#rPos').textContent = `${(i + 1).toLocaleString('ar-SA')} / ${L.length.toLocaleString('ar-SA')}`;
  $('#rPrev').disabled = i <= 0; $('#rNext').disabled = i >= L.length - 1;
}
function openRead(m) { fillRead(m); const el = $('#mRead .paper'); el.scrollTop = 0; gsap.set(el, { x: 0, rotation: 0 }); openModal('#mRead'); }
// dir = +1 التالية (الأقدم، تأتي من اليسار) | -1 السابقة
function stepRead(dir) {
  const L = readList(), i = L.findIndex((x) => x.id === reading?.id), n = L[i + dir];
  const el = $('#mRead .paper');
  if (!n) { gsap.fromTo(el, { x: 0 }, { x: dir * 18, duration: .12, yoyo: true, repeat: 1 }); return; }
  gsap.killTweensOf(el);
  gsap.to(el, { x: dir * innerWidth * 0.9, rotation: dir * 4, opacity: 0, duration: .22, ease: 'power2.in', onComplete: () => {
    fillRead(n); el.scrollTop = 0;
    gsap.fromTo(el, { x: -dir * innerWidth * 0.9, rotation: -dir * 4, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: .32, ease: 'power3.out' });
  } });
  $('#rHint').style.display = 'none';
}
$('#rNext').addEventListener('click', () => stepRead(1));
$('#rPrev').addEventListener('click', () => stepRead(-1));
(() => {
  const el = $('#mRead .paper'); let sx = 0, sy = 0, dx = 0, on = false, horiz = null;
  el.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; dx = 0; on = true; horiz = null; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!on) return; const t = e.touches[0]; dx = t.clientX - sx; const dy = t.clientY - sy;
    if (horiz === null && Math.hypot(dx, dy) > 10) horiz = Math.abs(dx) > Math.abs(dy) * 1.2;
    if (horiz) { e.preventDefault(); gsap.set(el, { x: dx * 0.6, rotation: dx * 0.01 }); }
  }, { passive: false });
  el.addEventListener('touchend', () => {
    if (!on) return; on = false;
    if (horiz && Math.abs(dx) > 60) stepRead(dx > 0 ? 1 : -1);   // السحب لليمين = التالية
    else if (horiz) gsap.to(el, { x: 0, rotation: 0, duration: .25, ease: 'power2.out' });
  });
})();
addEventListener('keydown', (e) => {
  if (!$('#mRead').classList.contains('open')) return;
  if (e.key === 'ArrowLeft') stepRead(1); if (e.key === 'ArrowRight') stepRead(-1);
});
$('#btnDel').addEventListener('click', async () => {
  if (!reading || !confirmDel()) return;
  try { await store.remove(reading.id); closeModal('#mRead'); } catch (e) { alert('تعذّر الحذف'); }
});
function confirmDel() { return window.confirm('حذف هذه الرسالة نهائيًا؟'); }

// ---------- المشرفة ----------
function setAdmin(v) {
  isAdmin = v; document.body.classList.toggle('is-admin', v);
  if (v) closeModal('#mLogin');
}
function maybeLogin() { if (location.hash === '#admin' && !isAdmin) { $('#lErr').textContent = ''; openModal('#mLogin'); } }
addEventListener('hashchange', maybeLogin);
$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('#lErr').textContent = '';
  try { await store.login($('#lEmail').value.trim(), $('#lPass').value); }
  catch (ex) { $('#lErr').textContent = 'البريد أو كلمة المرور غير صحيحة.'; }
});
$('#btnOut').addEventListener('click', async () => { await store.logout(); history.replaceState(null, '', location.pathname); });
$('#btnList').addEventListener('click', async () => {
  const list = await store.all(); $('#lc').textContent = list.length.toLocaleString('ar-SA');
  const box = $('#list'); box.innerHTML = '';
  list.forEach((m) => {
    const it = document.createElement('div'); it.className = 'it';
    const p = document.createElement('p'); p.textContent = m.text;
    const sm = document.createElement('small'); sm.textContent = `${sigOf(m)} · ${new Date(m.t).toLocaleString('ar-SA')}`; p.appendChild(sm);
    const b = document.createElement('button'); b.setAttribute('aria-label', 'حذف');
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
    b.onclick = async () => { if (!confirmDel()) return; await store.remove(m.id); it.remove(); };
    it.append(p, b); box.appendChild(it);
  });
  openModal('#mList');
});
$('#btnCsv').addEventListener('click', async () => {
  const list = await store.all();
  const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const csv = '﻿' + ['الاسم,الفئة,الصف,الرسالة,التاريخ', ...list.map((m) => [m.name, m.role, m.grade, m.text, new Date(m.t).toLocaleString('ar-SA')].map(q).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'رسائل-يامال-العز.csv'; a.click();
});


// =====================================================
//  الصوت: يبدأ بصوت منخفض مع أول لمسة (المتصفحات تمنع التشغيل التلقائي)
// =====================================================
const VOLUME = 0.8;
const sound = { el: $('#theme'), btn: $('#snd'), started: false, muted: false };
function startSound() {
  if (sound.started) return; sound.started = true;
  const el = sound.el;
  // تشغيل الصوت حتى مع مفتاح الصامت في iPhone (Safari 17+)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  el.volume = VOLUME; el.muted = sound.muted;
  const p = el.play();
  if (p && p.then) p.then(() => sound.btn.classList.add('on')).catch(() => { sound.started = false; });
  else sound.btn.classList.add('on');
}
function setMuted(m) {
  sound.muted = m; sound.btn.classList.toggle('muted', m);
  sound.btn.setAttribute('aria-label', m ? 'تشغيل الصوت' : 'كتم الصوت');
  sound.el.muted = m;
}
['touchend', 'click', 'pointerup', 'keydown'].forEach((ev) => addEventListener(ev, startSound, { capture: true, passive: true }));
sound.btn.addEventListener('click', (e) => { e.stopPropagation(); if (!sound.started) return startSound(); setMuted(!sound.muted); });
document.addEventListener('visibilitychange', () => {
  if (!sound.started) return;
  if (document.hidden) sound.el.pause(); else sound.el.play().catch(() => {});
});

// =====================================================
//  التشغيل
// =====================================================
(async function start() {
  resize();
  await Promise.all([
    document.fonts.load('400 24px "Aref Ruqaa"'), document.fonts.load('800 26px Tajawal'),
    document.fonts.load('700 14px Tajawal'), document.fonts.load('500 18px Tajawal')
  ]).catch(() => {});
  [LOGO_Y, LOGO_E, LOGO_S] = await Promise.all([loadImg('assets/yamal-green.svg'), loadImg('assets/eatizaz-green.svg'), loadImg('assets/school-emblem.svg')]);
  ghostMat = new THREE.MeshBasicMaterial({ map: drawGhost(), transparent: true, depthWrite: false });
  glowMat = new THREE.MeshBasicMaterial({ map: drawGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  buildDecor(); buildChevrons(); buildDust();
  loop();
  maybeLogin();
  try { await initStore(handlers); }
  catch (e) { console.error(e); $('#demo').hidden = false; $('#demo').textContent = 'تعذّر الاتصال بقاعدة البيانات'; handlers.initial([]); }
})();
