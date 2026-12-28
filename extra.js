// Gelişmiş özellikler
let split = null, shieldOn = true;
const baseRender = render, baseSuggest = suggest, basePick = pick;
const reader = $('#reader');

render = () => {
  if (split && (!tabs.includes(split) || split === active)) split = null;
  baseRender();
  const two = split && active.view && !active.error;
  for (const t of tabs) {
    t.el.classList.toggle('priv', t.priv);
    t.view?.classList.toggle('left', !!two && t === active);
    t.view?.classList.toggle('right', !!two && t === split);
    if (two && t === split) t.view.classList.add('show');
  }
  if (reader.dataset.tab != active.id) reader.classList.remove('show');
};

async function toggleReader() {
  if (reader.classList.contains('show')) return reader.classList.remove('show');
  if (!active.ready) return;
  const t = active;
  const parts = await t.view.executeJavaScript(`[...(document.querySelector('article, main') || document.body)
    .querySelectorAll('h1,h2,h3,p,li,pre')].filter(e => !e.closest('nav,aside,footer'))
    .map(e => [e.tagName, e.innerText.trim()]).filter(x => x[1])`);
  if (t !== active) return;
  reader.lastElementChild.replaceChildren(...(parts.length ? parts : [['P', 'Bu sayfada okunacak metin bulunamadı.']])
    .map(([tag, text]) => el(tag === 'LI' ? 'p' : tag.toLowerCase(), { textContent: text })));
  reader.dataset.tab = t.id;
  reader.scrollTop = 0;
  reader.classList.add('show');
}

Object.assign(commands, {
  private: () => { newTab('', true, true); openOmni(); },
  openprivate: url => newTab(url, true, true),
  split: () => {
    const other = tabs.find(t => t !== active && t.view);
    split = split || !active.view ? null : other || null;
    if (!split && !other) toast('Bölmek için iki açık sayfa gerekli');
    render();
  },
  reader: toggleReader,
  pip: () => active.ready && active.view.executeJavaScript(
    `document.querySelector('video')?.requestPictureInPicture()`, true).catch(() => toast('Video küçültülemedi')),
  shot: async () => active.ready && native.shot((await active.view.capturePage()).toDataURL()),
  shield: () => {
    native.shield(shieldOn = !shieldOn);
    $('#shield').classList.toggle('off', !shieldOn);
    toast(shieldOn ? 'Reklam engelleyici açık' : 'Reklam engelleyici kapalı');
  }
});
native.onBlocked(n => { $('#shield span').textContent = n; });

function toast(text) {
  const box = $('#toasts').appendChild(el('div', { className: 'toast', textContent: text }));
  setTimeout(() => box.remove(), 3000);
}

const actions = [['Yeni sekme', 'new'], ['Gizli sekme', 'private'], ['Bölünmüş ekran', 'split'], ['Okuma modu', 'reader'],
  ['Ekran görüntüsü', 'shot'], ['Küçük video penceresi', 'pip'], ['Tema değiştir', 'theme'], ['İndirilenler', 'downloads']];
suggest = q => {
  if (!q.startsWith('>')) return baseSuggest(q);
  const k = q.slice(1).trim().toLocaleLowerCase('tr');
  items = actions.filter(a => a[0].toLocaleLowerCase('tr').includes(k)).map(([title, run]) => ({ title, run, url: '' }));
  sel = 0; drawList();
};
pick = it => {
  if (!it?.run) return basePick(it);
  closeOmni(); commands[it.run]();
};

// Vurgu rengi
const paint = c => { if (c) document.documentElement.style.setProperty('--accent', c); };
paint(load('accent', ''));
$('#colors').append(...['#0b9aa2', '#7c6cf0', '#e0567a', '#3f9b55', '#e8912d'].map(c => {
  const b = el('button', { title: 'Vurgu rengi' });
  b.style.background = c;
  b.onclick = () => { paint(c); save('accent', c); };
  return b;
}));

// Ana ekranda fareyle etkileşen yıldız haritası
const sky = $('#sky'), pen = sky.getContext('2d'), mouse = { x: -999, y: -999 };
const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) / 4000, vy: (Math.random() - .5) / 4000 }));
$('#home').onmousemove = e => { const r = sky.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
(function draw() {
  requestAnimationFrame(draw);
  if (!$('#home').classList.contains('show')) return;
  const w = sky.clientWidth, h = sky.clientHeight;
  if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; }
  pen.clearRect(0, 0, w, h);
  pen.fillStyle = pen.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
  const points = stars.map(s => {
    if (!still) { s.x = (s.x + s.vx + 1) % 1; s.y = (s.y + s.vy + 1) % 1; }
    return [s.x * w, s.y * h];
  });
  points.push([mouse.x, mouse.y]);
  points.forEach(([x, y], i) => {
    pen.globalAlpha = .6; pen.fillRect(x, y, 2, 2);
    for (const [a, b] of points.slice(i + 1)) {
      const d = Math.hypot(x - a, y - b);
      if (d < 120) { pen.globalAlpha = (1 - d / 120) * .4; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(a, b); pen.stroke(); }
    }
  });
})();
render();

// Arama motoru
const engines = { Google: 'https://www.google.com/search?q=', DuckDuckGo: 'https://duckduckgo.com/?q=',
  Bing: 'https://www.bing.com/search?q=', Yandex: 'https://yandex.com.tr/search/?text=' };
let engine = engines[load('engine', 'Google')] ? load('engine', 'Google') : 'Google';
const baseURL = toURL;
toURL = text => {
  const url = baseURL(text);
  return url.startsWith(engines.Google) && !/^https?:/i.test(text.trim())
    ? engines[engine] + url.slice(engines.Google.length) : url;
};
const picker = el('select', { title: 'Arama motoru' });
picker.append(...Object.keys(engines).map(name => el('option', { textContent: name })));
picker.value = engine;
picker.onchange = () => save('engine', engine = picker.value);
$('#colors').before(picker);
commands.search = q => newTab(engines[engine] + encodeURIComponent(q));
commands.searchprivate = q => newTab(engines[engine] + encodeURIComponent(q), true, true);

// Sekme sesi
const renderAll = render;
render = () => {
  renderAll();
  for (const t of tabs) {
    if (!t.view) continue;
    if (!t.sound) {
      t.sound = el('button', { className: 'sound', title: 'Sesi aç/kapat' });
      t.sound.onclick = e => { e.stopPropagation(); t.muted = !t.muted; t.view.setAudioMuted(t.muted); render(); };
      t.label.after(t.sound);
      t.view.addEventListener('media-started-playing', () => { t.playing = true; render(); });
      t.view.addEventListener('media-paused', () => { t.playing = false; render(); });
    }
    t.sound.textContent = t.muted ? '🔇' : '🔊';
    t.sound.hidden = !(t.playing || t.muted);
  }
};
render();
