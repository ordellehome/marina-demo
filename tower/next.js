/* Ora · next. Screens: views -> tower -> residence. Pictures stay sharp; moves are real camera clips. */
(() => {
'use strict';
const P = window.PROJECT, T = P.tower, B = document.body; let R = P.residence;        // R: the home on screen (a typical residence, or the penthouse)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
const once = (el, ev) => new Promise(r => el.addEventListener(ev, r, { once: true }));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TOUCH = matchMedia('(hover:none)').matches;
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)').matches;
const narrow = () => innerWidth <= 820;
const buzz = ms => { try { if (TOUCH && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };   // a light tick under the finger (Android)
const boxed = () => innerWidth / innerHeight < 1.12;           // tall screens: the residence fills the screen and is moved sideways
const tallNow = () => innerWidth / innerHeight <= .62;          // an upright phone
const PCROP = P.pcrop || null;                                   // upright phones are sent the middle of each wide picture and clip, at full height
let PTIER = !!PCROP && TOUCH && Math.min(screen.width, screen.height) * (devicePixelRatio || 1) >= 1000;
const usesP = () => PTIER && tallNow();
const sub = (r, c) => c ? { x: r.x + c[0] * r.w, y: r.y, w: (c[1] - c[0]) * r.w, h: r.h } : r;      // where a cut-out picture sits inside the place of the whole one
const imgReady = im => im.complete && im.naturalWidth ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
const TOP = T.levels;
const LITE = TOUCH || Math.min(screen.width, screen.height) * (devicePixelRatio || 1) < 1300;   // phones and small screens get lighter files
const pic = (o, k) => (usesP() && (o[k + 'P'] || o[k])) || (BIG && o[k + 'X']) || (LITE && o[k + 'S']) || o[k];
const cropOf = (o, k) => usesP() && o[k + 'P'] ? (o.cropP || PCROP) : null;
const BIG = !LITE && Math.max(screen.width, screen.height) * (devicePixelRatio || 1) >= 3200;      // 4K and 5K screens
let TIERS = LITE ? ['-m', ''] : ['', '-m'];
const flyTiers = () => usesP() ? ['-p', '-m', ''] : TIERS, TIEROF = {};
/* Flight clips are fetched whole in the background, so a flight never stalls half way. */
const CLIPS = {}, CTRL = {}, DG = { clips: [] }; let MBPS = 0;
const fetchClip = url => CLIPS[url] || (CLIPS[url] = (t0 => { const ac = self.AbortController ? new AbortController() : null; CTRL[url] = ac;
  return fetch(url, ac ? { signal: ac.signal } : undefined).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { delete CTRL[url];
    const ms = performance.now() - t0, mbps = b.size * 8 / 1e6 / Math.max(.05, ms / 1000);
    DG.clips.push(`${url.split('/').pop()} ${(b.size / 1e6).toFixed(1)}MB ${Math.round(ms)}ms`); if (DG.clips.length > 9) DG.clips.shift();
    MBPS = mbps; if (mbps < 12 && TIERS[0] !== '-m') TIERS = ['-m', ''];        // slow connection: lighter wide clips from here on
    return URL.createObjectURL(b); }).catch(() => { delete CTRL[url]; if (ac && ac.signal.aborted) { delete CLIPS[url]; return 0; } return null; }); })(performance.now()));
/* a flight the visitor has moved away from stops arriving, so the line is free for the one they are looking at now (0 = stopped, null = could not be fetched) */
const dropClip = name => { for (const u in CTRL) if (u.indexOf(name + '-') === 0 || u === name + '.mp4') { const a = CTRL[u]; if (a) a.abort(); } };
const clip = (name, back, tiers = flyTiers()) => tiers.reduce((p, t) => p.then(u => u || u === 0 ? u : fetchClip(name + (back ? '_r' : '') + t + '.mp4').then(v => { if (v) TIEROF[v] = t; return v; })), Promise.resolve(null)).then(u => u || null);

const S = { screen: 'views', view: 0, pick: null, level: null, tod: 0, busy: false, room: null, compare: [], modal: null, panC: null,
            log: { floors: {}, entered: [], rooms: {}, lead: false } };
try { const s = JSON.parse(sessionStorage.getItem('ora') || 'null'); if (s) { S.compare = s.compare || []; S.log = s.log || S.log; } } catch (e) {}
const save = () => { try { sessionStorage.setItem('ora', JSON.stringify({ compare: S.compare, log: S.log })); } catch (e) {} };

const res = l => P.residences.find(r => r.level === l);
const coll = l => (P.collections.find(c => l >= c.from && l <= c.to) || {}).name || '';
const band = l => P.flights.bands.find(b => l >= b.from && l <= b.to);
const homeOf = l => { const b = band(l) || {}, base = (b.home && P[b.home]) || P.residence; return b.day ? Object.assign({}, base, { day: b.day, dayS: b.dayS, night: b.night, nightS: b.nightS }) : base; };   // every group of floors has its own surroundings; the penthouse is a home of its own
const stLabel = r => r.byAppointment ? 'By private appointment' : r.status === 'available' ? 'Available' : r.status === 'reserved' ? 'Reserved' : 'Sold';
const price = r => r.price ? '₪' + (r.price / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : 'Price on request';
const specs = r => `${r.beds} bedrooms · ${r.sqm} m² · terrace ${r.terrace} m²`;

/* ================= where each picture sits on screen ================= */
function cover(W, H, fx = .5, fy = .5) {
  const vw = innerWidth, vh = innerHeight, s = Math.max(vw / W, vh / H), w = W * s, h = H * s;
  return { x: clamp(vw / 2 - fx * w, vw - w, 0), y: clamp(vh / 2 - fy * h, vh - h, 0), w, h };
}
const place = (el, r) => { el.style.left = r.x + 'px'; el.style.top = r.y + 'px'; el.style.width = r.w + 'px'; el.style.height = r.h + 'px'; };
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k });
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const fitTower = () => TOUCH && boxed();                         // upright touch screens: the whole tower stands between the header and the floor bar, so every floor can be reached
const towerRect = () => {
  if (fitTower()) { const top = 104, bot = innerHeight - 172, h = (bot - top) / ((T.yBase - T.phTop) / T.h), w = h * T.w / T.h;
    if (w >= innerWidth) return { x: innerWidth / 2 - T.cx / T.w * w, y: top - T.phTop / T.h * h, w, h }; }
  const r = cover(T.w, T.h, T.cx / T.w, .5), over = r.h - innerHeight;      // a wide, low window: the picture is taller than the window and follows the pointer up and down, so every floor (the penthouse too) can be reached
  if (over > 6) r.y = -over * towP;
  return r;
};
let towP = .5, towT = .5, towRaf = 0, lastPt = null;
const resRect = () => {
  if (!boxed()) return cover(R.w, R.h);
  const h = innerHeight * 1.09, w = h * R.w / R.h, half = innerWidth / 2 / w;          // upright: the residence fills the screen; a finger moves it sideways
  S.panC = clamp(S.panC == null ? (R.focus || .5) : S.panC, Math.min(half, .5), Math.max(1 - half, .5));
  return { x: innerWidth / 2 - S.panC * w, y: innerHeight - h, w, h };
};
function viewRect(i = S.view) {
  const v = P.views[i], im = views[i].img, c = views[i].crop, W = (im.naturalWidth || 16) / (c ? c[1] - c[0] : 1), H = im.naturalHeight || 9;
  return cover(W, H, v.hot ? v.hot.x / 100 : .5, .5);
}

/* ================= 1. views ================= */
const views = P.views.map((v, i) => {
  const box = document.createElement('div'); box.className = 'vw';
  const img = new Image(); img.className = 'fit'; img.alt = ''; img.decoding = 'async';
  box.append(img);
  let video = null;
  if (v.video) {
    video = document.createElement('video'); video.className = 'fit';
    video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'none'; video.src = pic(v, 'video');
    video.addEventListener('playing', () => video.classList.add('live'));
    box.append(video);
  }
  $('#L-views').append(box);
  img.addEventListener('load', layout);
  return { box, img, video, loaded: false, crop: null, vcrop: cropOf(v, 'video') };
});
function loadView(i) { const w = views[i]; if (!w.loaded) { w.loaded = true; w.crop = cropOf(P.views[i], 'img'); w.img.src = pic(P.views[i], 'img'); } }
$('#vList').innerHTML = P.views.map((v, i) =>
  `<button role="option" data-i="${i}" aria-selected="false"><img src="${v.thumb}" alt="" loading="lazy"><span>${v.label}</span></button>`).join('');
$('#vList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(+b.dataset.i); });

let vZ = 2, vT = 0;
function setView(i) {
  const prev = views[S.view], cur = views[i]; loadView(i);
  if (cur !== prev) {
    cur.box.classList.remove('snap'); cur.box.style.zIndex = ++vZ; cur.box.classList.add('on');      // the new view fades in over everything on screen
    clearTimeout(vT); vT = setTimeout(() => {         // once it is fully in, the views under it go at once, unseen: fading them out would show an earlier view through it again
      const now = views[S.view];
      views.forEach(w => { if (w === now) return; if (w.box.classList.contains('on')) { w.box.classList.add('snap'); w.box.classList.remove('on'); } w.box.style.zIndex = ''; if (w.video) w.video.pause(); });
      now.box.style.zIndex = ''; vZ = 2;
      requestAnimationFrame(() => requestAnimationFrame(() => views.forEach(w => w.box.classList.remove('snap'))));
    }, 260);
  } else cur.box.classList.add('on');
  S.view = i;
  const v = P.views[i];
  $('#vEyebrow').textContent = `${P.tagline} · ${P.place}`;
  $('#vTitle').textContent = v.title; $('#vSub').textContent = v.sub;
  $$('#vList button').forEach((b, k) => b.setAttribute('aria-selected', k === i));
  const vb = $$('#vList button')[i], vl = $('#vList'); if (vb && narrow()) vl.scrollTo({ left: vb.offsetLeft - (vl.clientWidth - vb.offsetWidth) / 2, behavior: 'smooth' });
  if (cur.video && !REDUCED) { cur.video.preload = 'auto'; cur.video.play().catch(() => {}); }
  layout();
}
$('#towerHot').addEventListener('click', () => go('tower'));

/* ================= 2. tower ================= */
const bandsEl = $('#bands'), glow = $('#glow'), tip = $('#ftip');
const fy = f => f === TOP ? T.phTop : T.yBase - f * T.fh;
const fh = f => f === TOP ? (T.yBase - (TOP - 1) * T.fh) - T.phTop : T.fh;
const pc = (v, of) => (v / of * 100) + '%';
for (let f = 1; f <= TOP; f++) {
  const b = document.createElement('b'), r = res(f);
  b.dataset.f = f; if (r.status === 'sold') b.className = 'sold';
  b.style.cssText = `left:${pc(T.cx - T.bw / 2 - 14, T.w)};width:${pc(T.bw + 28, T.w)};top:${pc(fy(f), T.h)};height:${pc(fh(f), T.h)}`;
  bandsEl.append(b);
}
function pick(f, dock) {
  if (!f) return;
  const r = res(f), changed = S.pick !== f; S.pick = f;
  glow.style.left = pc(T.cx - T.bw / 2 - 6, T.w); glow.style.width = pc(T.bw + 12, T.w);
  glow.style.top = pc(fy(f) + fh(f) * .06, T.h); glow.style.height = pc(fh(f) * .88, T.h);
  glow.className = 'on' + (r.status === 'sold' ? ' sold' : '');
  $('#tId').textContent = r.id; $('#tName').textContent = f === TOP ? 'Penthouse' : 'Level ' + f;
  $('#tL1').textContent = `${coll(f)} · ${r.sqm} m² + ${r.terrace} m² terrace`;
  $('#tL2').textContent = `${r.beds} bedrooms · ${r.facing}`;
  $('#tSt').className = 'st ' + r.status; $('#tSt span').textContent = stLabel(r);
  $('#tGo').hidden = false; $('#tGo').firstChild.textContent = 'Fly in ';
  tip.classList.add('on'); B.classList.add('picked');
  if (dock) dockTip();
  if (changed) { S.log.floors[f] = (S.log.floors[f] || 0) + 1; save(); warm(f); }
}
function dockTip() {                       // beside the tower, level with the chosen floor, joined to it by a thin line
  if (TOUCH || !S.pick) return;
  const r = towerRect(), yc = r.y + (fy(S.pick) + fh(S.pick) / 2) / T.h * r.h;
  const R = r.x + (T.cx + T.bw / 2) / T.w * r.w, L = r.x + (T.cx - T.bw / 2) / T.w * r.w;
  const w = tip.offsetWidth || 244, h = tip.offsetHeight || 170, gap = 46;
  const left = R + gap + w > innerWidth - 12, y = clamp(yc - h / 2, 96, innerHeight - h - 24);
  tip.classList.toggle('left', left);
  tip.style.left = (left ? L - gap - w : R + gap) + 'px'; tip.style.top = y + 'px';
  tip.style.setProperty('--ly', clamp(yc - y, 16, h - 16) + 'px');
}
bandsEl.addEventListener('pointermove', e => { const f = +e.target.dataset.f; if (!f || S.busy || e.pointerType === 'touch' || f === S.pick) return; pick(f, true); });
bandsEl.addEventListener('click', e => {
  const f = +e.target.dataset.f; if (!f || S.busy) return;
  if (TOUCH && (S.pick !== f || performance.now() - scrubT < 450)) { pick(f); return; }
  pick(f); enter(f);
});
/* touch: slide a finger along the tower and the floors follow it, each with a light tick */
let scrub = null, scrubT = 0;
const floorAt = y => { const r = towerRect(), yi = (y - r.y) / r.h * T.h; return yi < T.phTop || yi > T.yBase ? 0 : yi < T.yBase - (TOP - 1) * T.fh ? TOP : clamp(Math.ceil((T.yBase - yi) / T.fh), 1, TOP - 1); };
const scrubTo = e => { const f = floorAt(e.clientY); if (f && f !== S.pick) { pick(f); buzz(5); scrubT = performance.now(); } };
bandsEl.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || S.busy || S.screen !== 'tower') return; scrub = e.pointerId; scrubTo(e); });
addEventListener('pointermove', e => { if (scrub === e.pointerId && !S.busy && S.screen === 'tower') scrubTo(e); });
addEventListener('pointerup', e => { if (scrub === e.pointerId) scrub = null; }); addEventListener('pointercancel', e => { if (scrub === e.pointerId) scrub = null; });
$('#tGo').addEventListener('click', () => enter(S.pick));
const towOver = () => !fitTower() && cover(T.w, T.h).h - innerHeight > 6;
function towPan() { cancelAnimationFrame(towRaf); (function step() { const d = towT - towP; if (S.screen !== 'tower' || S.busy) return; if (Math.abs(d) < .002) { towP = towT; layout(); return; } towP += d * .12; layout();
    if (lastPt && !TOUCH) { const el = document.elementFromPoint(lastPt.x, lastPt.y), f = el && el.parentNode === bandsEl ? +el.dataset.f : 0; if (f && f !== S.pick) pick(f, true); }
    towRaf = requestAnimationFrame(step); })(); }
const towAim = y => { if (!towOver()) return; towT = clamp((y - 110) / Math.max(1, innerHeight - 190), 0, 1); towPan(); };
addEventListener('pointermove', e => { if (S.screen !== 'tower' || S.busy || S.modal) return; if (e.pointerType === 'touch') { if (scrub === e.pointerId) towAim(e.clientY); return; } lastPt = { x: e.clientX, y: e.clientY }; towAim(e.clientY); });
const towSee = f => { if (!towOver() || !f) return; const r = cover(T.w, T.h), over = r.h - innerHeight, yc = (fy(f) + fh(f) / 2) / T.h * r.h, y = yc - over * towP;      // the chosen floor is brought into view
  if (y < 120) towT = clamp((yc - 120) / over, 0, 1); else if (y > innerHeight - 90) towT = clamp((yc - innerHeight + 90) / over, 0, 1); else return; towPan(); };
function enter(f) {
  const r = res(f); if (!r) return;
  S.level = f; if (!S.log.entered.includes(f)) S.log.entered.push(f); save();
  S.panC = null; setHome(f); fillRes(); buzz(12); go('res');
}
/* While the visitor looks at the tower, the flight into every floor comes down in the background, one at a time and only while nothing else is arriving,
   so choosing a floor flies in at once. A phone, or a slow or data-saving connection, gets only the penthouse flight ahead of time. */
let bgOn = false;
async function prefetchFlights() {
  if (bgOn || REDUCED) return; bgOn = true;
  const c = navigator.connection, saving = !!(c && c.saveData), bands = P.flights.bands.map(b => b.clip), ph = (P.flights.bands.find(b => b.home) || {}).clip;
  const free = async () => { while (Object.keys(CTRL).length || S.busy || S.modal || S.screen === 'res') await wait(350); };      // never alongside another download, a flight, or a home being looked at
  await free(); await wait(600);
  if (saving || (MBPS && MBPS < 8)) return;
  const list = (TOUCH || (MBPS && MBPS < 20)) ? [ph] : [ph].concat(bands.filter(n => n !== ph));
  for (let k = 0; k < 2; k++) for (const name of list) { if (!name) continue; await free(); await clip(name); }      // twice: a flight stopped on the way (the visitor moved on) is fetched again
}
let warmV = null, warmT = 0, warmB = null;
function warm(f) {                         // the flight for this floor starts arriving once the visitor rests on it; the flight of a group of floors they left stops arriving
  const b = band(f); if (!b || !b.clip || REDUCED) return;
  clearTimeout(warmT); warmT = setTimeout(() => {
    if (warmB && warmB !== b && !S.busy) dropClip(warmB.clip);
    warmB = b; clip(b.clip).then(u => { if (u && warmB === b && S.screen === 'tower' && S.pick && band(S.pick) === b) prime(u); });
    const u = pic(homeOf(f), 'day'); if (warmV !== u) { warmV = u; new Image().src = u; }
  }, 180);
}

/* ================= 3. residence ================= */
const spotsEl = $('#spots'), card = $('#spotCard'), chips = $('#chips');
function buildSpots() {                    // the numbered points and the list of rooms of the home on screen
  spotsEl.innerHTML = '';
  R.spots.forEach((s, i) => {
    const b = document.createElement('button'), rm = P.rooms[s.room];
    b.className = 'spot'; b.dataset.room = s.room; b.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span>${rm.name}</span>`;
    b.setAttribute('aria-label', `${rm.name}, open the room`);
    if (s.x / 100 > (R.focus || .5)) { b.classList.add('flip'); b.style.right = (100 - s.x) + '%'; } else b.style.left = s.x + '%'; b.style.top = s.y + '%';      // a name never runs off the screen: right of the middle it is written leftwards
    spotsEl.append(b);
  });
  chips.innerHTML = R.spots.map((s, i) => `<button data-room="${s.room}"><b>${String(i + 1).padStart(2, '0')}</b>${P.rooms[s.room].name}</button>`).join('');
}
buildSpots();
chips.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || S.busy) return; const sp = $(`.spot[data-room="${b.dataset.room}"]`);
  if (boxed() && sp) { const p = R.spots.find(x => x.room === b.dataset.room); await panAnim(p.x / 100); openRoom(b.dataset.room, sp); } else openRoom(b.dataset.room, b); });
function showCard(b) {
  Pano.warm(b.dataset.room); if (TOUCH) return;
  const rm = P.rooms[b.dataset.room], r = b.getBoundingClientRect();
  $('#scImg').src = rm.card || rm.photo; $('#scName').textContent = b.firstChild.textContent + ' · ' + rm.name; $('#scSub').textContent = rm.sub;
  const w = 214, h = card.offsetHeight || 230;
  let x = r.right + 16; if (x + w > innerWidth - 12) x = r.left - 16 - w;
  card.style.left = x + 'px'; card.style.top = clamp(r.top + r.height / 2 - h * .45, 90, innerHeight - h - 16) + 'px';
  card.classList.add('on'); $$('.spot').forEach(x => x.classList.toggle('on', x === b));
}
const hideCard = () => { card.classList.remove('on'); $$('.spot').forEach(x => x.classList.remove('on')); };
spotsEl.addEventListener('pointerdown', e => { const b = e.target.closest('.spot'); if (b) Pano.warm(b.dataset.room); });
spotsEl.addEventListener('pointerover', e => { const b = e.target.closest('.spot'); if (b && e.pointerType !== 'touch') showCard(b); });
spotsEl.addEventListener('pointerout', e => { if (e.target.closest('.spot')) hideCard(); });
spotsEl.addEventListener('focusin', e => { const b = e.target.closest('.spot'); if (b) showCard(b); });
spotsEl.addEventListener('focusout', hideCard);
spotsEl.addEventListener('click', e => { const b = e.target.closest('.spot'); if (b && !S.busy) { hideCard(); openRoom(b.dataset.room, b); } });

function fillRes() {
  const l = S.level, r = res(l); if (!r) return;
  $('#rEyebrow').textContent = `Level ${l} · ${coll(l)}`;
  $('#rTitle').textContent = l === TOP ? 'The Penthouse' : 'Residence ' + r.id;
  $('#rSpecs').textContent = `${specs(r)} · ${r.facing}`;
  $('#rSt').className = 'st ' + r.status; $('#rSt span').textContent = stLabel(r); $('#rPrice').textContent = price(r);
  $('.cap.res [data-open="lead"]').textContent = r.status === 'sold' ? 'Similar homes' : 'Book a viewing'; $('#fsCur').textContent = r.id; $('#brandSub').textContent = `${r.id} · Level ${l}`;
  $$('#fsMenu button').forEach(b => b.setAttribute('aria-selected', +b.dataset.l === l));
  const on = S.compare.includes(l); $('#rCmp').classList.toggle('on', on); $('#rCmp').textContent = on ? 'In compare ✓' : 'Add to compare';
}
$('#resBack').addEventListener('click', () => go('tower'));
$('#rCmp').addEventListener('click', () => { toggleCompare(S.level); fillRes(); });

/* floor menu */
const fsBtn = $('#fsBtn'), fsMenu = $('#fsMenu');
fsMenu.innerHTML = P.collections.map(c => {
  const rows = P.residences.filter(r => r.level >= c.from && r.level <= c.to).sort((a, b) => b.level - a.level);
  return `<h4>${c.name}</h4>` + rows.map(r =>
    `<button role="option" class="${r.status}" data-l="${r.level}" aria-selected="false"><b>${r.id}</b><span>${r.level === TOP ? 'Penthouse' : 'Level ' + r.level} · ${stLabel(r)}</span><i></i></button>`).join('');
}).join('') + '<p>Typical floors share one layout, each with its own surroundings. The penthouse is a home of its own. Sample data.</p>';
const menu = open => { fsMenu.hidden = !open; fsBtn.setAttribute('aria-expanded', open); };
fsBtn.addEventListener('click', e => { e.stopPropagation(); menu(fsMenu.hidden); });
fsMenu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const l = +b.dataset.l, r = res(l);
  menu(false);
  changeFloor(l);
});
document.addEventListener('click', e => { if (!fsMenu.hidden && !e.target.closest('.floorsel')) menu(false); });

/* time of day */
const mins = s => { const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(s); return (+m[1] % 12 + (/PM/i.test(m[3]) ? 12 : 0)) * 60 + +m[2]; };
const clock = m => { const h = Math.floor(m / 60), mm = Math.round(m % 60); return `${(h + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const track = $('#todTrack');
function setTod(v) {
  S.tod = clamp(v, 0, 1);
  $('#dollNight').style.opacity = S.tod; $('#todKnob').style.left = (S.tod * 100) + '%';
  const a = mins(R.dayLabel), b = mins(R.nightLabel), m = Math.round((a + (b - a) * S.tod) / 15) * 15;
  $('#todT').textContent = clock(m); track.setAttribute('aria-valuenow', Math.round(S.tod * 100)); track.setAttribute('aria-valuetext', clock(m));
}
if (R.night) {
  $('#tod').hidden = false;
  const at = e => { const r = track.getBoundingClientRect(); setTod((e.clientX - r.left) / r.width); };
  track.addEventListener('pointerdown', e => { track.setPointerCapture(e.pointerId); at(e); track.onpointermove = at; });
  track.addEventListener('pointerup', () => { track.onpointermove = null; });
  track.addEventListener('pointercancel', () => { track.onpointermove = null; });
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setTod(S.tod + .1); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setTod(S.tod - .1); });
}

/* ================= camera clips ================= */
const flyV = $('#fly');
const firstFrame = v => new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => r()) : requestAnimationFrame(() => requestAnimationFrame(() => r())));
let primed = null;
const prime = u => { if (!u || S.busy || S.modal || primed === u || flyV.classList.contains('on')) return; primed = u; flyV.src = u; flyV.load(); };
const unprime = () => { if (primed && !flyV.classList.contains('on')) { primed = null; flyV.removeAttribute('src'); flyV.load(); } };
async function fly(url, r0, r1, land) {
  let ok = false; const crop = TIEROF[url] === '-p' ? PCROP : null, put = r => place(flyV, sub(r, crop));
  try {
    if (primed !== url || flyV.error) flyV.src = url; primed = null;
    if (flyV.readyState < 2) await Promise.race([once(flyV, 'loadeddata'), once(flyV, 'error'), wait(3000)]);
    if (flyV.readyState < 2) throw 0;
    put(r0); flyV.classList.remove('out');
    await flyV.play(); await Promise.race([firstFrame(flyV), wait(400)]);
    flyV.classList.add('on');
    if (Math.abs(r0.w - r1.w) + Math.abs(r0.x - r1.x) + Math.abs(r0.y - r1.y) > 3) { await wait(130); hideLayers(); }   // the frame changes size: nothing may show behind it
    const D = flyV.duration || 2;
    const far = Math.abs(r0.w - r1.w) > 3, grow = r1.w > r0.w;          // on upright phones the frame docks into its place late (or leaves it early)
    const curve = t => !far ? ease(t) : grow ? ease(clamp(t / .5, 0, 1)) : ease(clamp((t - .5) / .5, 0, 1));
    (function tick() { if (!flyV.classList.contains('on') || flyV.ended) return; put(mix(r0, r1, curve(clamp(flyV.currentTime / D, 0, 1)))); requestAnimationFrame(tick); })();
    if (!flyV.ended) await Promise.race([once(flyV, 'ended'), wait(D * 1000 + 1500)]);
    put(r1); ok = true;
  } catch (e) { ok = false; }
  if (ok) { land(); await frame(); await frame(); flyV.classList.add('out'); await wait(240); }
  flyV.classList.remove('on', 'out'); flyV.pause(); flyV.removeAttribute('src'); flyV.load();
  return ok;
}
const LAY = { views: $('#L-views'), tower: $('#L-tower'), res: $('#L-res') };
function hideLayers() { const all = Object.values(LAY); all.forEach(l => { l.classList.add('snap'); l.classList.remove('on'); }); requestAnimationFrame(() => requestAnimationFrame(() => all.forEach(l => l.classList.remove('snap')))); }
function showLayer(to, snap) {
  const inL = LAY[to], outs = Object.values(LAY).filter(l => l !== inL && l.classList.contains('on'));
  if (snap) { [inL, ...outs].forEach(l => l.classList.add('snap')); inL.classList.add('on'); outs.forEach(l => l.classList.remove('on')); requestAnimationFrame(() => requestAnimationFrame(() => [inL, ...outs].forEach(l => l.classList.remove('snap')))); return; }
  inL.style.zIndex = 2; inL.classList.add('on');
  setTimeout(() => { outs.forEach(l => { l.classList.add('snap'); l.classList.remove('on'); }); inL.style.zIndex = ''; requestAnimationFrame(() => outs.forEach(l => l.classList.remove('snap'))); }, 440);
}
async function go(to) {
  if (S.busy || to === S.screen || S.modal) return;
  const from = S.screen; S.busy = true; menu(false); hideCard();
  if (from === 'res' && boxed()) await panAnim(R.focus || .5);        // back to the middle first: the flight out starts from there
  if (to === 'tower') setTower();
  if (to === 'res') setHome(S.level);
  layout();
  let ready = null, r0, r1; const F = P.flights, hero = P.views.findIndex(v => v.flight);
  if (!REDUCED) {
    if (from === 'views' && to === 'tower' && F.toTower && S.view === hero) { ready = clip(F.toTower); r0 = viewRect(); r1 = towerRect(); }
    if (from === 'tower' && to === 'views' && F.toTower && hero >= 0) { setViewQuiet(hero); ready = clip(F.toTower, true); r0 = towerRect(); r1 = viewRect(hero); }
    const b = S.level && band(S.level);
    if (from === 'tower' && to === 'res' && b && b.clip) { ready = clip(b.clip); r0 = towerRect(); r1 = resRect(); }
    if (from === 'res' && to === 'tower' && b && b.clip) { ready = clip(b.clip, true); r0 = resRect(); r1 = towerRect(); }
  }
  let url = null;
  if (ready) {                                           // a clip still downloading: the chosen point pulses for a moment, then a plain change of picture
    url = await Promise.race([ready, wait(50).then(() => undefined)]);
    if (url === undefined) { B.classList.add('loading'); url = await Promise.race([ready, wait(8000).then(() => null)]); B.classList.remove('loading'); }
  }
  if (to === 'res') await Promise.race([imgReady($('#dollDay')), wait(2500)]);       // the picture it lands on is ready before the flight starts
  B.classList.add('busy');
  const lv = from === 'views' && url && views[S.view].video;      // the moving opening picture settles onto the still one the flight starts from
  if (lv) lv.classList.remove('live');
  await wait(lv ? 300 : 180);                            // the interface steps back first
  let flew = false;
  if (url) flew = await fly(url, r0, r1, () => showLayer(to, true));
  if (!flew) { showLayer(to, false); await wait(460); }
  S.screen = to; B.classList.remove('s-views', 's-tower', 's-res'); B.classList.add('s-' + to);
  $$('#nav [data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === (to === 'res' ? 'tower' : to)));
  if (to !== 'res') $('#brandSub').textContent = P.tagline;
  if (to === 'tower') { pick(S.pick || S.level || 14, true); warm(S.pick); prefetchFlights(); }
  if (to !== 'tower') { tip.classList.remove('on'); B.classList.remove('picked'); }
  if (from === 'views') views.forEach(w => { if (w.video) { w.video.pause(); w.video.classList.remove('live'); try { w.video.currentTime = 0; } catch (e) {} } });
  if (to === 'views') views[S.view].video && !REDUCED && views[S.view].video.play().catch(() => {});
  layout(); B.classList.remove('busy'); S.busy = false; if (to === 'tower') towSee(S.pick);
  if (to === 'res') settleHome();
  if (to === 'views' && F.toTower && !REDUCED) clip(F.toTower).then(u => { if (S.screen === 'views' && S.view === hero) prime(u); });
}
function settleHome() {                    // on a home: the room most visitors open first, then the flight back (ready in the player), then the other rooms' pictures, one at a time
  const first = R.spots[0] && R.spots[0].room, bb = band(S.level), lvl = S.level;
  R.spots.forEach(s => { const c = P.rooms[s.room].card; if (c) new Image().src = c; });
  wait(350).then(() => { if (S.screen !== 'res' || S.level !== lvl || S.modal) return; if (first) Pano.warm(first);
    Promise.race([first && Pano.ok ? Pano.ready(first) : 0, wait(2500)]).then(() => bb && bb.clip && !REDUCED ? clip(bb.clip, true) : null)
      .then(u => { if (S.screen !== 'res' || S.level !== lvl || S.modal) return; prime(u); if (!slowNet()) Pano.stash(R.spots.map(s => s.room)); }); });
}
function setViewQuiet(i) { if (S.view !== i) setView(i); }

/* ================= which pictures, which home ================= */
let towerCrop = null, homeKey = '', wasUp = usesP();
function setTower() { const u = pic(T, 'img'), im = $('#towerImg'); towerCrop = cropOf(T, 'img'); if (im.getAttribute('src') !== u) im.src = u; }
function setHome(l) {                      // the pictures and rooms of the chosen floor; true when they changed
  const h = homeOf(l), key = pic(h, 'day'); if (key === homeKey) return false; homeKey = key; R = h;
  $('#dollDay').src = key; if (R.night) $('#dollNight').src = pic(R, 'night'); else $('#dollNight').removeAttribute('src');
  buildSpots(); return true;
}
async function changeFloor(l) {            // another floor chosen from the list: its own surroundings (or the penthouse) fade in
  if (S.busy || l === S.level || !res(l)) return; S.busy = true;
  S.level = l; if (!S.log.entered.includes(l)) S.log.entered.push(l); save();
  if (pic(homeOf(l), 'day') !== homeKey) { LAY.res.classList.add('dim'); await wait(440); S.panC = null; setHome(l); await Promise.race([imgReady($('#dollDay')), wait(3000)]); layout(); }
  fillRes(); LAY.res.classList.remove('dim'); S.busy = false; settleHome();
}
function flipCheck() {                     // the phone was turned: the other set of pictures
  const up = usesP(); if (up === wasUp) return; wasUp = up;
  views.forEach((w, i) => { const v = P.views[i]; if (w.loaded) { w.crop = cropOf(v, 'img'); w.img.src = pic(v, 'img'); }
    if (w.video) { const on = !w.video.paused; w.vcrop = cropOf(v, 'video'); w.video.src = pic(v, 'video'); if (on) w.video.play().catch(() => {}); } });
  if ($('#towerImg').getAttribute('src')) setTower();
  if (homeKey && S.level) { homeKey = ''; setHome(S.level); }
}
/* upright screens: the open residence fills the screen; a finger (or the mouse) moves it sideways to the other rooms */
let panDrag = null, panRaf = 0, panBlock = 0;
const panAnim = c => new Promise(done => { cancelAnimationFrame(panRaf); const c0 = S.panC == null ? (R.focus || .5) : S.panC, t0 = performance.now(), ms = clamp(Math.abs(c - c0) * 1500, 140, 560);
  if (!boxed() || Math.abs(c - c0) < .004) return done();
  (function step() { const t = clamp((performance.now() - t0) / ms, 0, 1); S.panC = c0 + (c - c0) * ease(t); layout(); if (t < 1) panRaf = requestAnimationFrame(step); else done(); })(); });
LAY.res.addEventListener('pointerdown', e => { if (!boxed() || S.screen !== 'res' || S.busy || S.modal) return; cancelAnimationFrame(panRaf); panDrag = { id: e.pointerId, x: e.clientX, c: S.panC, moved: 0, v: 0, lx: e.clientX, lt: performance.now() }; });
addEventListener('pointermove', e => { const g = panDrag; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, now = performance.now();
  g.moved = Math.max(g.moved, Math.abs(dx)); if (g.moved < 7) return;
  g.v = .65 * g.v + .35 * (e.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = e.clientX; g.lt = now; S.panC = g.c - dx / resRect().w; layout(); B.classList.add('panned'); });
const panEnd = e => { const g = panDrag; if (!g || e.pointerId !== g.id) return; panDrag = null; if (g.moved < 7) return; panBlock = performance.now();
  let v = g.v; (function glide() { if (Math.abs(v) < .03) return; S.panC -= v * 16 / resRect().w; v *= .93; layout(); panRaf = requestAnimationFrame(glide); })(); };
addEventListener('pointerup', panEnd); addEventListener('pointercancel', panEnd);
LAY.res.addEventListener('click', e => { if (performance.now() - panBlock < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
/* touch: swipe sideways on the opening picture for the next view */
let vsw = null;
LAY.views.addEventListener('pointerdown', e => { if (S.screen === 'views' && !S.busy && e.pointerType === 'touch') vsw = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', e => { const g = vsw; if (!g || e.pointerId !== g.id) return; vsw = null; const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy) && S.screen === 'views' && !S.busy && !S.modal) { const n = P.views.length; setView((S.view + (dx < 0 ? 1 : -1) + n) % n); buzz(5); } });
if (PTIER && navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo)       // a phone that cannot play the tall clips smoothly gets the ordinary ones
  navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="avc1.640033"', width: 1920, height: 2160, bitrate: 2.6e7, framerate: 60 } }).then(i => { if (!i.supported || !i.smooth) { PTIER = false; layout(); } }).catch(() => {});

/* ================= layout ================= */
function layout() {
  flipCheck();
  views.forEach((w, i) => { if (w.img.naturalWidth) { const r = viewRect(i); place(w.img, sub(r, w.crop)); if (w.video) place(w.video, sub(r, w.vcrop)); } });
  const v = P.views[S.view], hot = $('#towerHot');
  if (v.hot) { const r = viewRect(); hot.style.left = (r.x + v.hot.x / 100 * r.w) + 'px'; hot.style.top = (r.y + v.hot.y / 100 * r.h) + 'px'; }
  hot.classList.toggle('on', !!v.hot);
  const tr = towerRect(); place($('#towerImg'), sub(tr, towerCrop)); place(bandsEl, tr);
  LAY.tower.style.background = fitTower() ? `linear-gradient(${T.sky || '#c3d1e7'} 0 45%, #0b0c0e 45%)` : '';
  const rr = resRect(); place($('#dollDay'), rr); place($('#dollNight'), rr); place(spotsEl, rr);
  LAY.res.classList.toggle('boxed', boxed()); B.classList.toggle('tall', boxed());
  if (S.screen === 'tower' && S.pick && !S.busy) dockTip();
}
addEventListener('resize', layout);

/* ================= room viewer: look all the way round, and walk from room to room ================= */
const DEG = Math.PI / 180, TAU = Math.PI * 2, lon = x => (x - .5) * TAU;
const roomEl = $('#room'), rmView = $('#rmView'), walkEl = $('#rmWalk');

const Pano = (() => {
  const cv = $('#rmGL'), FOV0 = 66 * DEG, FMIN = 40 * DEG;
  const asp = () => (cv.clientWidth || 16) / (cv.clientHeight || 9);
  const fovRest = () => { const a = asp(); return (a >= .7 ? 66 : a <= .62 ? 86 : 86 - (a - .62) / .08 * 20) * DEG; };   // an upright phone shows a tall narrow slice, so its lens is wider
  const fovFilm = () => 2 * Math.atan(Math.tan(FOV0 / 2) * Math.min(1, (16 / 9) / asp()));                              // what a filmed walk shows once it fills this view
  const fmax = () => Math.max(76 * DEG, fovRest() + 6 * DEG);
  let gl, u = {}, ok = false, big = false, mid = false, raf = 0, raf2 = 0, vel = { yaw: 0, pitch: 0 }, onDraw = () => {};
  const cam = { room: null, yaw: 0, pitch: 0, fov: FOV0, vs: Math.PI / 2, tex: null };            // what is on screen
  const inc = { room: null, yaw: 0, pitch: 0, fov: FOV0, vs: Math.PI / 2, tex: null, mix: 0 };    // the room being walked into
  const cache = {};                                                                               // room -> { tex, big, p }
  const span = key => (P.rooms[key].vspan || 90) * DEG;                    // how many degrees of up-and-down the picture holds
  const pmax = c => c.vs > 3 ? 88 * DEG : Math.max(0, c.vs / 2 - c.fov / 2 - 1.5 * DEG);   // a whole sphere: straight up and straight down; a band: never past the edge of the picture

  function init() {
    if (gl !== undefined) return ok;
    gl = cv.getContext('webgl', { antialias: false }) || null; if (!gl) return ok = false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v; uniform sampler2D t0, t1; uniform vec3 c0, c1; uniform float s0, s1, asp, mixv;
vec3 look(sampler2D t, vec3 c, float s) {
  vec3 d = normalize(vec3(v.x * asp * c.z, v.y * c.z, 1.));
  float cp = cos(c.y), sp = sin(c.y);
  d = vec3(d.x, d.y * cp + d.z * sp, d.z * cp - d.y * sp);
  float lo = atan(d.x, d.z) + c.x, la = asin(clamp(d.y, -1., 1.));
  return texture2D(t, vec2(fract(lo / 6.28318530718 + .5), clamp(.5 - la / s, .0015, .9985))).rgb;
}
void main() { vec3 a = look(t0, c0, s0); if (mixv > .001) a = mix(a, look(t1, c1, s1), mixv); gl_FragColor = vec4(a, 1.); }`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return ok = false; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['t0', 't1', 'c0', 'c1', 's0', 's1', 'asp', 'mixv'].forEach(k => u[k] = gl.getUniformLocation(p, k));
    gl.uniform1i(u.t0, 0); gl.uniform1i(u.t1, 1);
    const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    big = mx >= 8192 && !TOUCH;                    // computers: the full-size picture
    mid = mx >= 8192 && TOUCH && (navigator.deviceMemory || 4) >= 4 && Math.min(screen.width, screen.height) * (devicePixelRatio || 1) >= 1000;   // good phones: the middle size
    return ok = true;
  }
  let vw = 0, vh = 0;                             // the true size of the view in CSS pixels, measured once and again only when it changes (not on every frame)
  const measure = () => { const cs = getComputedStyle(cv); vw = parseFloat(cs.width) || cv.clientWidth; vh = parseFloat(cs.height) || cv.clientHeight; };
  if (self.ResizeObserver) new ResizeObserver(() => { measure(); if (ok && cam.tex && vw) draw(); }).observe(cv); else addEventListener('resize', () => { vw = 0; });
  const pot = n => (n & (n - 1)) === 0;
  function makeTex(im, strict) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (strict) while (gl.getError() !== gl.NO_ERROR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    if (strict && gl.getError() !== gl.NO_ERROR) { gl.deleteTexture(t); return null; }      // too large for this device: keep the lighter picture
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot(im.width) && pot(im.height) ? gl.REPEAT : gl.CLAMP_TO_EDGE);   // the picture joins itself all the way round
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const BLOB = {}, sUrl = key => P.rooms[key].pano.replace('.jpg', '-s.jpg');
  const blobOf = (src, keep) => BLOB[src] || (p => keep ? (BLOB[src] = p.catch(e => { delete BLOB[src]; throw e; })) : p)(fetch(src).then(r => r.ok ? r.blob() : Promise.reject(0)));
  const loadImg = (src, keep) => (self.createImageBitmap && self.fetch ? blobOf(src, keep).then(b => createImageBitmap(b)) : Promise.reject(0))   // decoded away from the main thread: nothing on screen stalls
    .catch(() => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; }));
  async function stash(keys) {                    // the light pictures of the home's other rooms are kept ready, one at a time: any room then opens at once
    const tok = ++stashTok; if (!self.fetch || !self.createImageBitmap) return;
    for (const k of keys || []) { if (tok !== stashTok) return; try { await blobOf(sUrl(k), true); } catch (e) {} }
  }
  const done = im => { try { if (im && im.close) im.close(); } catch (e) {} };          // a decoded picture is given back as soon as it is on the graphics card
  let restUntil = 0, idleAt = 0, raf3 = 0, driftOn = false, drifting = false, dAmp = 0, dPh = 0, stashTok = 0;
  function ready(key) {                           // the light version of a room's picture, loaded and on the graphics card
    const c = cache[key] || (cache[key] = {});
    return c.p || (c.p = loadImg(sUrl(key), true).then(im => { c.tex = makeTex(im); done(im); return c; }).catch(() => { delete cache[key]; return null; }));
  }
  function fetchBig(key) {                        // the room's full-size picture, fetched and decoded away from the screen; not yet on the graphics card
    const c = cache[key]; if ((!big && !mid) || !c || c.big || c.nobig) return Promise.resolve(null);
    return c.bigP || (c.bigP = loadImg(P.rooms[key].pano.replace('.jpg', '-m.jpg')).then(im => ({ im })).catch(() => null));
  }
  function useBig(key, c, box) {                  // put it on screen (once)
    if (!box || !box.im) return false; const im = box.im; box.im = null; c.bigP = null;
    if (cam.room !== key || cache[key] !== c || c.big) { done(im); return false; }
    const t = makeTex(im, true); done(im); if (!t) { c.nobig = true; return false; }
    gl.deleteTexture(c.tex); c.tex = cam.tex = t; c.big = true; draw(); return true;
  }
  function sharpen(key, box) {                    // large screens: swap in the full-size picture once we stand in the room. box: a walk has already fetched it, so it goes on now
    const c = cache[key]; if ((!big && !mid) || !c || c.big || c.nobig) return;
    if (box) return void useBig(key, c, box);
    if (c.busy) return; c.busy = true;
    fetchBig(key).then(b => new Promise(r => setTimeout(() => r(b), Math.max(0, restUntil - performance.now()))))      // not while the lens is still easing after a walk
      .then(b => { c.busy = false; useBig(key, c, b); }).catch(() => { c.busy = false; });
  }
  const sharp = key => !init() ? Promise.resolve() : ready(key).then(c => new Promise(r => { const t0 = performance.now();   // settles once the room's sharper picture is in, or will not come
    (function poll() { if (!c || c.big || cache[key] !== c || (!big && !mid) || performance.now() - t0 > 4000) r(); else setTimeout(poll, 100); })(); }));
  const warm = key => { if (P.rooms[key] && init()) ready(key); };      // a room the visitor is about to open: its picture starts arriving early
  function settle(key, box) {                     // free the heavy picture of the room we left, fetch the rooms we can walk to next
    const next = (P.rooms[key].links || []).map(l => l.to);
    for (const k in cache) if (k !== key && cache[k].tex && (cache[k].big || !next.includes(k))) { gl.deleteTexture(cache[k].tex); delete cache[k]; }
    sharpen(key, box);                              // first this room at its best; the rooms next door follow, one at a time (prewalk)
  }
  function fix() { cam.pitch = clamp(cam.pitch, -pmax(cam), pmax(cam)); cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); }
  function draw() {
    if (!ok || !cam.tex) return; if (!drifting) { idleAt = performance.now(); dAmp = 0; }
    if (!vw) measure(); const cw = vw, ch = vh, dpr = Math.min(devicePixelRatio || 1, 3, Math.max(1, Math.sqrt((TOUCH ? 3.4e6 : 9e6) / Math.max(1, cw * ch)))), w = Math.round(cw * dpr), h = Math.round(ch * dpr); if (!w || !h) return;      // the box is rarely a whole number of CSS pixels: its true size, so the picture is drawn dot for dot
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    const m = inc.tex ? inc.mix : 0, two = m > 0 ? inc : cam;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, two.tex); gl.uniform3f(u.c1, two.yaw, two.pitch, Math.tan(two.fov / 2)); gl.uniform1f(u.s1, two.vs);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cam.tex); gl.uniform3f(u.c0, cam.yaw, cam.pitch, Math.tan(cam.fov / 2)); gl.uniform1f(u.s0, cam.vs);
    gl.uniform1f(u.mixv, m); gl.uniform1f(u.asp, w / h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); onDraw();
  }
  function project(x, lat) {                      // where a point of the picture sits on screen, or null when it is out of view
    const dl = lon(x) - cam.yaw, la = lat * DEG, cl = Math.cos(la), wx = cl * Math.sin(dl), wy = Math.sin(la), wz = cl * Math.cos(dl);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), y = wy * cp - wz * sp, z = wy * sp + wz * cp; if (z < .2) return null;
    const f = Math.tan(cam.fov / 2), W = vw || cv.clientWidth, H = vh || cv.clientHeight, nx = wx / (z * f * W / H), ny = y / (z * f);
    return Math.abs(nx) > 1.1 || Math.abs(ny) > 1.1 ? null : { x: (nx + 1) / 2 * W, y: (1 - ny) / 2 * H };
  }
  const animate = (ms, fn) => new Promise(res => { cancelAnimationFrame(raf); const t0 = performance.now();
    (function step() { const t = clamp((performance.now() - t0) / ms, 0, 1); fn(t); draw(); if (t < 1) raf = requestAnimationFrame(step); else res(); })(); });
  async function show(key, yaw, later) {          // open a room; later: leave fetching the neighbouring rooms to the caller
    if (!init()) return false; const c = await ready(key); if (!c) return false; const rm = P.rooms[key];
    cancelAnimationFrame(raf2); Object.assign(cam, { room: key, yaw: yaw == null ? lon(rm.yaw) : yaw, pitch: 0, fov: later ? fovFilm() : fovRest(), vs: span(key), tex: c.tex });
    inc.tex = null; inc.mix = 0; vel = { yaw: 0, pitch: 0 }; fix(); draw(); if (!later) settle(key); return true;
  }
  async function face(yaw, quick) {               // turn to a direction, level, at the normal zoom. quick: on a trip through several rooms the turns are brisker
    vel = { yaw: 0, pitch: 0 }; cancelAnimationFrame(raf); cancelAnimationFrame(raf2);
    const y0 = cam.yaw, p0 = cam.pitch, f0 = cam.fov, f1 = fovFilm(), d = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));
    if (Math.abs(d) > .004 || Math.abs(p0) > .004 || Math.abs(f0 - f1) > .004)
      await animate((240 + Math.min(1250, Math.abs(d) * 560 + Math.abs(p0) * 900 + Math.abs(f0 - f1) * 900)) / (quick ? 1.5 : 1), t => { const e = t * t * t * (t * (6 * t - 15) + 10); cam.yaw = y0 + d * e; cam.pitch = p0 * (1 - e); cam.fov = f0 + (f1 - f0) * e; });
    cam.yaw = yaw; cam.pitch = 0; cam.fov = f1; fix(); draw();
  }
  async function walk(to, x) {                    // x: where on the picture the way out is; null = simply change room
    const c = await Promise.race([ready(to), wait(2500).then(() => null)]); if (!c) return false;
    const rm = P.rooms[to]; vel = { yaw: 0, pitch: 0 }; cancelAnimationFrame(raf);
    if (x != null) await face(lon(x));            // first turn to face the way we are going
    Object.assign(inc, { room: to, yaw: lon(rm.yaw), pitch: 0, vs: span(to), tex: c.tex, mix: 0, fov: FOV0 });
    const f0 = cam.fov;
    if (x != null) await animate(1000, t => {     // then move forward: what is ahead grows, and the next room takes over in the fastest part of the move
      cam.fov = f0 * (1 - .55 * Math.pow(t, 2.2)); inc.fov = FOV0 * (1 + .28 * (1 - t) * (1 - t));
      const k = clamp((t - .5) / .3, 0, 1); inc.mix = k * k * (3 - 2 * k);
    });
    else await animate(420, t => { inc.mix = ease(t); });
    Object.assign(cam, { room: to, yaw: inc.yaw, pitch: 0, fov: FOV0, vs: inc.vs, tex: inc.tex }); inc.tex = null; inc.mix = 0; fix(); draw();
    settle(to); return true;
  }
  function turn(dy, dp) { cam.yaw += dy; cam.pitch += dp; fix(); draw(); }
  function zoom(k) { cancelAnimationFrame(raf2); cam.fov = clamp(cam.fov * k, FMIN, fmax()); fix(); draw(); }
  function rest() {                               // after a filmed walk: the lens eases back to its normal width for this screen
    cancelAnimationFrame(raf2); const f0 = cam.fov, f1 = fovRest(), t0 = performance.now(); if (Math.abs(f1 - f0) < .004) return; restUntil = t0 + 1150;
    (function step() { const t = clamp((performance.now() - t0) / 1100, 0, 1), e = 1 - Math.pow(1 - t, 3); cam.fov = f0 + (f1 - f0) * e; fix(); draw(); if (t < 1) raf2 = requestAnimationFrame(step); })();
  }
  function arrive() {                             // a room opens with the camera still easing into place
    if (!ok || REDUCED) return; cancelAnimationFrame(raf2); const t0 = performance.now(), A = .2, F = 6 * DEG; let pe = 0; cam.yaw -= A; cam.fov += F; fix(); draw();
    (function step() { const t = clamp((performance.now() - t0) / 1700, 0, 1), e = 1 - Math.pow(1 - t, 3); cam.yaw += A * (e - pe); cam.fov -= F * (e - pe); pe = e; fix(); draw(); if (t < 1) raf2 = requestAnimationFrame(step); })();
  }
  function drift(on) {                            // left alone, the view keeps moving: a slow look from side to side (the dial follows it), until a finger takes over
    cancelAnimationFrame(raf3); driftOn = !!on && !REDUCED; if (!driftOn) return; let last = performance.now(); idleAt = last;
    (function step() { if (!driftOn) return; const now = performance.now(), dt = Math.min(48, now - last); last = now;
      if (ok && cam.tex && !walking && !pts.size && S.modal === 'room' && !document.hidden && now - idleAt > 2400) {
        dAmp = Math.min(1, dAmp + dt / 2200); dPh += dt * dAmp; cam.yaw += dAmp * 3.6e-5 * dt * Math.cos(dPh * 1.7e-4); fix(); drifting = true; draw(); drifting = false; }
      raf3 = requestAnimationFrame(step); })();
  }
  function refit() { cancelAnimationFrame(raf2); cam.fov = fovRest(); fix(); draw(); }                                 // the screen changed shape
  function glide() { cancelAnimationFrame(raf); (function step() { if (Math.abs(vel.yaw) + Math.abs(vel.pitch) < .0005) return; turn(vel.yaw, vel.pitch); vel.yaw *= .92; vel.pitch *= .88; raf = requestAnimationFrame(step); })(); }
  function stop() { cancelAnimationFrame(raf); cancelAnimationFrame(raf2); cancelAnimationFrame(raf3); driftOn = false; stashTok++; vel = { yaw: 0, pitch: 0 }; if (ok) for (const k in cache) if (k !== cam.room && cache[k].tex) { gl.deleteTexture(cache[k].tex); delete cache[k]; } }
  return { show, walk, face, ready, sharp, fetchBig, warm, settle, rest, refit, turn, zoom, glide, stop, draw, project, cam, arrive, drift, stash, onDraw(f) { onDraw = f; }, get ok() { return ok; }, set vel(v) { vel = { yaw: clamp(v.yaw, -.05, .05), pitch: clamp(v.pitch, -.03, .03) }; }, canPitch: () => pmax(cam) > .01, get vw() { return vw; }, get vh() { return vh; } };
})();

let walking = false, filming = false, trip = false, joyOn = false, dialDeg = -1, navBtns = [], mapB = 0, walked = false, hist = [];
function dial() {
  const rm = P.rooms[S.room]; if (!rm || !Pano.ok) return;
  const deg = ((Math.round((Pano.cam.yaw - lon(rm.yaw)) / DEG) % 360) + 360) % 360;
  if (filming || deg === dialDeg) return; dialDeg = deg;       // written only when the number changes; it stands still during a walk
  $('#rmDeg').textContent = deg + '°'; $('#rmWedge').setAttribute('transform', `rotate(${deg - 22.5} 22 22)`);
}
function marks() {                                // every other room has one arrow, toward where it lies: on its doorway, or toward the room itself; out of view it waits at the nearer edge, pointing the way to turn
  const W = Pano.vw || rmView.clientWidth, H = Pano.vh || rmView.clientHeight, small = H < 520, R0 = small ? 20 : 23, G = small ? 84 : 90, seen = [], edge = [];
  if (!navBtns.length || !navBtns[0].isConnected) navBtns = $$('.go', walkEl);
  const hide = filming || !Pano.ok;
  navBtns.forEach(b => {
    if (hide) { if (b.style.display !== 'none') b.style.display = 'none'; return; }
    if (b.style.display) b.style.display = '';
    const x = +b.dataset.x, p = Pano.project(x, +b.dataset.y);
    if (p && p.x > 46 && p.x < W - 46 && p.y > 70 && p.y < H - 40) { seen.push({ b, x: p.x, y: p.y }); return; }
    const d = angd(lon(x), Pano.cam.yaw); let side = d > 0 ? 'r' : 'l';
    if (b.dataset.side && Math.PI - Math.abs(d) < .4) side = b.dataset.side;      // right behind: it keeps the side it had, so it does not jump across
    edge.push({ b, side, d: Math.abs(d) });
  });
  seen.sort((a, c) => a.y - c.y);                 // two arrows in one place stand clear of each other: each keeps its name readable and its own place to tap
  const g = G + (walked ? 0 : 22);
  for (let i = 1; i < seen.length; i++) for (let j = 0; j < i; j++) { const a = seen[j], c = seen[i];
    if (Math.abs(a.x - c.x) < 120 && c.y - a.y < g) { const m = (a.y + c.y) / 2; a.y = m - g / 2; c.y = Math.min(H - 40, m + g / 2); } }
  const boxes = seen.map(({ b, x, y }) => { if (b.className !== 'go') { b.className = 'go'; delete b.dataset.lw; } b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    const lw = +b.dataset.lw || +(b.dataset.lw = ($('span', b) || {}).offsetWidth || 120), hw = Math.max(R0 + 4, lw / 2 + 4); return [x - hw, y - R0 - 44, x + hw, y + R0 + (walked ? 6 : 26)]; });
  if (!mapB) { const map = $('#rmMap'); mapB = map.offsetHeight ? map.offsetTop + map.offsetHeight + 8 : 76; }
  const step = small ? 60 : 66, bot = H - 70;
  ['l', 'r'].forEach(sd => { const list = edge.filter(e => e.side === sd).sort((a, c) => a.d - c.d), n = list.length; if (!n) return;      // nearest turn first, from the middle outwards, never over an arrow in the room
    const top = sd === 'r' ? Math.max(92, mapB + R0 + 6) : 92, y0 = clamp(H * .5 - (n - 1) * step / 2, top, Math.max(top, bot - (n - 1) * step)), cx = sd === 'r' ? W - 16 - R0 : 16 + R0;
    list.forEach((e, k) => { const b = e.b, cls = 'go edge ' + sd; if (b.className !== cls) { b.className = cls; delete b.dataset.lw; } b.dataset.side = sd;
      const lw = +b.dataset.lw || +(b.dataset.lw = ($('span', b) || {}).offsetWidth || 120), x0 = sd === 'r' ? cx - R0 - 12 - lw : cx - R0, x1 = sd === 'r' ? cx + R0 : cx + R0 + 12 + lw;
      const free = y => y >= top && y <= bot && !boxes.some(q => x0 < q[2] + 6 && x1 > q[0] - 6 && y - R0 < q[3] + 6 && y + R0 > q[1] - 6);
      const want = y0 + k * step + (sd === 'r' && W < 560 ? step / 2 : 0); let y = want;      // a narrow screen: the two sides sit at different heights, so their names never meet in the middle
      if (!free(y)) { for (let dy = 8; dy < H; dy += 8) { if (free(want + dy)) { y = want + dy; break; } if (free(want - dy)) { y = want - dy; break; } } }
      boxes.push([x0, y - R0, x1, y + R0]); b.style.transform = `translate(${cx}px,${y.toFixed(1)}px)`; }); });
  const aim = joyOn && !walking ? aimLink() : -1;           // with the joystick on: the doorway that "forward" leads to is lit
  navBtns.forEach(b => { const on = b.dataset.i != null && +b.dataset.i === aim; if (on) { if (!b.dataset.aim) b.dataset.aim = 1; } else if (b.dataset.aim) delete b.dataset.aim; });
}
/* Where a room lies, seen from another room of the same home. Next door: on its doorway. Further away: toward the room itself,
   from the numbered points on the picture of the home, turned to agree with this room's own doorways. */
const spotOf = k => R.spots.find(s => s.room === k);
const brg = (a, b) => { const p = spotOf(a), q = spotOf(b); return Math.atan2((q.x - p.x) * 16 / 9, -(q.y - p.y) * 1.6) / DEG; };      // degrees on the picture (seen from above at a slant, so depth is stretched back)
const cmean = arr => { let sx = 0, sy = 0; arr.forEach(d => { sx += Math.cos(d * DEG); sy += Math.sin(d * DEG); }); return { m: Math.atan2(sy, sx) / DEG, r: Math.hypot(sx, sy) / Math.max(1, arr.length) }; };
let turnSign = null;
function signOf() {                                // does turning right in the rooms go clockwise or the other way round on the picture of this home
  if (turnSign && turnSign.R === R) return turnSign.s; let best = 1, br = -1;
  for (const sg of [1, -1]) { let tot = 0, n = 0;
    R.spots.forEach(sp => { const L = ((P.rooms[sp.room] || {}).links || []).filter(l => spotOf(l.to)); if (L.length < 2) return; tot += cmean(L.map(l => l.x * 360 - sg * brg(sp.room, l.to))).r * L.length; n += L.length; });
    const r = n ? tot / n : 0; if (r > br) { br = r; best = sg; } }
  turnSign = { R, s: best }; return best;
}
function placeOf(key, to) {
  const L = (P.rooms[key] || {}).links || [], l = L.find(l => l.to === to); if (l) return { x: l.x, y: l.y == null ? -15 : l.y };
  const K = L.filter(l => spotOf(l.to)); if (!K.length || !spotOf(key) || !spotOf(to)) return null;
  const sg = signOf(), off = cmean(K.map(l => l.x * 360 - sg * brg(key, l.to))).m;
  return { x: ((((off + sg * brg(key, to)) / 360) % 1) + 1) % 1, y: -20 };      // a little lower than a doorway: it reads as the way to go, not a way through the wall
}
Pano.onDraw(() => { dial(); marks(); });
if (self.ResizeObserver) { const ro = new ResizeObserver(() => { mapB = 0; }); ro.observe(rmView); ro.observe($('#rmMap')); } else addEventListener('resize', () => { mapB = 0; });
function roomTitle(key) {
  const rm = P.rooms[key], r = res(S.level), n = R.spots.findIndex(s => s.room === key) + 1;
  $('#rmEyebrow').textContent = `${r.id} · ${S.level === TOP ? 'Penthouse' : 'Level ' + S.level} · Room ${String(n).padStart(2, '0')}`;
  $('#rmName').textContent = rm.name; $('#rmSub').textContent = rm.sub;
}
function headTo(to, secs) {                       // setting off: the name below fades over to the room we are going to, and the point on the small map glides there
  const foot = $('.rmFoot'); foot.classList.add('swap'); setTimeout(() => { roomTitle(to); foot.classList.remove('swap'); }, 190);
  const m = $('#rmMap'), me = $('.me', m), b = $(`.dots button[data-room="${to}"]`, m);
  if (me && b) { me.style.setProperty('--mv', (secs || 2.6) + 's'); me.dataset.room = to; me.style.left = b.style.left; me.style.top = b.style.top; }
}
function roomText(key) {
  const rm = P.rooms[key];
  S.room = key; S.log.rooms[key] = (S.log.rooms[key] || 0) + 1; save();
  if (!trip) roomTitle(key);
  const links = rm.links || [], tiers = roomTiers(), pre = [], tap = TOUCH ? 'Tap to walk' : 'Click to walk';
  links.forEach(l => { const wk = walkOf(key, l.to), fo = wk && filmOf(wk); pre.push([fo ? fo.name : null, !!(fo && fo.rev), l.to]); });
  walkEl.innerHTML = R.spots.map(s => s.room).filter(r => r !== key && P.rooms[r]).map(to => { const at = placeOf(key, to); if (!at) return '';
    const li = links.findIndex(l => l.to === to);
    return `<button class="go" data-to="${to}" data-x="${at.x.toFixed(4)}" data-y="${at.y}"${li >= 0 ? ` data-i="${li}"` : ''} style="display:none" aria-label="Walk to ${P.rooms[to].name}"><i></i><span>${P.rooms[to].name}</span><em>${tap}</em></button>`; }).join('');
  navBtns = [];
  const bk = $('#rmBack'), prev = hist[hist.length - 1];      // the way back to the room before, for a tap made by mistake
  bk.hidden = !prev; if (prev) $('span', bk).textContent = 'Back · ' + P.rooms[prev].name;
  miniMap(key); prewalk(key, pre, tiers);
}
/* The way to each next room (its filmed walk, then its picture) is fetched one room at a time, and only once this room's own picture is in:
   nothing the visitor is looking at waits behind them, and a door that is tapped early shares the line with one download at most. */
let preTok = 0;
async function prewalk(key, list, tiers) {
  const tok = ++preTok, stale = () => tok !== preTok || S.room !== key, f = list.find(x => x[0]);
  await Promise.race([Promise.all([Pano.sharp(key), f ? clip(f[0], f[1], tiers) : 0]), wait(4500)]);      // the first way out arrives beside this room's sharper picture: a door tapped early is ready
  for (const [name, back, to] of list) { if (stale()) return; if (name) await clip(name, back, tiers); if (stale()) return; if (Pano.ok) await Pano.ready(to); }
}
/* the small map in the corner: the whole home, where you stand, and a tap on any room walks the camera there */
function miniMap(key) {
  const m = $('#rmMap'), im = $('img', m), pl = R.plan || [0, 0, 100, 100], w = pl[2] - pl[0], h = pl[3] - pl[1], u = homeKey || R.dayS || R.day;      // the picture of the home already on screen
  if (im.getAttribute('src') !== u) im.src = u;
  im.style.cssText = `width:${10000 / w}%;height:${10000 / h}%;left:${-pl[0] / w * 100}%;top:${-pl[1] / h * 100}%`;
  m.style.aspectRatio = `${w * R.w} / ${h * R.h}`;
  $('.dots', m).innerHTML = R.spots.map(p => `<button data-room="${p.room}"${p.room === key ? ' class="here" aria-current="true"' : ''} style="left:${(p.x - pl[0]) / w * 100}%;top:${(p.y - pl[1]) / h * 100}%" aria-label="${p.room === key ? 'You are in' : 'Walk to'} ${P.rooms[p.room].name}" title="${P.rooms[p.room].name}"></button>`).join('');
  let me = $('.me', m); if (!me) { me = document.createElement('i'); me.className = 'me'; m.appendChild(me); }
  const sp = R.spots.find(p => p.room === key);
  if (sp && me.dataset.room !== key) { me.style.setProperty('--mv', '0s'); me.dataset.room = key; me.style.left = (sp.x - pl[0]) / w * 100 + '%'; me.style.top = (sp.y - pl[1]) / h * 100 + '%'; }
}
function pathTo(a, b) {                    // the rooms to walk through from a to b, along the filmed walks
  const W = P.walks || [], prev = { [a]: null }, q = [a];
  while (q.length) { const x = q.shift(); if (x === b) break; for (const w of W) { const y = w.from === x ? w.to : w.to === x ? w.from : null; if (y && !(y in prev)) { prev[y] = x; q.push(y); } } }
  if (!(b in prev)) return [b]; const p = []; for (let x = b; x !== a; x = prev[x]) p.unshift(x); return p;
}
async function travel(to) { if (walking || !S.room || to === S.room || !P.rooms[to]) return; const p = pathTo(S.room, to); pace = p.length >= 3 ? 1.5 : p.length === 2 ? 1.25 : 1;
  let a = S.room; for (const b of p) { const wk = walkOf(a, b); if (wk) { const fo = filmOf(wk); clip(fo.name, fo.rev, roomTiers()); } a = b; }
  trip = p.length > 1; if (trip) headTo(to, p.length * 2.1);
  try { for (let i = 0; i < p.length; i++) await goRoom(p[i], i < p.length - 1); } finally { pace = 1; trip = false; } }
function flat(key) { rmView.classList.add('flat'); $('#rmFlat').src = P.rooms[key].photo; }        // no 3D drawing on this device: a still photo instead
/* A filmed walk: a real camera move between two rooms. It starts on exactly what the viewer shows when it faces the way out,
   and ends on exactly what the viewer shows in the next room, so there is no cut. The way back is the same film played backwards. */
const walkOf = (a, b) => { const W = P.walks || []; let w = W.find(w => w.from === a && w.to === b); if (w) return { w, back: false };
  w = W.find(w => w.from === b && w.to === a); return w ? { w, back: true } : null; };
const slowNet = () => { const c = navigator.connection; return !!(c && (c.saveData || (c.downlink && c.downlink < 4))); };
const roomTiers = () => [''];      // one film per walk on every screen: the framed room view is never a tall narrow slice
const film = $('#rmFly'); let pace = 1;       // a walk through several rooms in a row is played faster; a single walk is played at the calm pace it was filmed at
/* which film, which way round, and the two views it joins. A walk back has its own film, shot walking forward, when there is one (ret); otherwise the walk there is played backwards */
const filmOf = wk => { const { w, back } = wk, fwd = back && w.ret; return { name: fwd ? w.ret : w.clip, rev: back && !fwd, from: lon(back ? (fwd ? w.ra : w.b) : w.a), land: lon(back ? (fwd ? w.rb : w.a) : w.b) }; };
async function filmed(to, wk, more) {
  const f = filmOf(wk); let url = null;
  const got = clip(f.name, f.rev, roomTiers()).then(u => (url = u));
  const rate = pace > 1 ? 1 : .5;
  const prep = got.then(async u => { if (!u) return false;      // the film is made ready while the camera turns (loaded, its first frame already on the glass, unseen), so the walk starts the moment the turn ends
    if (film.dataset.u !== u) { film.dataset.u = u; film.src = u; } else { try { film.currentTime = 0; } catch (e) {} }
    if (film.readyState < 2) await new Promise(r => { const ok = () => r(); film.addEventListener('loadeddata', ok, { once: true }); setTimeout(() => { film.removeEventListener('loadeddata', ok); r(); }, 3000); });
    if (film.readyState < 2) return false;
    rmView.classList.add('filmwarm'); film.defaultPlaybackRate = film.playbackRate = rate;
    try { await film.play(); await new Promise(r => film.requestVideoFrameCallback ? film.requestVideoFrameCallback(() => r()) : setTimeout(r, 40)); film.pause(); } catch (e) { rmView.classList.remove('filmwarm'); return false; }
    return true; });
  await Promise.all([Pano.face(f.from, pace > 1), Pano.ready(to), Promise.race([prep, wait(300)])]);
  if (!url) { rmView.classList.add('fetching'); await Promise.race([got, wait(9000)]); rmView.classList.remove('fetching'); }   // still arriving: wait for it rather than change room any other way
  if (!url || !(await prep)) { rmView.classList.remove('filmwarm'); return false; }
  filming = true; rmView.classList.add('film');                  // no fade in: the film starts on the view itself (its first frame is this room's own picture)
  try { await film.play(); } catch (e) { rmView.classList.remove('film', 'filmwarm'); return false; }
  { const o = filmOf({ w: wk.w, back: !wk.back }); clip(o.name, o.rev, roomTiers()); }        // the film of the way back through this door is fetched during the walk, so "Back" answers at once
  await new Promise(r => { let n = 0, done = false; const ok = () => { if (!done) { done = true; r(); } }, tick = () => { if (++n >= 4) ok(); else film.requestVideoFrameCallback(tick); };       // the film has really painted several frames over the view
    if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(tick); else setTimeout(ok, 300); setTimeout(ok, 900); });
  await wait(160);
  await Pano.show(to, f.land, true);                             // only now, unseen underneath, the viewer changes to the next room
  const bigP = more ? null : Pano.fetchBig(to);                  // and that room's full-size picture is fetched and decoded while we walk
  await new Promise(r => { film.onended = r; setTimeout(r, ((film.duration || 2.1) - film.currentTime) * 1000 / rate + 2600); });
  if (!more) {                                                   // the film now stands on its last frame, which is the next room's own picture: behind it the full-size picture goes on, unseen
    const box = await Promise.race([bigP, wait(420).then(() => null)]); Pano.settle(to, box); await frame(); await frame(); }
  rmView.classList.add('filmout'); await wait(200); rmView.classList.remove('film', 'filmout', 'filmwarm'); film.onended = null; film.pause();                 // left loaded and unseen: taking a film apart at this moment cost a frame
  Pano.rest();
  return true;
}
async function goRoom(to, more) {            // more: another walk follows at once, so the buttons stay away
  if (walking || !P.rooms[to] || to === S.room) return; walking = true; rmView.classList.add('walking'); $('#rmHint').classList.add('off'); buzz(8);
  if (!walked) { walked = true; rmView.classList.remove('fresh'); }
  if (!trip) headTo(to);
  const wk = Pano.ok && S.room && walkOf(S.room, to);
  if (!(wk && await filmed(to, wk, more))) {                           // no film for this pair, or it could not be fetched: a short dip to dark, never two rooms blended
    filming = true; rmView.classList.add('dip'); await wait(190);
    if (!(Pano.ok && await Pano.show(to))) flat(to);
    rmView.classList.remove('dip');
  }
  roomText(to);
  filming = false; walking = false; if (!more) rmView.classList.remove('walking'); Pano.draw();
}
async function openRoom(key, from) {
  if (S.modal) return; S.modal = 'room'; roomEl.hidden = false; rmView.classList.remove('flat'); rmView.classList.toggle('fresh', !walked); hist = []; unprime(); Pano.stash([]); roomText(key);
  const c = $('.rmCard'), pr = roomEl.getBoundingClientRect(), fr = (from || roomEl).getBoundingClientRect();      // the card grows out of the point that was tapped
  c.style.transformOrigin = `${fr.left + fr.width / 2 - pr.left - c.offsetLeft}px ${fr.top + fr.height / 2 - pr.top - c.offsetTop}px`;
  rmView.style.setProperty('--ph', `url("${P.rooms[key].card || P.rooms[key].photo}")`); rmView.classList.add('ph', 'loading');      // never a black frame
  const shown = Pano.show(key).then(ok => { if (!ok) flat(key); else Pano.arrive(); });
  shown.then(() => { rmView.classList.remove('loading'); setTimeout(() => rmView.classList.remove('ph'), 280); Pano.drift(true); });
  await Promise.race([shown, wait(70)]);            // the card opens at once; a room whose picture is still on its way shows softly first
  await frame(); await frame(); roomEl.classList.add('on'); buzz(8);
  await shown;
  $('#rmHint').classList.remove('off'); setTimeout(() => { if (walked) $('#rmHint').classList.add('off'); }, 4200);
  $('#rmX').focus({ preventScroll: true });
}
async function closeModal() {
  const id = S.modal; if (!id) return; const el = $('#' + id);
  el.classList.remove('on'); await wait(260); el.hidden = true; S.modal = null;
  if (id === 'room') { Pano.stop(); S.room = null; preTok++; rmView.classList.remove('ph', 'loading'); if (S.screen === 'res') settleHome(); }
}
function stepRoom(k) { const order = R.spots.map(s => s.room), i = order.indexOf(S.room); goRoom(order[(i + k + order.length) % order.length], null); }
$('#rmX').addEventListener('click', closeModal);
$('#rmPrev').addEventListener('click', () => stepRoom(-1)); $('#rmNext').addEventListener('click', () => stepRoom(1));
const moveTo = to => { if (walking || !S.room || to === S.room || !P.rooms[to]) return; hist.push(S.room); if (hist.length > 20) hist.shift(); travel(to); };
walkEl.addEventListener('click', e => { const b = e.target.closest('.go'); if (b && !walking) { b.dataset.picked = 1; moveTo(b.dataset.to); } });
$('#rmBack').addEventListener('click', () => { if (walking || !hist.length) return; const to = hist.pop(); travel(to); });
/* The joystick (off until it is switched on): sideways turns the view, forward walks to the doorway you face, back walks the way you came. */
const joyT = $('#rmJoyT'), joyEl = $('#rmJoy'), joyK = $('i', joyEl), jkeys = {}; let jv = { x: 0, y: 0 }, jraf = 0, jheld = 0, jdown = false, jt = 0;
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function aimLink() { const links = (P.rooms[S.room] || {}).links || []; let best = -1, bd = 35 * DEG;
  links.forEach((l, i) => { const d = Math.abs(angd(lon(l.x), Pano.cam.yaw)); if (d < bd) { bd = d; best = i; } }); return best; }
function joyLoop() {
  jraf = 0; if (!joyOn || S.modal !== 'room') return; const now = performance.now(), dt = Math.min(50, jt ? now - jt : 16); jt = now;
  const x = jv.x || ((jkeys.r ? 1 : 0) - (jkeys.l ? 1 : 0)), y = jv.y || ((jkeys.d ? 1 : 0) - (jkeys.u ? 1 : 0));
  if (!walking && Pano.ok && S.room) {
    if (Math.abs(x) > .18) Pano.turn(Math.sign(x) * Math.pow((Math.abs(x) - .18) / .82, 1.4) * 1.05e-3 * dt, 0);
    if (Math.abs(y) > .6 && Math.abs(x) < .55) { jheld += dt;
      if (jheld > 220) { jheld = -350; const links = P.rooms[S.room].links || [], i = y < 0 ? aimLink() : links.findIndex(l => { const w = walkOf(S.room, l.to); return w && w.back; }); if (i >= 0) goRoom(links[i].to); } }
    else if (jheld > 0) jheld = 0;
  }
  if (jdown || Object.keys(jkeys).length) jraf = requestAnimationFrame(joyLoop); else jt = 0;
}
const joyGo = () => { if (!jraf) jraf = requestAnimationFrame(joyLoop); };
const jset = e => { const r = joyEl.getBoundingClientRect(), R0 = r.width / 2, m = R0 - 22; let dx = e.clientX - r.left - R0, dy = e.clientY - r.top - R0; const k = Math.min(1, m / (Math.hypot(dx, dy) || 1)); dx *= k; dy *= k;
  joyK.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; jv = { x: dx / m, y: dy / m }; };
const jend = () => { jdown = false; jv = { x: 0, y: 0 }; jheld = 0; joyK.style.transform = ''; joyEl.classList.remove('on'); };
joyEl.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); jdown = true; try { joyEl.setPointerCapture(e.pointerId); } catch (x) {} joyEl.classList.add('on'); jset(e); joyGo(); });
joyEl.addEventListener('pointermove', e => { if (jdown) jset(e); });
joyEl.addEventListener('pointerup', jend); joyEl.addEventListener('pointercancel', jend);
joyT.addEventListener('click', () => { joyOn = !joyOn; joyT.setAttribute('aria-pressed', joyOn); joyEl.hidden = !joyOn; rmView.classList.toggle('joyon', joyOn); jend();
  if (joyOn) { const hint = $('#rmHint'); hint.classList.remove('off'); setTimeout(() => hint.classList.add('off'), 5200); } Pano.draw(); });
const JK = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
document.addEventListener('keydown', e => { const k = JK[e.key]; if (!k || !joyOn || S.modal !== 'room') return; e.preventDefault(); jkeys[k] = 1; joyGo(); });
document.addEventListener('keyup', e => { const k = JK[e.key]; if (k) { delete jkeys[k]; if (k === 'u' || k === 'd') jheld = 0; } });
/* The guided tour: every room of the home in turn, a slow look round in each. Any touch on the view stops it. */
const tourT = $('#rmTour'); let touring = false, tourTok = 0;
function stopTour() { if (!touring) return; touring = false; tourTok++; tourT.setAttribute('aria-pressed', false); rmView.classList.remove('touring'); }
async function tour() {
  if (touring) return stopTour(); if (walking || !S.room) return;
  touring = true; const tok = ++tourTok, live = () => tok === tourTok && S.modal === 'room'; tourT.setAttribute('aria-pressed', true); rmView.classList.add('touring');
  const hint = $('#rmHint'); hint.classList.remove('off'); setTimeout(() => hint.classList.add('off'), 4200);
  const order = R.spots.map(s => s.room), at = Math.max(0, order.indexOf(S.room)), seq = order.slice(at + 1).concat(order.slice(0, at));
  const look = async ms => { const t0 = performance.now(); let last = t0; while (performance.now() - t0 < ms) { await frame(); if (!live()) return false; const now = performance.now(); if (!walking && Pano.ok) Pano.turn(2.6e-4 * Math.min(50, now - last), 0); last = now; } return true; };
  if (await look(3600)) for (const r of seq) { if (!live()) break; await travel(r); if (!live()) break; await wait(350); if (!(await look(4200))) break; }
  if (tok === tourTok) stopTour();
}
tourT.addEventListener('click', tour);
rmView.addEventListener('pointerdown', e => { if (touring && !e.target.closest('#rmTour')) stopTour(); }, true);
$('#rmMap').addEventListener('click', e => { const b = e.target.closest('button'); if (b) moveTo(b.dataset.room); });

/* drag to look around (one finger or the mouse), pinch or wheel to come closer */
const pts = new Map(); let pinch = 0;
rmView.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || walking) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); rmView.setPointerCapture(e.pointerId);
  Pano.vel = { yaw: 0, pitch: 0 }; rmView.classList.add('drag'); if (walked) $('#rmHint').classList.add('off');
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
rmView.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || walking) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) Pano.zoom(pinch / d); pinch = d; return; }
  const k = Pano.cam.fov / rmView.clientHeight;                       // the picture follows the finger exactly
  Pano.turn(-dx * k, dy * k); Pano.vel = { yaw: -dx * k * .75, pitch: dy * k * .75 };
});
const endDrag = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (!pts.size) { rmView.classList.remove('drag'); if (!walking) Pano.glide(); } };
rmView.addEventListener('pointerup', endDrag); rmView.addEventListener('pointercancel', endDrag);
rmView.addEventListener('wheel', e => { e.preventDefault(); if (!walking) Pano.zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
addEventListener('resize', () => { if (S.modal === 'room' && !walking) Pano.refit(); });

/* ================= enquiry, compare, developers ================= */
async function openModal(id) {
  if (S.modal === id) return; if (S.modal) await closeModal();
  S.modal = id; const el = $('#' + id); el.hidden = false;
  if (id === 'lead') fillLead(); if (id === 'cmp') fillCmp(); if (id === 'dev') fillDev();
  await frame(); await frame(); el.classList.add('on');
  const f = el.querySelector('input,button.x'); f && f.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openModal(o.dataset.open); return; }
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) closeModal();
});
$('#brand').addEventListener('click', () => go('views'));
function fillLead() {
  const l = S.screen === 'res' ? S.level : (S.screen === 'tower' ? (S.level && res(S.level).byAppointment ? S.level : S.pick) : null), r = l && res(l);
  $('#ldCtx').textContent = r && r.status === 'sold' ? `Residence ${r.id} is sold. Your enquiry is about similar residences in ${P.name}.` : r ? `Your enquiry is about ${r.id === 'PH' ? 'the Penthouse' : 'Residence ' + r.id} · ${l === TOP ? 'Level 25' : 'Level ' + l} · ${specs(r)}` : `A general enquiry about ${P.name}`;
  $('#ldNote').className = 'note'; $('#ldNote').textContent = 'Sample project. Nothing is sent from this page.';
}
$('#ldForm').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (!f.name.value.trim() || !f.phone.value.trim()) { $('#ldNote').className = 'note'; $('#ldNote').textContent = 'Please add a name and a phone number.'; return; }
  S.log.lead = true; save(); f.reset(); $('#ldNote').className = 'note ok'; $('#ldNote').textContent = 'Thank you. This is a sample project, so nothing was sent.';
});
function toggleCompare(l) {
  if (!l) return; const i = S.compare.indexOf(l);
  if (i >= 0) S.compare.splice(i, 1); else { if (S.compare.length >= 3) S.compare.shift(); S.compare.push(l); }
  save(); badge();
}
function badge() { const n = $('#cmpN'); n.hidden = !S.compare.length; n.textContent = S.compare.length; }
function fillCmp() {
  const rs = S.compare.map(res).filter(Boolean);
  if (!rs.length) { $('#cmBody').innerHTML = '<p class="empty">Nothing to compare yet. Open a residence and choose “Add to compare”.</p>'; return; }
  const row = (h, f) => `<tr><th>${h}</th>${rs.map(r => `<td>${f(r)}</td>`).join('')}</tr>`;
  $('#cmBody').innerHTML = `<table class="cmp"><thead><tr><th></th>${rs.map(r => `<td>${r.id}<small>Level ${r.level} · ${coll(r.level)}</small></td>`).join('')}</tr></thead><tbody>` +
    row('Bedrooms', r => r.beds) + row('Interior', r => r.sqm + ' m²') + row('Terrace', r => r.terrace + ' m²') + row('Facing', r => r.facing) +
    row('Status', r => `<span class="st ${r.status}"><i></i>${stLabel(r)}</span>`) + row('Price', price) +
    row('', r => `<button class="pill ghost" data-rm="${r.level}">Remove</button>`) + '</tbody></table>';
}
$('#cmBody').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { toggleCompare(+b.dataset.rm); fillCmp(); if (S.screen === 'res') fillRes(); } });
function fillDev() {
  const rnd = n => { const x = Math.sin(n * 91.7) * 10000; return x - Math.floor(x); };
  const sample = P.residences.filter(r => r.status !== 'sold').map(r => ({ r, v: Math.round(40 + rnd(r.level) * 260 + r.level * 6) })).sort((a, b) => b.v - a.v).slice(0, 8), max = sample[0].v;
  const fl = Object.entries(S.log.floors).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([l, n]) => `${res(+l).id} (${n})`).join(', ') || 'none yet';
  const en = S.log.entered.map(l => res(l).id).join(', ') || 'none yet';
  const rm = Object.entries(S.log.rooms).map(([k, n]) => `${P.rooms[k].name} (${n})`).join(', ') || 'none yet';
  const cm = S.compare.map(l => res(l).id).join(', ') || 'none yet';
  $('#dvBody').innerHTML = `<div class="dvGrid"><div>
    <section><h4>Most viewed residences <em>Sample data</em></h4><div class="bars">${sample.map(s => `<div><span>${s.r.id}</span><i style="width:${s.v / max * 100}%"></i><span>${s.v}</span></div>`).join('')}</div></section>
    <section><h4>Add it to your project page</h4><pre class="code">&lt;script src="https://your-domain/ora/embed.js" data-project="ora"&gt;&lt;/script&gt;</pre>
    <p class="note">One line on your existing project page. <a href="embed.html" target="_blank" rel="noopener">See it inside a sample page</a>. The loader file is part of a live setup and is not included in this sample.</p></section>
  </div><div>
    <section><h4>What this visitor did <em>Live, this session</em></h4><div class="dvList">
      <div>Floors looked at: <b>${fl}</b></div><div>Residences opened: <b>${en}</b></div><div>Rooms opened: <b>${rm}</b></div><div>In compare: <b>${cm}</b></div><div>Enquiry form sent: <b>${S.log.lead ? 'yes (sample, not delivered)' : 'no'}</b></div></div>
      <p class="note">This is the context a sales rep would get with the enquiry. Here it only lives in this browser tab.</p></section>
    <section><h4>Planned for a live project</h4><div class="dvList"><div>Enquiries delivered to your CRM with the residence attached</div><div>Prices and availability updated from one sheet</div><div>Interest by floor and residence, week by week</div></div>
      <p class="note"><b>Not connected in this sample.</b></p></section>
  </div></div>`;
}

/* five quick taps on the name, on the opening screen: what this device was given (for support) */
let dgN = 0, dgT = 0;
$('#brand').addEventListener('click', () => { const now = performance.now(); dgN = now - dgT < 650 ? dgN + 1 : 1; dgT = now; if (dgN < 5) return; dgN = 0;
  const c = navigator.connection || {}, v = document.createElement('video'); let mx = 'none'; try { const g = document.createElement('canvas').getContext('webgl'); if (g) mx = g.getParameter(g.MAX_TEXTURE_SIZE); } catch (e) {}
  let el = $('#diag'); if (!el) { el = document.createElement('pre'); el.id = 'diag'; el.addEventListener('click', () => el.remove()); B.append(el); }
  el.textContent = [`Ora v21 · ${innerWidth}×${innerHeight} @${(devicePixelRatio || 1).toFixed(2)} · screen ${screen.width}×${screen.height}`,
    `touch ${TOUCH} · upright ${tallNow()} · lite ${LITE} · tall clips ${usesP()} (${flyTiers().join(' ') || 'full'})`,
    `hevc ${v.canPlayType('video/mp4; codecs="hvc1.1.6.L153.B0"') || 'no'} · gl ${mx} · memory ${navigator.deviceMemory || '?'}`,
    `line ${c.effectiveType || '?'} ${c.downlink || '?'}Mb${c.saveData ? ' save-data' : ''}`, 'clips: ' + (DG.clips.join(' | ') || 'none yet'), navigator.userAgent.slice(0, 120), '(tap to close)'].join('\n'); });

/* ================= keys ================= */
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (S.modal) return closeModal(); if (!fsMenu.hidden) return menu(false); if (S.screen === 'res') return go('tower'); if (S.screen === 'tower') return go('views'); }
  if (S.modal === 'room') { if (walking) return; const k = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .09], ArrowDown: [0, -.09] }[e.key]; if (k) { e.preventDefault(); Pano.turn(k[0], k[1]); } return; }
  if (S.modal || S.busy) return;
  if (S.screen === 'tower' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); pick(clamp((S.pick || 14) + (e.key === 'ArrowUp' ? 1 : -1), 1, TOP), true); towSee(S.pick); }
  if (S.screen === 'tower' && e.key === 'Enter' && S.pick && !e.target.closest('button')) enter(S.pick);
});

/* ================= start ================= */
badge(); setTod(0);
const q = new URLSearchParams(location.search);
loadView(0); setView(0);
(views[0].img.decode ? views[0].img.decode().catch(() => {}) : Promise.resolve()).then(async () => {
  layout(); B.classList.remove('booting');
  setTimeout(async () => {
    P.views.forEach((_, i) => loadView(i)); setTower();
    if (REDUCED) return;
    const F = P.flights, b0 = band(14);                      // the way in first; each group of floors brings its own flight when one of its floors is chosen
    if (F.toTower) { const u = await clip(F.toTower); if (S.screen === 'views') prime(u); }
    if (b0 && b0.clip) { await clip(b0.clip); new Image().src = pic(homeOf(14), 'day'); }
    if (F.toTower) await clip(F.toTower, true);
    if (!TOUCH) prefetchFlights();                         // a computer on a good line: every floor's flight, while the opening picture is on screen
  }, 600);
  const s = q.get('s'), l = +q.get('level');
  if (s === 'tower' || s === 'res') { await go('tower'); if (s === 'res') { enter(res(l) ? l : 14); if (q.get('tod')) setTod(+q.get('tod')); const rk = q.get('room'); if (rk && P.rooms[rk]) { while (S.busy) await wait(80); openRoom(rk, $(`.spot[data-room="${rk}"]`)); } } }
});
window.ORA = { version: 33, DG, S, go, setView, setTod, layout, Pano, goRoom, openRoom, enter, changeFloor, travel, tier: () => ({ p: usesP(), tiers: flyTiers(), of: TIEROF }), get touring() { return touring; } };
})();
