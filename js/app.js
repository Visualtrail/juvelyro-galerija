import { db, isDemo } from './backend.js';
import { h, $, toast, busy, confirmBox, errText, picture, imgUrl, date, plural, gem, logo, readPublic, telegramUrl, DEFAULTS, demoBar } from './ui.js';
import { t, setTexts } from './texts.js';
import { applyTheme } from './themes.js';
import { gem3d } from './gem3d.js';
import { zoom } from './zoom.js';
import { rise, reveal, litText, ticker, grow, still } from './motion.js';
import { contactsBlock } from './contacts.js';

const root = $('#app');
const NEW_DAYS = 14;
let pub = DEFAULTS.public, mem = DEFAULTS.members, me = null, registering = false;
const cache = new Map();
let order = []; // darbai ta tvarka, kuria rodomi galerijoje

const isNew = w => w.firstPublishedAt && Date.now() - w.firstPublishedAt < NEW_DAYS * 864e5;
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const show = (...n) => { root.replaceChildren(...n.filter(Boolean)); if (isDemo) document.body.prepend($('.demobar') || demoBar()); };

/* ---------- Pirmas puslapis ir registracija ---------- */
const known = { get: () => { try { return localStorage.getItem('known'); } catch { return null; } }, set: () => { try { localStorage.setItem('known', '1'); } catch { /* privatus langas */ } } };
function door(panel) {
  // Keičiant formą puslapis neperpiešiamas, kad akmuo suktųsi toliau.
  const old = $('.panel-in');
  if (old) { old.replaceChildren(...[panel].flat(Infinity).filter(Boolean)); return; }
  const art = h('div', { class: pub.cover ? 'door-art photo' : 'door-art' }, pub.cover && picture(pub.cover, ''));
  show(h('main', { class: 'door' },
    h('section', { class: 'hero' },
      h('div', { class: 'hero-l' }, h('div', { class: 'door-logo' }, logo(pub)), art,
        h('div', { class: 'door-text' }, rise(h('h1', {}, t('headline')), 250), t('intro') && h('p', { class: 'intro late' }, t('intro')))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-in' }, panel))),
    t('ticker') && ticker(t('ticker')),
    (t('aboutTitle') || t('aboutText')) && h('section', { class: 'about' }, reveal(h('h2', {}, t('aboutTitle'))), litText(h('p', {}, t('aboutText')))),
    h('section', { class: 'steps' }, h('h2', {}, t('stepsTitle')), h('ol', {}, ['step1', 'step2', 'step3'].map(k => t(k) && reveal(h('li', {}, t(k))))))));
  if (pub.contacts) $('.door').append(contactsBlock(pub.contacts, 'h2'));
  if (!pub.cover && !gem3d(art)) gem(art);
}
const swap = form => { door(form); $('.panel-in input')?.focus({ preventScroll: true }); };
function signInForm() {
  const email = h('input', { type: 'email', name: 'email', required: true, autocomplete: 'username', value: isDemo ? 'ruta@pavyzdys.lt' : '' });
  const pw = h('input', { type: 'password', required: true, autocomplete: 'current-password', value: isDemo ? 'demonstracija' : '' });
  const btn = h('button', { class: 'btn wide' }, t('inButton'));
  return [h('h2', {}, t('inTitle')), h('form', { onsubmit: e => { e.preventDefault(); busy(btn, async () => { await db.signIn(email.value.trim(), pw.value); known.set(); }); } },
    field(t('fEmail'), email), field(t('fPassword'), pw), btn,
    h('button', { type: 'button', class: 'link', onclick: e => {
      if (!email.value || !email.checkValidity()) { email.focus(); return toast('Įrašykite savo el. paštą ir paspauskite dar kartą.', true); }
      busy(e.target, async () => { await db.resetPassword(email.value.trim()); toast('Jei toks el. paštas užregistruotas, išsiuntėme slaptažodžio keitimo nuorodą.'); });
    } }, t('forgot'))),
    h('p', { class: 'other' }, t('toUp'), ' ', h('button', { class: 'link', onclick: () => swap(signUpForm()) }, t('upButton')))];
}
const nameInput = () => h('input', { required: true, minlength: 2, maxlength: 80, autocomplete: 'name' });
const newsBox = on => { const box = h('input', { type: 'checkbox', checked: !!on }); return { box, el: h('div', { class: 'news' }, h('label', { class: 'check' }, box, h('span', {}, t('news'))), t('newsHint') && h('small', {}, t('newsHint'))) }; };
const noteInput = () => h('textarea', { rows: 2, maxlength: 500 });
function signUpForm() {
  const name = nameInput(), note = noteInput(), news = newsBox();
  const email = h('input', { type: 'email', required: true, autocomplete: 'email' });
  const pw = h('input', { type: 'password', required: true, minlength: 8, autocomplete: 'new-password' });
  const btn = h('button', { class: 'btn wide' }, t('upButton'));
  return [h('h2', {}, t('upTitle')), t('upText') && h('p', {}, t('upText')), h('form', { onsubmit: e => {
    e.preventDefault();
    busy(btn, async () => {
      registering = true;
      try { await db.register({ name: name.value.trim(), email: email.value.trim(), pw: pw.value, note: note.value.trim(), newsletter: news.box.checked }); known.set(); }
      finally { registering = false; if (db.user()) await route(db.user()); }
    });
  } },
    field(t('fName'), name, t('fNameHint')), field(t('fEmail'), email), field(t('fPassword'), pw, t('fPasswordHint')),
    field(t('fNote'), note, t('fNoteHint')), news.el, btn, t('privacy') && h('small', {}, t('privacy'))),
    h('p', { class: 'other' }, t('toIn'), ' ', h('button', { class: 'link', onclick: () => swap(signInForm()) }, t('inButton')))];
}
function completeForm() {
  const name = nameInput(), note = noteInput(), news = newsBox(), btn = h('button', { class: 'btn wide' }, t('upButton'));
  return [h('h2', {}, t('upTitle')), t('upText') && h('p', {}, t('upText')), h('form', { onsubmit: e => { e.preventDefault(); busy(btn, async () => { await db.createProfile({ name: name.value.trim(), note: note.value.trim(), newsletter: news.box.checked }); await route(db.user()); }); } },
    field(t('fName'), name, t('fNameHint')), field(t('fNote'), note, t('fNoteHint')), news.el, btn, outLink())];
}
const outLink = () => h('button', { type: 'button', class: 'link', onclick: () => db.signOut() }, 'Atsijungti');
function waiting() {
  if (me.status === 'blocked') return [h('h2', {}, t('blockTitle')), h('p', {}, t('blockText')), outLink()];
  return [h('h2', {}, t('waitTitle')), h('p', {}, t('waitText', { vardas: me.name })),
    !me.emailVerified && h('div', { class: 'notice' }, h('p', {}, t('verifyText', { email: me.email })),
      h('button', { type: 'button', class: 'link', onclick: e => busy(e.target, async () => { await db.resendVerification(); toast('Laiškas išsiųstas dar kartą. Patikrinkite ir šlamšto aplanką.'); }) }, t('verifyAgain'))),
    h('button', { class: 'btn wide', onclick: e => busy(e.target, async () => { await route(db.user()); if (me?.status === 'pending') toast('Juvelyras dar nepatvirtino.'); }) }, t('waitButton')), outLink()];
}

/* ---------- Galerija ---------- */
async function gallery() {
  const first = await db.listWorks({});
  first.items.forEach(w => cache.set(w.id, w));
  const header = h('header', { class: 'top' }, h('a', { class: 'home', href: '#/' }, logo(pub)),
    h('nav', {}, h('a', { href: '#/', 'data-r': 'gallery' }, 'Galerija'), h('a', { href: '#/kontaktai', 'data-r': 'contacts' }, t('contactsTitle')),
      me.role === 'admin' && h('a', { href: 'admin.html' }, 'Skydelis'),
      h('button', { class: 'link', onclick: account }, 'Paskyra')));
  const contacts = h('main', { class: 'view-contacts', hidden: true }, contactsBlock({ ...mem.contacts, telegram: mem.telegram }));
  if (!first.items.length) return show(header, contacts, h('main', { class: 'empty view-gallery' }, h('h1', {}, t('emptyTitle')), h('p', {}, t('emptyText')), me.role === 'admin' && h('a', { class: 'btn', href: 'admin.html' }, 'Įkelti darbą')));
  show(header, contacts, h('main', { class: 'view-gallery' }, slider(first.items.slice(0, 5)), wall(first)));
}

function slider(items) {
  let i = 0, x0 = null, swiped = false;
  const frames = items.map((w, k) => {
    const img = picture(w.thumb, w.title);
    return { w, img, full: k !== 0 ? null : load(k), el: h('button', { class: 'cut', 'aria-label': `Atidaryti „${w.title}“`, onclick: () => { if (k !== i) return go(k); growFrom = img; open(w.id); } }, img) };
  });
  function load(k) { return db.getImage(items[k].id, 0).then(b => { if (b) frames[k].img.src = imgUrl(b); }).catch(() => {}); }
  const text = h('div', { class: 'slide-text' });
  const dots = items.map((w, k) => h('button', { 'aria-label': w.title, onclick: () => go(k) }, h('i', { onanimationend: () => go(i + 1) })));
  const pause = h('button', { class: 'pause', onclick: () => { const off = el.classList.toggle('stopped'); pause.setAttribute('aria-label', off ? 'Paleisti automatinį keitimą' : 'Sustabdyti automatinį keitimą'); pause.classList.toggle('off', off); }, 'aria-label': 'Sustabdyti automatinį keitimą' });
  const el = h('section', { class: 'slider', 'aria-label': 'Naujausi darbai' },
    h('div', { class: 'stage' }, frames.map(f => f.el)), text,
    items.length > 1 && h('div', { class: 'slide-nav' },
      h('button', { class: 'arrow', 'aria-label': 'Ankstesnis darbas', onclick: () => go(i - 1) }, chevron(-1)),
      h('div', { class: 'dots' }, dots),
      h('button', { class: 'arrow', 'aria-label': 'Kitas darbas', onclick: () => go(i + 1) }, chevron(1)), !still && pause));
  if (!still && items.length > 1) { el.classList.add('auto'); new IntersectionObserver(es => el.classList.toggle('away', !es.at(-1).isIntersecting), { threshold: .35 }).observe(el); }
  function go(k) {
    const n = items.length; i = (k + n) % n;
    frames[i].full ??= load(i);
    frames.forEach((f, j) => { const d = (j - i + n) % n; f.el.dataset.pos = d === 0 ? 'on' : d === 1 ? 'next' : d === n - 1 ? 'prev' : 'off'; f.el.tabIndex = d ? -1 : 0; f.el.setAttribute('aria-hidden', String(!!d)); });
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
    const w = items[i];
    el.style.setProperty('--tint', w.tint || 'var(--soft)');
    text.replaceChildren(rise(h('h1', {}, w.title)), h('p', {}, w.materials || w.category),
      h('button', { class: 'btn', onclick: () => open(w.id) }, t('view')));
  }
  el.addEventListener('pointerdown', e => { x0 = e.clientX; });
  el.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 45) { swiped = true; setTimeout(() => { swiped = false; }, 50); go(i + (e.clientX < x0 ? 1 : -1)); } x0 = null; });
  // Po perbraukimo naršyklė dar siunčia paspaudimą – jo nepaisome.
  el.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
  el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
  go(0);
  return el;
}
function expandIcon() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'); s.append(p); return s;
}
function chevron(d) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', d > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'); s.append(p); return s;
}

function wall(first) {
  let category = '', last = first.items.at(-1)?.id, seq = 0;
  const grid = h('div', { class: 'wall' });
  const more = h('button', { class: 'btn quiet', onclick: () => busy(more, () => load(false)) }, t('more'));
  const cats = ['', ...(mem.categories || [])].map(c => h('button', { 'aria-pressed': String(!c), onclick: e => {
    category = c; cats.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); load(true).catch(x => toast(errText(x), true));
  } }, c || t('all')));
  // Stulpeliai dedami pagal eilę, kad naujausi darbai liktų viršuje.
  let cols = [], items = [];
  const count = () => (innerWidth < 640 ? 2 : innerWidth < 1100 ? 3 : 4);
  const place = w => { const c = cols.reduce((a, b) => (b.sum < a.sum - .01 ? b : a)); c.sum += w.h / w.w + .3; c.el.append(tile(w)); };
  const layout = () => { cols = Array.from({ length: count() }, () => ({ sum: 0, el: h('div', {}) })); grid.replaceChildren(...cols.map(c => c.el)); items.forEach(place); };
  const add = r => { r.items.forEach(w => { cache.set(w.id, w); items.push(w); place(w); }); last = r.items.at(-1)?.id || last; more.hidden = !r.more; order = [...items]; };
  async function load(reset) {
    const my = ++seq, r = await db.listWorks({ category, after: reset ? null : last });
    if (my !== seq) return;
    if (reset) { items = []; layout(); }
    add(r);
    if (!items.length) grid.replaceChildren(h('p', { class: 'none' }, t('emptyCat')));
  }
  layout(); add(first);
  const onSize = () => { if (!grid.isConnected) return removeEventListener('resize', onSize); if (items.length && cols.length !== count()) layout(); };
  addEventListener('resize', onSize);
  return h('section', { class: 'works' }, h('div', { class: 'works-head' }, h('h2', {}, t('galleryTitle')), t('galleryText') && h('p', {}, t('galleryText'))), h('div', { class: 'cats' }, cats), grid, h('div', { class: 'more' }, more));
}
let growFrom = null;
const tile = w => reveal(h('button', { class: 'tile', onclick: e => { growFrom = e.currentTarget.querySelector('img'); open(w.id); } },
  h('span', { class: 'fr' }, picture(w.thumb, '', { width: w.w, height: w.h, style: { background: w.tint } })),
  h('span', { class: 'tile-t' }, w.title),
  h('span', { class: 'tile-m' }, isNew(w) && h('b', {}, t('fresh')), w.availability === 'sold' ? t('sold') : w.category)));

/* ---------- Darbo langas ---------- */
const open = id => { location.hash = '#/darbas/' + id; };
let dlg = null, openId = null;
async function viewer(id) {
  openId = id;
  const w = cache.get(id) || await db.getWork(id).catch(() => null);
  if (openId !== id) return;
  if (!w || !(w.published || me.role === 'admin')) { openId = null; history.replaceState(null, '', '#/'); return toast('Šio darbo galerijoje nebėra.', true); }
  closeViewer();
  openId = id;
  let cur = 0;
  const n = w.imageCount || 1, pics = [];
  const imgs = Array.from({ length: n }, (_, i) => (i ? h('img', { class: 'big', alt: `${w.title}, ${i + 1} nuotrauka`, draggable: 'false', oncontextmenu: e => e.preventDefault() }) : picture(w.thumb, w.title, { class: 'big' })));
  const big = imgs[0], thumbs = h('div', { class: 'thumbs' });
  // Nuotraukos sudėtos į vieną juostą: telefone ji slenkama pirštu, kompiuteryje – rodyklėmis.
  const track = h('div', { class: 'track', style: { '--ratio': `${w.w} / ${w.h}` } }, imgs.map((img, i) => h('button', { class: 'enlarge', 'aria-label': `Rodyti ${i + 1} nuotrauką per visą ekraną`, onclick: () => full() }, img)));
  const arrow = (d, label) => n > 1 && h('button', { class: 'v-arrow ' + (d < 0 ? 'prev' : 'next'), 'aria-label': label, onclick: () => pick(cur + d, true) }, chevron(d));
  const back = arrow(-1, 'Ankstesnė nuotrauka'), fwd = arrow(1, 'Kita nuotrauka');
  const load = async i => {
    if (i < 0 || i >= n || imgs[i].dataset.full) return;
    const b = await (pics[i] ??= db.getImage(w.id, i)).catch(e => { if (i === cur) toast(errText(e), true); pics[i] = null; return null; });
    if (b) { imgs[i].src = imgUrl(b); imgs[i].dataset.full = '1'; }
  };
  const mark = i => {
    cur = i;
    [...thumbs.children].forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
    [...track.children].forEach((b, j) => { b.tabIndex = j === i ? 0 : -1; });
    if (n > 1 && [back, fwd].includes(document.activeElement)) track.children[i].focus({ preventScroll: true });
    if (n > 1) { back.hidden = i === 0; fwd.hidden = i === n - 1; }
    load(i).then(() => load(i + 1)); // kita paruošiama iš anksto, kad slenkant nereikėtų laukti
  };
  const pick = (i, smooth) => { i = Math.max(0, Math.min(n - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !still ? 'smooth' : 'instant' }); mark(i); };
  let settle;
  track.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== cur && track.clientWidth) mark(i); }, 70); }, { passive: true });
  // Per visą ekraną galima slinkti per visas nuotraukas, o po paskutinės – į kitą darbą.
  const full = () => {
    let zw = w, zi = cur;
    const slide = () => { const id = zw.id, i = zi, own = zw === w; return { thumb: zw.thumb, title: zw.title, num: zw.imageCount > 1 ? `${i + 1} / ${zw.imageCount}` : '',
      load: () => (own ? pics[i] ??= db.getImage(id, i) : db.getImage(id, i)).catch(e => { if (own) pics[i] = null; toast(errText(e), true); return null; }) }; };
    zoom({ slide: slide(), step: (d, peek) => {
      let nw = zw, ni = zi + d;
      if (ni < 0 || ni >= zw.imageCount) { const k = order.findIndex(o => o.id === zw.id); nw = k < 0 ? null : order[k + d]; if (!nw) return null; ni = d > 0 ? 0 : nw.imageCount - 1; }
      if (peek) return true;
      zw = nw; zi = ni; return slide();
    }, onClose: () => { if (zw !== w) open(zw.id); else if (zi !== cur) pick(zi); } });
  };
  if (w.imageCount > 1) for (let i = 0; i < w.imageCount; i++) thumbs.append(h('button', { onclick: () => pick(i, true), 'aria-label': `${i + 1} nuotrauka iš ${w.imageCount}` }, String(i + 1)));
  const tg = telegramUrl(mem.telegram, w);
  const list = h('ul', { class: 'comments' }), title = h('h3', {}, t('comments'));
  const box = h('textarea', { name: 'komentaras', id: 'komentaras', autocapitalize: 'sentences', rows: 2, maxlength: 1000, required: true, 'aria-label': 'Jūsų komentaras', placeholder: t('commentHint') });
  const send = h('button', { class: 'btn' }, t('commentButton'));
  const refresh = async () => {
    const cs = await db.listComments(w.id);
    title.textContent = cs.length ? plural(cs.length, 'komentaras', 'komentarai', 'komentarų') : t('comments');
    list.replaceChildren(...(cs.length ? cs.map(c => h('li', { class: c.byAdmin ? 'by-admin' : '' },
      h('div', { class: 'c-head' }, h('strong', {}, c.byAdmin ? pub.brand : c.name), h('time', {}, date(c.createdAt))),
      h('p', {}, c.text),
      (c.uid === me.uid || me.role === 'admin') && h('button', { class: 'link', onclick: async e => { const b = e.target; if (await confirmBox('Ištrinti šį komentarą?', 'Ištrinti')) busy(b, async () => { await db.deleteComment(c.id); await refresh(); }); } }, 'Ištrinti')))
      : [h('li', { class: 'none' }, t('noComments'))]));
  };
  dlg = h('dialog', { class: 'viewer', 'aria-label': w.title, style: { '--tint': w.tint || 'var(--soft)' } },
    h('button', { class: 'close', 'aria-label': 'Uždaryti', onclick: () => dlg.close() }, '×'),
    h('div', { class: 'v-img' }, track, back, fwd, h('span', { class: 'en-ico', 'aria-hidden': 'true' }, expandIcon()), thumbs),
    h('div', { class: 'v-info' },
      h('h2', { tabindex: -1, autofocus: true }, w.title),
      h('p', { class: 'materials' }, w.materials),
      w.description && h('p', { class: 'desc' }, w.description),
      h('p', { class: 'avail', 'data-a': w.availability }, w.availability ? t(w.availability) : ''),
      tg && h('a', { class: 'btn wide', href: tg, target: '_blank', rel: 'noopener' }, t('tgButton')),
      title, list,
      h('form', { class: 'c-form', onsubmit: e => { e.preventDefault(); const msg = box.value.trim(); if (msg) busy(send, async () => { await db.addComment(w.id, msg, me); box.value = ''; await refresh(); }); } }, box, send)));
  const mine = dlg;
  mine.addEventListener('close', () => { mine.remove(); if (dlg === mine) { dlg = openId = null; if (location.hash.startsWith('#/darbas/')) history.pushState(null, '', '#/'); } });
  mine.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea') || n < 2) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(cur + (e.key === 'ArrowRight' ? 1 : -1), true); }
  });
  const fit = () => { if (!mine.isConnected) return removeEventListener('resize', fit); track.scrollTo({ left: cur * track.clientWidth, behavior: 'instant' }); };
  addEventListener('resize', fit);
  mine.addEventListener('click', e => { if (e.target === mine) mine.close(); });
  const src = growFrom; growFrom = null;
  grow(src, () => { document.body.append(mine); mine.showModal(); }, big);
  pick(0);
  refresh().catch(e => toast(errText(e), true));
}
function closeViewer() { openId = null; if (dlg) { const d = dlg; dlg = null; d.close(); } }

/* ---------- Paskyra ---------- */
function account() {
  const pw = h('input', { type: 'password', required: true, autocomplete: 'current-password' });
  const del = h('button', { class: 'btn danger' }, 'Ištrinti paskyrą');
  const news = newsBox(me.newsletter);
  news.box.addEventListener('change', async () => {
    const on = news.box.checked; news.box.disabled = true;
    try { await db.setNewsletter(on); me.newsletter = on; toast(on ? 'Naujienlaiškius gausite' : 'Naujienlaiškių nebegausite'); }
    catch (e) { news.box.checked = !on; toast(errText(e), true); }
    news.box.disabled = false;
  });
  const d = h('dialog', { class: 'confirm' }, h('h2', { tabindex: -1, autofocus: true }, me.name), h('p', {}, me.email), me.role !== 'admin' && news.el,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { d.close(); db.signOut(); } }, 'Atsijungti'), h('button', { class: 'btn quiet', onclick: () => d.close() }, 'Uždaryti')),
    me.role !== 'admin' && h('details', {}, h('summary', {}, 'Ištrinti paskyrą'),
      h('form', { onsubmit: e => { e.preventDefault(); busy(del, async () => { await db.deleteAccount(pw.value); d.close(); toast('Paskyra ir komentarai ištrinti.'); }); } },
        h('p', {}, 'Bus ištrintas jūsų profilis ir visi komentarai. Atkurti jų nebus galima.'), field('Slaptažodis', pw), del)));
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}

/* ---------- Maršrutas ---------- */
let galleryY = 0;
function openFromHash() {
  const m = location.hash.match(/^#\/darbas\/([\w-]+)$/);
  if (!me || !(me.status === 'approved' || me.role === 'admin')) return;
  const g = $('.view-gallery'), c = $('.view-contacts');
  if (!g) return;
  const wantC = location.hash === '#/kontaktai', was = !c.hidden;
  if (wantC && !was) galleryY = scrollY;
  c.hidden = !wantC; g.hidden = wantC;
  if (wantC && !was) { c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter'); }
  if (wantC !== was) scrollTo(0, wantC ? 0 : galleryY);
  document.querySelectorAll('.top [data-r]').forEach(a => { if ((a.dataset.r === 'contacts') === wantC) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (m) { if (openId !== m[1]) viewer(m[1]); } else closeViewer();
}
addEventListener('hashchange', openFromHash);
addEventListener('popstate', openFromHash);

async function route(user) {
  if (registering) return;
  try {
    if (!user) { me = null; cache.clear(); closeViewer(); return door(known.get() || isDemo ? signInForm() : signUpForm()); }
    me = await db.getProfile();
    if (!me) return door(completeForm());
    if (me.status !== 'approved' && me.role !== 'admin') return door(waiting());
    mem = { ...DEFAULTS.members, ...await db.getMembers() };
    await gallery();
    openFromHash();
  } catch (e) {
    show(h('main', { class: 'empty' }, h('h1', {}, 'Nepavyko atidaryti galerijos'), h('p', {}, errText(e)), h('button', { class: 'btn', onclick: () => location.reload() }, 'Bandyti dar kartą')));
  }
}
try { pub = readPublic(await db.getPublic()); } catch (e) { console.error(e); }
setTexts(pub.texts);
applyTheme(pub.theme);
document.title = pub.brand;
db.onAuth(route);
