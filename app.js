const $ = s => document.querySelector(s);
const PID = new URLSearchParams(location.search).get('profile') || 'ana';
const PRE = PID === 'ana' ? '' : PID + ':';
const load = (k, d) => { try { return JSON.parse(localStorage[PRE + k]) ?? d; } catch { return d; } };
const save = (k, v) => { localStorage[PRE + k] = JSON.stringify(v); };
let tabs = [], active, seq = 0, closed = [];
let marks = load('marks', []), history_ = load('history', []);

function toURL(text) {
  const s = text.trim();
  if (/^(https?|file):\/\//i.test(s)) return s;
  if (/^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?([/?#]\S*)?$/i.test(s))
    return (s.startsWith('localhost') ? 'http://' : 'https://') + s;
  return 'https://www.google.com/search?q=' + encodeURIComponent(s);
}
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const persist = () => save('session', tabs.filter(t => !t.priv).map(t => t.url).filter(Boolean));

function newTab(url, focus = true, priv = false) {
  const t = { id: ++seq, url: '', title: priv ? 'Gizli sekme' : 'Yeni sekme', zoom: 1, priv };
  t.el = el('div', { className: 'tab', draggable: true });
  t.icon = el('i', { className: 'dot' });
  t.label = el('b', { textContent: t.title });
  const x = el('button', { textContent: '✕', title: 'Kapat' });
  x.onclick = e => { e.stopPropagation(); closeTab(t); };
  t.el.append(t.icon, t.label, x);
  t.el.onclick = () => select(t);
  t.el.onauxclick = e => e.button === 1 && closeTab(t);
  t.el.ondragstart = e => e.dataTransfer.setData('tab', t.id);
  t.el.ondragover = e => e.preventDefault();
  t.el.ondrop = e => {
    e.preventDefault();
    const from = tabs.findIndex(a => a.id == e.dataTransfer.getData('tab'));
    if (from < 0) return;
    const to = tabs.indexOf(t);
    tabs.splice(to, 0, ...tabs.splice(from, 1));
    tabs.forEach(a => $('#tabs').append(a.el));
    render(); persist();
  };
  tabs.push(t);
  $('#tabs').append(t.el);
  t.el.animate([{ opacity: 0, transform: 'translateX(-30px)' }, {}], { duration: 250, easing: 'ease-out' });
  if (url) go(url, t);
  if (focus) select(t); else render();
  return t;
}

function go(url, t = active) {
  t.url = url; t.error = '';
  if (!t.view) createView(t, url);
  else if (t.ready) t.view.loadURL(url).catch(() => {});
  else t.view.src = url;
  render();
}

function createView(t, url) {
  const v = t.view = el('webview');
  v.setAttribute('partition', t.priv ? 'private-' + PID : PID === 'ana' ? 'persist:web' : 'persist:p-' + PID);
  v.setAttribute('allowpopups', '');
  v.src = url;
  const on = (name, f) => v.addEventListener(name, e => { f(e); render(); });
  on('dom-ready', () => { t.ready = true; });
  on('did-start-loading', () => { t.loading = true; });
  on('did-stop-loading', () => { t.loading = false; record(t); });
  on('page-title-updated', e => { t.title = e.title; record(t); });
  on('page-favicon-updated', e => {
    const img = el('img', { src: e.favicons[0] });
    t.icon.replaceWith(img); t.icon = img;
    img.onerror = () => { const d = el('i', { className: 'dot' }); img.replaceWith(d); t.icon = d; };
  });
  on('did-start-navigation', e => { if (e.isMainFrame && !e.isInPlace) t.error = ''; });
  const moved = e => { if (e.isMainFrame !== false) { t.url = e.url; persist(); } };
  on('did-navigate', moved);
  on('did-navigate-in-page', moved);
  on('did-fail-load', e => { if (e.isMainFrame && e.errorCode !== -3) t.error = e.errorDescription; });
  on('found-in-page', e => { $('#find span').textContent = `${e.result.activeMatchOrdinal}/${e.result.matches}`; });
  on('enter-html-full-screen', () => document.body.classList.add('full'));
  on('leave-html-full-screen', () => document.body.classList.remove('full'));
  $('#stage').prepend(v);
}

function record(t) {
  if (t.priv || !/^https?:/.test(t.url)) return;
  history_ = [{ url: t.url, title: t.title }, ...history_.filter(h => h.url !== t.url)].slice(0, 500);
  save('history', history_);
}

function select(t) { active = t; closeFind(); document.body.classList.remove('full'); render(); }

function closeTab(t) {
  const i = tabs.indexOf(t);
  if (i < 0) return;
  if (t.url && !t.priv) closed.push(t.url);
  tabs.splice(i, 1);
  t.view?.remove();
  if (t.priv && !tabs.some(a => a.priv)) native.clearPrivate(PID);
  const anim = t.el.animate([{}, { opacity: 0, transform: 'translateX(-40px)', height: 0, marginBottom: 0 }], 180);
  anim.onfinish = () => { t.el.remove(); render(); };
  if (!tabs.length) newTab();
  else if (active === t) select(tabs[Math.min(i, tabs.length - 1)]);
  persist();
}

function render() {
  const t = active;
  if (!t) return;
  for (const a of tabs) {
    a.label.textContent = a.el.title = a.title;
    a.el.classList.toggle('loading', !!a.loading);
    a.view?.classList.toggle('show', a === t && !a.error);
  }
  $('#marker').style.transform = `translateY(${t.el.offsetTop}px)`;
  $('#home').classList.toggle('show', !t.view);
  $('#error').classList.toggle('show', !!t.error);
  $('#error p').textContent = `${t.url} (${t.error})`;
  $('#address').textContent = t.url || 'Ara ya da adres yaz';
  $('#back').disabled = !(t.ready && t.view.canGoBack());
  $('#fwd').disabled = !(t.ready && t.view.canGoForward());
  const starred = marks.some(m => m.url === t.url);
  $('#star').textContent = starred ? '★' : '☆';
  $('#star').classList.toggle('on', starred);
  $('#reload').textContent = t.loading ? '✕' : '↻';
  const bar = $('#progress');
  if (t.loading) { bar.classList.remove('done'); bar.classList.add('go'); }
  else if (bar.classList.contains('go')) bar.classList.replace('go', 'done');
}

function renderMarks() {
  $('#marks').replaceChildren(...marks.map(m => {
    const b = el('button', { textContent: m.title, title: m.url + ' (sağ tık: sil)' });
    b.onclick = () => go(m.url);
    b.oncontextmenu = () => { marks = marks.filter(x => x !== m); save('marks', marks); renderMarks(); render(); };
    return b;
  }));
}

// Adres çubuğu ve komut paleti
let items = [], sel = 0;
const input = $('#omni input');
function openOmni() {
  $('#omni').classList.add('show');
  input.value = active.url;
  suggest('');
  setTimeout(() => { input.focus(); input.select(); }, 50);
}
const closeOmni = () => { $('#omni').classList.remove('show'); input.blur(); };
function suggest(q) {
  const k = q.toLocaleLowerCase('tr');
  const match = o => (o.title + ' ' + o.url).toLocaleLowerCase('tr').includes(k);
  items = [
    ...(q ? [{ title: q, url: toURL(q), kind: 'Git' }] : []),
    ...tabs.filter(t => t !== active && match(t)).map(t => ({ title: t.title, url: t.url, kind: 'Sekmeye geç', tab: t })),
    ...marks.filter(match).map(m => ({ ...m, kind: '★' })),
    ...history_.filter(match)
  ].slice(0, 8);
  sel = 0; drawList();
}
function drawList() {
  $('#omni ul').replaceChildren(...items.map((it, i) => {
    const li = el('li', { className: i === sel ? 'sel' : '' });
    li.append(el('span', { textContent: (it.kind ? it.kind + ': ' : '') + it.title }), el('small', { textContent: it.url }));
    li.onclick = () => pick(it);
    return li;
  }));
}
function pick(it) { if (!it) return; closeOmni(); it.tab ? select(it.tab) : go(it.url); }
input.oninput = () => suggest(input.value.trim());
input.onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) pick(items[sel] || (input.value && { url: toURL(input.value) }));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % (items.length || 1);
    drawList();
  }
};
$('#omni').onclick = e => e.target.id === 'omni' && closeOmni();

// Sayfada bul
const findInput = $('#find input');
function closeFind() {
  $('#find').classList.remove('show');
  if (active?.ready) active.view.stopFindInPage('clearSelection');
}
findInput.oninput = () => findInput.value ? active.view.findInPage(findInput.value) : active.view.stopFindInPage('clearSelection');
findInput.onkeydown = e => e.key === 'Enter' && findInput.value &&
  active.view.findInPage(findInput.value, { findNext: false, forward: !e.shiftKey });
$('#find button').onclick = closeFind;

const zoom = z => { if (active.ready) active.view.setZoomFactor(active.zoom = z); };
const step = d => select(tabs[(tabs.indexOf(active) + d + tabs.length) % tabs.length]);
const commands = {
  new: () => { newTab(); openOmni(); },
  open: url => newTab(url),
  close: () => closeTab(active),
  reopen: () => closed.length && newTab(closed.pop()),
  omni: openOmni,
  back: () => active.ready && active.view.goBack(),
  forward: () => active.ready && active.view.goForward(),
  reload: () => {
    if (!active.view) return;
    if (active.loading) active.view.stop(); else go(active.url);
  },
  find: () => { if (active.ready) { $('#find').classList.add('show'); findInput.focus(); findInput.select(); } },
  star: () => {
    const { url, title } = active;
    if (!url) return;
    marks = marks.some(m => m.url === url) ? marks.filter(m => m.url !== url) : [...marks, { url, title }];
    save('marks', marks); renderMarks(); render();
  },
  side: () => document.body.classList.toggle('mini'),
  next: () => step(1),
  prev: () => step(-1),
  zoomin: () => zoom(Math.min(active.zoom + .1, 3)),
  zoomout: () => zoom(Math.max(active.zoom - .1, .4)),
  zoomreset: () => zoom(1),
  theme: () => native.theme(),
  downloads: () => native.downloads()
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cmd]');
  if (b) commands[b.dataset.cmd]();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeOmni(); closeFind(); } });
native.onCmd((c, a) => commands[c]?.(a));

const toasts = {};
native.onDownload(d => {
  const box = toasts[d.id] ||= $('#toasts').appendChild(el('div', { className: 'toast' }));
  const status = { progressing: 'İndiriliyor', completed: 'İndirildi', cancelled: 'İptal edildi', interrupted: 'İndirme yarıda kaldı' };
  box.replaceChildren(el('div', { textContent: `${status[d.state]}: ${d.name}` }),
    el('progress', { value: d.state === 'completed' ? 1 : d.ratio }));
  if (d.state !== 'progressing') setTimeout(() => { box.remove(); delete toasts[d.id]; }, 4000);
});

const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
tick(); setInterval(tick, 1000);
renderMarks();
const last = load('session', []);
last.forEach(u => newTab(u, false));
if (tabs.length) select(tabs[0]); else newTab();
