// Profiller ve kısayollar
const colors = ['#4cc4c4', '#7c6cf0', '#e0567a', '#3f9b55', '#e8912d'];
const profiles = () => { try { return JSON.parse(localStorage.profiles); } catch { return [{ id: 'ana', name: 'Ana profil', color: colors[0] }]; } };
const setProfiles = list => { localStorage.profiles = JSON.stringify(list); };
const dlg = $('#dlg');
const button = (text, onclick, className = '') => el('button', { textContent: text, onclick, className });
const avatar = (name, color) => { const i = el('i', { className: 'avatar', textContent: [...name][0]?.toLocaleUpperCase('tr') || '?' }); i.style.background = color; return i; };

function modal(title, ...nodes) {
  dlg.replaceChildren(el('h2', { textContent: title }), ...nodes, button('Kapat', () => dlg.close()));
  if (!dlg.open) dlg.showModal();
}

function me() {
  const p = profiles().find(p => p.id === PID) || { id: PID, name: new URLSearchParams(location.search).get('profileName') || 'Yeni profil', color: colors[0] };
  $('#who i').replaceWith(avatar(p.name, p.color));
  $('#who span').textContent = p.name;
  document.title = 'Pusula: ' + p.name;
}

function showProfiles() {
  const cards = profiles().map((p, n) => {
    const card = el('div', { className: 'card' });
    card.style.animationDelay = n * 60 + 'ms';
    card.append(avatar(p.name, p.color), el('b', { textContent: p.name }),
      button('Aç', () => { native.profile(p.id); dlg.close(); }),
      button('Masaüstüne kısayol', async () => toast(await native.desktop(p.id, p.name) ? 'Kısayol oluşturuldu' : 'Kısayol yalnızca Windows’ta oluşturulabilir')));
    if (p.id !== 'ana' && p.id !== PID) card.append(button('Sil', () => {
      modal(`“${p.name}” silinsin mi?`, el('p', { textContent: 'Bu profilin oturumları, geçmişi ve kısayolları kalıcı olarak silinir.' }),
        button('Profili sil', async () => {
          if (!await native.wipe(p.id)) return toast('Önce bu profilin penceresini kapat');
          Object.keys(localStorage).filter(k => k.startsWith(p.id + ':')).forEach(k => localStorage.removeItem(k));
          setProfiles(profiles().filter(x => x.id !== p.id));
          showProfiles();
        }, 'main'));
    }));
    return card;
  });
  const name = el('input', { placeholder: 'Yeni profil adı', maxLength: 30 });
  const add = () => {
    if (!name.value.trim()) return name.focus();
    const id = 'p' + Date.now().toString(36);
    setProfiles([...profiles(), { id, name: name.value.trim(), color: colors[profiles().length % colors.length] }]);
    native.profile(id, name.value.trim()); dlg.close();
  };
  name.onkeydown = e => e.key === 'Enter' && add();
  const grid = el('div', { className: 'cards' });
  grid.append(...cards);
  modal('Profiller', grid, name, button('Profil oluştur', add, 'main'));
}

function addShortcut() {
  const name = el('input', { placeholder: 'Ad (örnek: YouTube)' }), url = el('input', { placeholder: 'Adres (örnek: youtube.com)' });
  const add = () => {
    if (!url.value.trim()) return url.focus();
    const link = toURL(url.value);
    marks = [...marks.filter(m => m.url !== link), { url: link, title: name.value.trim() || url.value.trim() }];
    save('marks', marks); renderMarks(); render(); dlg.close();
  };
  url.onkeydown = e => e.key === 'Enter' && add();
  modal('Kısayol ekle', name, url, button('Ekle', add, 'main'));
}

renderMarks = () => {
  const tiles = marks.map((m, n) => {
    const b = button('', () => go(m.url), 'tile');
    b.title = m.url + ' (sağ tık: sil)';
    b.style.animationDelay = n * 50 + 'ms';
    b.append(avatar(m.title, colors[n % colors.length]), el('span', { textContent: m.title }));
    b.oncontextmenu = () => { marks = marks.filter(x => x !== m); save('marks', marks); renderMarks(); render(); };
    return b;
  });
  const plus = button('', addShortcut, 'tile');
  plus.append(el('i', { className: 'avatar', textContent: '＋' }), el('span', { textContent: 'Kısayol ekle' }));
  $('#marks').replaceChildren(...tiles, plus);
};

commands.profiles = showProfiles;
actions.push(['Profiller', 'profiles']);
window.addEventListener('storage', me);

// Efektler: tıklama dalgası ve kısayollarda 3B eğilme
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('button, .tab')) return;
  const dot = document.body.appendChild(el('i', { className: 'ripple' }));
  dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px';
  dot.onanimationend = () => dot.remove();
});
$('#marks').addEventListener('pointermove', e => {
  const t = e.target.closest('.tile');
  if (!t) return;
  const r = t.getBoundingClientRect();
  t.style.transform = `perspective(300px) rotateY(${(e.clientX - r.left) / r.width * 20 - 10}deg) rotateX(${10 - (e.clientY - r.top) / r.height * 20}deg) scale(1.06)`;
});
$('#marks').addEventListener('pointerout', e => { const t = e.target.closest('.tile'); if (t) t.style.transform = ''; });
me(); renderMarks();
