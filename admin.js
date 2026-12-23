// Admin for shotbyshammas. Publishes content.json and images as one GitHub commit.
const REPO = 'farixhere/shotbyshammas';
const BRANCH = 'main';
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

let token = '', data = null, saved = [], dirty = false;

async function gh(path, options = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...options,
    cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
  });
  if (r.ok) return r.json();
  const why = { 401: 'The key is wrong or expired.', 403: 'The key is not allowed to do this. Give it Contents: Read and write.', 404: 'The key cannot see this repository.', 422: 'The site changed while you were editing. Reload this page and try again.' };
  throw new Error(why[r.status] || `GitHub replied ${r.status}.`);
}
const say = (text, bad = false) => { const s = $('#status'); s.textContent = text; s.classList.toggle('bad', bad); };
const touch = () => { dirty = true; say('Unpublished changes'); };
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

const reelCode = (url) => {
  try {
    const u = new URL(url);
    return /(^|\.)instagram\.com$/.test(u.hostname) ? u.pathname.match(/\/(?:reel|reels|p)\/([\w-]+)/)?.[1] : undefined;
  } catch { return undefined; }
};
const mediaPaths = () => [...data.reels.map((r) => r.cover), ...data.photos.map((p) => p.src)].filter((p) => p?.startsWith('media/'));
const preview = new Map(); // repo path -> data URL, for images not yet published

async function shrink(file, max) {
  const img = await createImageBitmap(file), k = Math.min(1, max / Math.max(img.width, img.height));
  const c = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const path = `media/${crypto.randomUUID()}.jpg`;
  preview.set(path, c.toDataURL('image/jpeg', 0.82));
  return path;
}

/* ---------- lists ---------- */
function move(list, i, by) {
  const j = i + by;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  touch(); draw();
}
function row(list, i, imageKey, max, extra) {
  const item = list[i];
  const src = item[imageKey] ? preview.get(item[imageKey]) || item[imageKey] : '';
  const thumb = src ? el('img', { src, alt: '' }) : el('div', { className: 'none', textContent: 'No image' });
  const title = el('input', { value: item.title, ariaLabel: 'Title', oninput() { item.title = this.value; touch(); } });
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true });
  file.onchange = async () => {
    if (!file.files[0]) return;
    try { item[imageKey] = await shrink(file.files[0], max); touch(); draw(); } catch { say('That file is not an image this browser can read.', true); }
  };
  const button = (textContent, onclick, label) => el('button', { type: 'button', textContent, onclick, ariaLabel: label || textContent });
  return el('li', {}, thumb, el('div', { className: 'meta' }, title, ...extra, el('div', { className: 'tools' },
    el('label', { className: 'btn' }, src ? 'Change image' : 'Add image', file),
    button('↑', () => move(list, i, -1), 'Move up'),
    button('↓', () => move(list, i, 1), 'Move down'),
    button('Remove', () => { if (confirm(`Remove ${item.title}?`)) { list.splice(i, 1); touch(); draw(); } }))));
}
function draw() {
  $('#reels').replaceChildren(...data.reels.map((r, i) => row(data.reels, i, 'cover', 1000,
    [el('a', { href: r.url, target: '_blank', rel: 'noopener', textContent: r.url })])));
  $('#photos').replaceChildren(...data.photos.map((_, i) => row(data.photos, i, 'src', 1800, [])));
  for (const input of document.querySelectorAll('[data-key]')) input.value = data[input.dataset.key] ?? '';
}

/* ---------- sign in ---------- */
$('#login').onsubmit = async (e) => {
  e.preventDefault();
  token = $('#key').value.trim();
  say('Checking the key…');
  try {
    const file = await gh(`/contents/content.json?ref=${BRANCH}`);
    const bytes = Uint8Array.from(atob(file.content.replace(/\n/g, '')), (c) => c.charCodeAt(0));
    data = { reels: [], photos: [], ...JSON.parse(new TextDecoder().decode(bytes)) };
    saved = mediaPaths();
    ($('#remember').checked ? localStorage : sessionStorage).setItem('sbs-key', token);
    $('#login').hidden = true; $('#editor').hidden = false;
    draw(); say('Ready');
  } catch (err) { say(err.message, true); }
};
$('#out').onclick = () => { localStorage.removeItem('sbs-key'); sessionStorage.removeItem('sbs-key'); location.reload(); };

/* ---------- editing ---------- */
document.addEventListener('input', (e) => { const k = e.target.dataset.key; if (k) { data[k] = e.target.value; touch(); } });
$('#addReel').onsubmit = (e) => {
  e.preventDefault();
  const url = $('#reelUrl').value.trim(), code = reelCode(url);
  if (!code) return say('Paste a link that looks like instagram.com/reel/…', true);
  if (data.reels.some((r) => reelCode(r.url) === code)) return say('That reel is already in the list.', true);
  data.reels.unshift({ title: 'New reel', url, cover: '' });
  e.target.reset(); touch(); draw();
};
$('#addPhoto').onchange = async (e) => {
  for (const f of e.target.files) {
    try { data.photos.push({ title: f.name.replace(/\.\w+$/, ''), src: await shrink(f, 1800) }); touch(); }
    catch { say(`Skipped ${f.name}: this browser cannot read it.`, true); }
  }
  e.target.value = ''; draw();
};

/* ---------- publish: one commit, so the site deploys once ---------- */
const post = (path, body, method = 'POST') => gh(path, { method, body: JSON.stringify(body) });
$('#publish').onclick = async () => {
  const button = $('#publish');
  data.instagram = (data.instagram || '').trim().replace(/^@/, '');
  data.email = (data.email || '').trim();
  if (!/^[\w.]{1,30}$/.test(data.instagram)) return say('Check the Instagram username.', true);
  if (!/^\S+@\S+\.\S+$/.test(data.email)) return say('Check the email address.', true);
  button.disabled = true; say('Publishing…');
  try {
    const head = (await gh(`/git/ref/heads/${BRANCH}`)).object.sha;
    const base = (await gh(`/git/commits/${head}`)).tree.sha;
    const used = mediaPaths(), tree = [];
    for (const path of used.filter((p) => preview.has(p))) {
      const blob = await post('/git/blobs', { content: preview.get(path).split(',')[1], encoding: 'base64' });
      tree.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    const gone = saved.filter((p) => !used.includes(p));
    if (gone.length) {
      const existing = new Set((await gh(`/git/trees/${base}?recursive=1`)).tree.map((f) => f.path));
      for (const path of gone.filter((p) => existing.has(p))) tree.push({ path, mode: '100644', type: 'blob', sha: null });
    }
    tree.push({ path: 'content.json', mode: '100644', type: 'blob', content: `${JSON.stringify(data, null, 2)}\n` });
    const next = await post('/git/trees', { base_tree: base, tree });
    const commit = await post('/git/commits', { message: 'Update site content from admin', tree: next.sha, parents: [head] });
    await post(`/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, 'PATCH');
    saved = used; dirty = false;
    say('Published. The live site updates once your host redeploys.');
  } catch (err) { say(err.message, true); }
  button.disabled = false;
};

const stored = localStorage.getItem('sbs-key') || sessionStorage.getItem('sbs-key');
if (stored) { $('#key').value = stored; $('#remember').checked = !!localStorage.getItem('sbs-key'); $('#login').requestSubmit(); }
