import { db, isDemo } from './backend.js';
import { h, $, toast, busy, confirmBox, errText, picture, imgUrl, date, plural, gem, telegramUrl, AVAIL, DEFAULTS, demoBar } from './ui.js';

const root = $('#app');
const NEW_DAYS = 14;
let pub = DEFAULTS.public, mem = DEFAULTS.members, me = null, registering = false;
const cache = new Map();
const still = matchMedia('(prefers-reduced-motion: reduce)');

const isNew = w => w.firstPublishedAt && Date.now() - w.firstPublishedAt < NEW_DAYS * 864e5;
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const show = (...n) => { root.replaceChildren(...n.filter(Boolean)); if (isDemo) document.body.prepend($('.demobar') || demoBar()); };

/* ---------- Durys: prisijungimas ir registracija ---------- */
function door(panel) {
  const g = h('div', { class: 'door-gem' });
  show(h('main', { class: 'door' }, g,
    h('div', { class: 'door-text' }, h('p', { class: 'brand' }, pub.brand), h('h1', {}, pub.headline), h('p', { class: 'intro' }, pub.intro)),
    h('section', { class: 'panel' }, panel)));
  gem(g);
}
function tabs(active) {
  return h('div', { class: 'tabs' },
    h('button', { type: 'button', 'aria-pressed': String(active === 'in'), onclick: () => door(signInForm()) }, 'Prisijungti'),
    h('button', { type: 'button', 'aria-pressed': String(active === 'up'), onclick: () => door(signUpForm()) }, 'Registruotis'));
}
function signInForm() {
  const email = h('input', { type: 'email', required: true, autocomplete: 'email', value: isDemo ? 'ruta@pavyzdys.lt' : '' });
  const pw = h('input', { type: 'password', required: true, autocomplete: 'current-password', value: isDemo ? 'demonstracija' : '' });
  const btn = h('button', { class: 'btn wide' }, 'Prisijungti');
  return [tabs('in'), h('form', { onsubmit: e => { e.preventDefault(); busy(btn, () => db.signIn(email.value.trim(), pw.value)); } },
    field('El. paštas', email), field('Slaptažodis', pw), btn,
    h('button', { type: 'button', class: 'link', onclick: e => {
      if (!email.value || !email.checkValidity()) { email.focus(); return toast('Įrašykite savo el. paštą ir paspauskite dar kartą.', true); }
      busy(e.target, async () => { await db.resetPassword(email.value.trim()); toast('Jei toks el. paštas užregistruotas, išsiuntėme slaptažodžio keitimo nuorodą.'); });
    } }, 'Pamiršau slaptažodį'))];
}
const nameInput = () => h('input', { required: true, minlength: 2, maxlength: 80, autocomplete: 'name' });
const noteInput = () => h('textarea', { rows: 3, maxlength: 500 });
const NAME_HINT = 'Matomas prie jūsų komentarų.';
const NOTE_HINT = 'Pavyzdžiui, ką esate užsakę arba kas rekomendavo. Padės juvelyrui jus atpažinti.';
function signUpForm() {
  const name = nameInput(), note = noteInput();
  const email = h('input', { type: 'email', required: true, autocomplete: 'email' });
  const pw = h('input', { type: 'password', required: true, minlength: 8, autocomplete: 'new-password' });
  const btn = h('button', { class: 'btn wide' }, 'Registruotis');
  return [tabs('up'), h('form', { onsubmit: e => {
    e.preventDefault();
    busy(btn, async () => {
      registering = true;
      try { await db.register({ name: name.value.trim(), email: email.value.trim(), pw: pw.value, note: note.value.trim() }); }
      finally { registering = false; if (db.user()) await route(db.user()); }
    });
  } },
    field('Vardas ir pavardė', name, NAME_HINT), field('El. paštas', email), field('Slaptažodis', pw, 'Bent 8 simboliai.'),
    field('Kaip mus pažįstate?', note, NOTE_HINT), btn,
    h('small', {}, 'Vardą, el. paštą ir žinutę mato juvelyras. Paskyrą galite ištrinti bet kada.'))];
}
function completeForm() {
  const name = nameInput(), note = noteInput(), btn = h('button', { class: 'btn wide' }, 'Pateikti juvelyrui');
  return [h('h2', {}, 'Užbaikite registraciją'), h('form', { onsubmit: e => { e.preventDefault(); busy(btn, async () => { await db.createProfile({ name: name.value.trim(), note: note.value.trim() }); await route(db.user()); }); } },
    field('Vardas ir pavardė', name, NAME_HINT), field('Kaip mus pažįstate?', note, NOTE_HINT), btn, outLink())];
}
const outLink = () => h('button', { type: 'button', class: 'link', onclick: () => db.signOut() }, 'Atsijungti');
function waiting() {
  if (me.status === 'blocked') return [h('h2', {}, 'Prieiga nesuteikta'), h('p', {}, 'Juvelyras šiai paskyrai prieigos nesuteikė. Jei manote, kad tai klaida, susisiekite su juo tiesiogiai.'), outLink()];
  return [h('h2', {}, 'Laukiama patvirtinimo'),
    h('p', {}, `${me.name}, jūsų registracija gauta. Kai juvelyras ją patvirtins, čia atsivers galerija.`),
    !me.emailVerified && h('div', { class: 'notice' }, h('p', {}, `Patvirtinkite el. paštą: nuorodą išsiuntėme adresu ${me.email}. Juvelyras matys, kad adresas tikras.`),
      h('button', { type: 'button', class: 'link', onclick: e => busy(e.target, async () => { await db.resendVerification(); toast('Laiškas išsiųstas dar kartą. Patikrinkite ir šlamšto aplanką.'); }) }, 'Siųsti laišką dar kartą')),
    h('button', { class: 'btn wide', onclick: e => busy(e.target, async () => { await route(db.user()); if (me?.status === 'pending') toast('Juvelyras dar nepatvirtino.'); }) }, 'Patikrinti dar kartą'), outLink()];
}

/* ---------- Galerija ---------- */
async function gallery() {
  const first = await db.listWorks({});
  first.items.forEach(w => cache.set(w.id, w));
  const tg = telegramUrl(mem.telegram);
  const header = h('header', { class: 'top' }, h('a', { class: 'brand', href: '#/' }, pub.brand),
    h('nav', {}, tg && h('a', { href: tg, target: '_blank', rel: 'noopener' }, 'Telegram'),
      me.role === 'admin' && h('a', { href: 'admin.html' }, 'Skydelis'),
      h('button', { class: 'link', onclick: account }, 'Paskyra')));
  if (!first.items.length) return show(header, h('main', { class: 'empty' }, h('h1', {}, 'Galerija ruošiama'), h('p', {}, 'Pirmieji darbai čia pasirodys, kai tik juvelyras juos paskelbs.'), me.role === 'admin' && h('a', { class: 'btn', href: 'admin.html' }, 'Įkelti darbą')));
  show(header, h('main', {}, slider(first.items.slice(0, 5)), wall(first)));
}

function slider(items) {
  let i = 0, x0 = null, swiped = false;
  const frames = items.map((w, k) => {
    const img = picture(w.thumb, w.title);
    return { w, img, full: k !== 0 ? null : load(k), el: h('button', { class: 'cut', 'aria-label': `Atidaryti „${w.title}“`, onclick: () => (k === i ? open(w.id) : go(k)) }, img) };
  });
  function load(k) { return db.getImage(items[k].id, 0).then(b => { if (b) frames[k].img.src = imgUrl(b); }).catch(() => {}); }
  const text = h('div', { class: 'slide-text', 'aria-live': 'polite' });
  const dots = items.map((w, k) => h('button', { 'aria-label': w.title, onclick: () => go(k) }));
  const el = h('section', { class: 'slider', 'aria-label': 'Naujausi darbai' },
    h('div', { class: 'stage' }, frames.map(f => f.el)), text,
    items.length > 1 && h('div', { class: 'slide-nav' },
      h('button', { class: 'arrow', 'aria-label': 'Ankstesnis darbas', onclick: () => go(i - 1) }, chevron(-1)),
      h('div', { class: 'dots' }, dots),
      h('button', { class: 'arrow', 'aria-label': 'Kitas darbas', onclick: () => go(i + 1) }, chevron(1))));
  function go(k) {
    const n = items.length; i = (k + n) % n;
    frames[i].full ??= load(i);
    frames.forEach((f, j) => { const d = (j - i + n) % n; f.el.dataset.pos = d === 0 ? 'on' : d === 1 ? 'next' : d === n - 1 ? 'prev' : 'off'; f.el.tabIndex = d ? -1 : 0; f.el.setAttribute('aria-hidden', String(!!d)); });
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
    const w = items[i];
    el.style.setProperty('--tint', w.tint || '#dcd9e6');
    text.replaceChildren(h('h1', {}, w.title), h('p', {}, w.materials || w.category),
      h('button', { class: 'btn', onclick: () => open(w.id) }, 'Peržiūrėti darbą'));
    if (!still.matches) text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
  }
  el.addEventListener('pointerdown', e => { x0 = e.clientX; });
  el.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 45) { swiped = true; setTimeout(() => { swiped = false; }, 50); go(i + (e.clientX < x0 ? 1 : -1)); } x0 = null; });
  // Po perbraukimo naršyklė dar siunčia paspaudimą – jo nepaisome.
  el.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
  el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
  go(0);
  return el;
}
function chevron(d) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', d > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'); s.append(p); return s;
}

function wall(first) {
  let category = '', last = first.items.at(-1)?.id, seq = 0;
  const grid = h('div', { class: 'wall' });
  const more = h('button', { class: 'btn quiet', onclick: () => busy(more, () => load(false)) }, 'Rodyti daugiau');
  const cats = ['', ...(mem.categories || [])].map(c => h('button', { 'aria-pressed': String(!c), onclick: e => {
    category = c; cats.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); load(true).catch(x => toast(errText(x), true));
  } }, c || 'Visi darbai'));
  // Stulpeliai dedami pagal eilę, kad naujausi darbai liktų viršuje.
  let cols = [], items = [];
  const count = () => (innerWidth < 640 ? 2 : innerWidth < 1100 ? 3 : 4);
  const place = w => { const c = cols.reduce((a, b) => (b.sum < a.sum - .01 ? b : a)); c.sum += w.h / w.w + .3; c.el.append(tile(w)); };
  const layout = () => { cols = Array.from({ length: count() }, () => ({ sum: 0, el: h('div', {}) })); grid.replaceChildren(...cols.map(c => c.el)); items.forEach(place); };
  const add = r => { r.items.forEach(w => { cache.set(w.id, w); items.push(w); place(w); }); last = r.items.at(-1)?.id || last; more.hidden = !r.more; };
  async function load(reset) {
    const my = ++seq, r = await db.listWorks({ category, after: reset ? null : last });
    if (my !== seq) return;
    if (reset) { items = []; layout(); }
    add(r);
    if (!items.length) grid.replaceChildren(h('p', { class: 'none' }, 'Šioje kategorijoje darbų dar nėra.'));
  }
  layout(); add(first);
  const onSize = () => { if (!grid.isConnected) return removeEventListener('resize', onSize); if (items.length && cols.length !== count()) layout(); };
  addEventListener('resize', onSize);
  return h('section', { class: 'works' }, h('h2', { class: 'sr' }, 'Visi darbai'), h('div', { class: 'cats' }, cats), grid, h('div', { class: 'more' }, more));
}
const tile = w => h('button', { class: 'tile', onclick: () => open(w.id) },
  picture(w.thumb, '', { width: w.w, height: w.h, loading: 'lazy', style: { background: w.tint } }),
  h('span', { class: 'tile-t' }, w.title),
  h('span', { class: 'tile-m' }, isNew(w) && h('b', {}, 'Nauja'), w.availability === 'sold' ? 'Parduota' : w.category));

/* ---------- Darbo langas ---------- */
const open = id => { location.hash = '#/darbas/' + id; };
let dlg = null;
async function viewer(id) {
  const w = cache.get(id) || await db.getWork(id).catch(() => null);
  if (!w || !(w.published || me.role === 'admin')) { history.replaceState(null, '', '#/'); return toast('Šio darbo galerijoje nebėra.', true); }
  closeViewer();
  let cur = 0;
  const big = picture(w.thumb, w.title, { class: 'big', width: w.w, height: w.h });
  const pics = [];
  const thumbs = h('div', { class: 'thumbs' });
  const pick = async i => {
    cur = i;
    [...thumbs.children].forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
    pics[i] ??= db.getImage(w.id, i);
    const b = await pics[i].catch(e => { toast(errText(e), true); pics[i] = null; return null; });
    if (b && cur === i) { big.removeAttribute('width'); big.removeAttribute('height'); big.src = imgUrl(b); }
  };
  if (w.imageCount > 1) for (let i = 0; i < w.imageCount; i++) thumbs.append(h('button', { onclick: () => pick(i), 'aria-label': `${i + 1} nuotrauka iš ${w.imageCount}` }, String(i + 1)));
  const tg = telegramUrl(mem.telegram, w);
  const list = h('ul', { class: 'comments' }), title = h('h3', {}, 'Komentarai');
  const box = h('textarea', { rows: 2, maxlength: 1000, required: true, 'aria-label': 'Jūsų komentaras', placeholder: 'Klausimas arba įspūdis' });
  const send = h('button', { class: 'btn' }, 'Komentuoti');
  const refresh = async () => {
    const cs = await db.listComments(w.id);
    title.textContent = cs.length ? plural(cs.length, 'komentaras', 'komentarai', 'komentarų') : 'Komentarai';
    list.replaceChildren(...(cs.length ? cs.map(c => h('li', { class: c.byAdmin ? 'by-admin' : '' },
      h('div', { class: 'c-head' }, h('strong', {}, c.byAdmin ? pub.brand : c.name), h('time', {}, date(c.createdAt))),
      h('p', {}, c.text),
      (c.uid === me.uid || me.role === 'admin') && h('button', { class: 'link', onclick: async e => { const b = e.target; if (await confirmBox('Ištrinti šį komentarą?', 'Ištrinti')) busy(b, async () => { await db.deleteComment(c.id); await refresh(); }); } }, 'Ištrinti')))
      : [h('li', { class: 'none' }, 'Komentarų dar nėra. Būkite pirmi.')]));
  };
  dlg = h('dialog', { class: 'viewer', 'aria-label': w.title, style: { '--tint': w.tint || '#dcd9e6' } },
    h('button', { class: 'close', 'aria-label': 'Uždaryti', onclick: () => dlg.close() }, '×'),
    h('div', { class: 'v-img' }, big, thumbs),
    h('div', { class: 'v-info' },
      h('h2', { tabindex: -1, autofocus: true }, w.title),
      h('p', { class: 'materials' }, w.materials),
      w.description && h('p', { class: 'desc' }, w.description),
      h('p', { class: 'avail', 'data-a': w.availability }, AVAIL[w.availability] || ''),
      tg && h('a', { class: 'btn wide', href: tg, target: '_blank', rel: 'noopener' }, 'Rašyti juvelyrui per Telegram'),
      title, list,
      h('form', { class: 'c-form', onsubmit: e => { e.preventDefault(); const t = box.value.trim(); if (t) busy(send, async () => { await db.addComment(w.id, t, me); box.value = ''; await refresh(); }); } }, box, send)));
  const mine = dlg;
  mine.addEventListener('close', () => { mine.remove(); if (dlg === mine) { dlg = null; if (location.hash.startsWith('#/darbas/')) history.pushState(null, '', '#/'); } });
  mine.addEventListener('click', e => { if (e.target === mine) mine.close(); });
  document.body.append(mine); mine.showModal();
  if (!still.matches) $('.v-img', mine).animate([{ clipPath: 'polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)' }, { clipPath: 'polygon(0 0,100% 0,100% 0,100% 100%,100% 100%,0 100%,0 100%,0 0)' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  pick(0);
  refresh().catch(e => toast(errText(e), true));
}
function closeViewer() { if (dlg) { const d = dlg; dlg = null; d.close(); } }

/* ---------- Paskyra ---------- */
function account() {
  const pw = h('input', { type: 'password', required: true, autocomplete: 'current-password' });
  const del = h('button', { class: 'btn danger' }, 'Ištrinti paskyrą');
  const d = h('dialog', { class: 'confirm' }, h('h2', { tabindex: -1, autofocus: true }, me.name), h('p', {}, me.email),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { d.close(); db.signOut(); } }, 'Atsijungti'), h('button', { class: 'btn quiet', onclick: () => d.close() }, 'Uždaryti')),
    me.role !== 'admin' && h('details', {}, h('summary', {}, 'Ištrinti paskyrą'),
      h('form', { onsubmit: e => { e.preventDefault(); busy(del, async () => { await db.deleteAccount(pw.value); d.close(); toast('Paskyra ir komentarai ištrinti.'); }); } },
        h('p', {}, 'Bus ištrintas jūsų profilis ir visi komentarai. Atkurti jų nebus galima.'), field('Slaptažodis', pw), del)));
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}

/* ---------- Maršrutas ---------- */
function openFromHash() {
  const m = location.hash.match(/^#\/darbas\/([\w-]+)$/);
  if (!me || !(me.status === 'approved' || me.role === 'admin')) return;
  if (m) viewer(m[1]); else closeViewer();
}
addEventListener('hashchange', openFromHash);
addEventListener('popstate', openFromHash);

async function route(user) {
  if (registering) return;
  try {
    if (!user) { me = null; cache.clear(); closeViewer(); return door(signInForm()); }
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
try { pub = { ...DEFAULTS.public, ...await db.getPublic() }; } catch (e) { console.error(e); }
document.title = pub.brand;
db.onAuth(route);
