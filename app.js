const list = document.getElementById('list');
const statusLine = document.getElementById('status');
const search = document.getElementById('q');
let episodes = [];

const fold = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function row(ep, i, lead) {
  const li = document.createElement('li');
  if (lead) li.className = 'lead';
  const a = document.createElement('a');
  a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(ep.id);
  a.target = '_blank';
  a.rel = 'noopener';
  const img = document.createElement('img');
  img.alt = '';
  img.width = 640;
  img.height = 360;
  if (i > 4) img.loading = 'lazy';
  const base = 'https://i.ytimg.com/vi/' + encodeURIComponent(ep.id) + '/';
  img.onerror = () => { img.onerror = null; img.src = base + 'hqdefault.jpg'; };
  img.src = base + 'sddefault.jpg';
  const title = document.createElement('span');
  title.textContent = ep.title;
  a.append(img, title);
  li.append(a);
  return li;
}

function draw() {
  const words = fold(search.value).split(/\s+/).filter(Boolean);
  const hits = words.length
    ? episodes.filter(ep => { const t = fold(ep.title); return words.every(w => t.includes(w)); })
    : episodes;
  list.replaceChildren(...hits.map((ep, i) => row(ep, i, i === 0 && !words.length)));
  if (!words.length) statusLine.textContent = '';
  else if (!hits.length) statusLine.textContent = 'No episodes match. Try a guest name or a topic.';
  else statusLine.textContent = hits.length + (hits.length === 1 ? ' episode' : ' episodes');
}

async function load() {
  try {
    const r = await fetch('episodes.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const fresh = await r.json();
    if (JSON.stringify(fresh) === JSON.stringify(episodes)) return;
    episodes = fresh;
    draw();
  } catch {
    if (!episodes.length) statusLine.textContent = 'Episodes could not load. Check your connection and open the app again.';
  }
}

search.addEventListener('input', draw);
search.addEventListener('keydown', e => { if (e.key === 'Enter') search.blur(); });
// An installed app can stay open for days, so look for new episodes on return.
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
load();

// Install prompt
const box = document.getElementById('install');
const yes = document.getElementById('install-yes');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let dismissed = false;
try { dismissed = localStorage.getItem('install-dismissed') === '1'; } catch {}
let prompt;

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  prompt = e;
  if (!installed && !dismissed) box.hidden = false;
});
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (isIOS && !installed && !dismissed) {
  document.getElementById('install-text').textContent =
    'Keep this app on your phone: tap Share, then "Add to Home Screen".';
  yes.hidden = true;
  box.hidden = false;
}
yes.addEventListener('click', async () => {
  box.hidden = true;
  if (prompt) { prompt.prompt(); prompt = null; }
});
document.getElementById('install-no').addEventListener('click', () => {
  box.hidden = true;
  try { localStorage.setItem('install-dismissed', '1'); } catch {}
});
addEventListener('appinstalled', () => { box.hidden = true; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
