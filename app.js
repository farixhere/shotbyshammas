const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const studio = new URLSearchParams(location.search).has('studio');

let data = { instagram: 'shotbyshammas', email: 'shaammmaaass@gmail.com', reels: [], photos: [] };
try {
  const r = await fetch('content.json', { cache: 'no-store' });
  if (r.ok) data = { ...data, ...(await r.json()) };
} catch { console.warn('content.json did not load. Serve the folder over http, not file://'); }

const code = (url) => url.match(/\/(?:reel|reels|p)\/([\w-]+)/)?.[1];
let autoReels = [];
/* Instagram reels first (newest), saved covers and titles win over Instagram's */
const reels = () => {
  const saved = new Map(data.reels.map((r) => [code(r.url), r]));
  const fresh = autoReels.filter((r) => !saved.has(code(r.url)));
  const merged = data.reels.map((r) => ({ ...r, cover: r.cover || autoReels.find((a) => code(a.url) === code(r.url))?.cover || '' }));
  return [...fresh, ...merged];
};

/* ---------- timeline ---------- */
const track = $('#track'), videos = $('#videos'), pin = $('.pin');
let travel = 0, shown = 0;
function drawReels() {
  track.replaceChildren(...reels().map((r) => {
    const a = el('a', { className: 'clip', href: r.url, target: '_blank', rel: 'noopener' });
    if (r.cover) a.append(el('img', { src: r.cover, alt: '', loading: 'lazy', onerror() { this.remove(); } }));
    a.append(el('span', {}, r.title, el('small', { textContent: 'Watch on Instagram' })));
    a.addEventListener('focus', () => {
      const to = videos.offsetTop + travel * [...track.children].indexOf(a) / Math.max(1, track.children.length - 1);
      if (a.matches(':focus-visible')) scrollTo({ top: to });
    });
    return a;
  }));
  measure();
}
function measure() {
  const c = track.children;
  travel = c.length > 1 ? c[c.length - 1].offsetLeft - c[0].offsetLeft : 0;
  videos.style.height = `${travel + pin.offsetHeight}px`;
}
addEventListener('resize', measure);

let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const p = travel ? Math.min(1, Math.max(0, (scrollY - videos.offsetTop) / travel)) : 0;
  shown = still ? p : shown + (p - shown) * (1 - Math.exp(-9 * dt));
  const c = track.children;
  if (c.length) {
    const first = c[0].offsetLeft + c[0].offsetWidth / 2;
    track.style.transform = `translate3d(${innerWidth / 2 - first - shown * travel}px,0,0)`;
    const live = Math.round(shown * (c.length - 1));
    for (let i = 0; i < c.length; i++) c[i].classList.toggle('live', i === live);
  }
  $('#head').style.left = `${shown * 100}%`;
  const f = Math.round(shown * (c.length || 1) * 15 * 24), two = (n) => String(n).padStart(2, '0');
  $('#tc').textContent = `00:${two(Math.floor(f / 1440) % 60)}:${two(Math.floor(f / 24) % 60)}:${two(f % 24)}`;
  requestAnimationFrame(tick);
}

/* ---------- light table ---------- */
const table = $('#table'), view = $('#view');
let z = 1;
const rand = (a, b) => a + Math.random() * (b - a);
function place(p, i, n) {
  const cols = innerWidth < 760 ? 2 : 3, rows = Math.ceil(n / cols);
  p.style.left = `${((i % cols) + 0.5) / cols * 100 + rand(-4, 4)}%`;
  p.style.top = `${(Math.floor(i / cols) + 0.5) / rows * 100 + rand(-3, 3)}%`;
  p.style.rotate = `${rand(-9, 9)}deg`;
}
function drawPhotos() {
  const list = data.photos.length ? data.photos : Array.from({ length: 6 }, () => ({ title: 'coming soon', src: '' }));
  const rows = Math.ceil(list.length / (innerWidth < 760 ? 2 : 3));
  table.style.height = rows > 2 ? `${rows * (innerWidth < 760 ? 250 : 390)}px` : '';
  table.replaceChildren(...list.map((ph, i) => {
    const shot = el('div', { className: 'shot' }, ph.src ? el('img', { src: ph.src, alt: ph.title, loading: 'lazy' }) : '');
    const p = el('div', { className: 'print', tabIndex: 0, role: 'button' }, shot, el('p', { textContent: ph.title }));
    place(p, i, list.length);
    let start, moved = false;
    const open = () => {
      if (!ph.src) return;
      view.querySelector('img').src = ph.src; view.querySelector('img').alt = ph.title;
      view.querySelector('p').textContent = ph.title; view.showModal();
    };
    p.onpointerdown = (e) => {
      start = { x: e.clientX - p.offsetLeft, y: e.clientY - p.offsetTop, sx: e.clientX, sy: e.clientY };
      moved = false; p.setPointerCapture(e.pointerId); p.style.zIndex = ++z; p.classList.add('held');
    };
    p.onpointermove = (e) => {
      if (!start) return;
      if (Math.hypot(e.clientX - start.sx, e.clientY - start.sy) > 6) moved = true;
      p.style.left = `${Math.min(table.clientWidth, Math.max(0, e.clientX - start.x))}px`;
      p.style.top = `${Math.min(table.clientHeight, Math.max(0, e.clientY - start.y))}px`;
    };
    const drop = () => { start = null; p.classList.remove('held'); };
    p.onpointerup = () => { drop(); if (!moved) open(); };
    p.onpointercancel = drop;
    p.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    return p;
  }));
}
$('#shuffle').onclick = () => { const c = [...table.children]; c.sort(() => Math.random() - 0.5).forEach((p, i) => place(p, i, c.length)); };

/* ---------- contact ---------- */
function writeBrief() {
  const needs = [...document.querySelectorAll('#what input:checked')].map((i) => i.value);
  const who = $('#who').value.trim(), about = $('#about').value.trim();
  const body = `Hi Shammas,\n\nI'm ${who || '…'} and I'm looking for ${needs.join(' and ') || '…'}.\n\n${about}`;
  $('#mail').href = `mailto:${data.email}?subject=${encodeURIComponent(`Project: ${needs.join(', ') || 'hello'}`)}&body=${encodeURIComponent(body)}`;
}
$('.brief').addEventListener('input', writeBrief);
$('#mail span').textContent = data.email;
$('#insta span').textContent = `@${data.instagram}`;
$('#insta').href = `https://www.instagram.com/${data.instagram}/`;

/* ---------- studio (?studio): edits stay in this browser until downloaded ---------- */
async function shrink(file, max) {
  const img = await createImageBitmap(file), k = Math.min(1, max / Math.max(img.width, img.height));
  const c = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}
function drawStudio() {
  $('#covers').replaceChildren(...data.reels.map((r, i) => {
    const input = el('input', { type: 'file', accept: 'image/*', hidden: true });
    input.onchange = async () => { if (!input.files[0]) return; r.cover = await shrink(input.files[0], 900); drawReels(); drawStudio(); };
    const remove = el('button', { textContent: 'Remove', onclick() { data.reels.splice(i, 1); drawReels(); drawStudio(); } });
    return el('li', {}, el('span', { textContent: r.title }), el('label', { className: 'pill' }, r.cover ? 'Change cover' : 'Add cover', input), remove);
  }));
}
if (studio) {
  $('#studio').hidden = false;
  $('#addReel').onsubmit = (e) => {
    e.preventDefault();
    const url = $('#reelUrl').value.trim();
    if (!code(url) || data.reels.some((r) => code(r.url) === code(url))) return alert('That is not a new Instagram reel link.');
    data.reels.unshift({ title: `Reel ${String(data.reels.length + 1).padStart(2, '0')}`, url, cover: '' });
    e.target.reset(); drawReels(); drawStudio();
  };
  $('#addPhoto').onchange = async (e) => {
    for (const f of e.target.files) data.photos.push({ title: f.name.replace(/\.\w+$/, ''), src: await shrink(f, 1600) });
    e.target.value = ''; drawPhotos();
  };
  $('#save').onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    el('a', { href: url, download: 'content.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  drawStudio();
}

drawReels(); drawPhotos(); writeBrief();
document.fonts?.ready.then(measure);
requestAnimationFrame(tick);
fetch('api/reels').then((r) => (r.ok ? r.json() : null)).then((j) => {
  if (j?.reels?.length) { autoReels = j.reels; drawReels(); }
}).catch(() => {});
