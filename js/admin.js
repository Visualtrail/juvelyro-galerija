import { db, isDemo } from './backend.js';
import { h, $, toast, busy, confirmBox, errText, picture, date, telegramHandle, AVAIL, DEFAULTS, demoBar } from './ui.js';
import { prepare, cover } from './image.js';

const root = $('#app');
let pub = DEFAULTS.public, mem = DEFAULTS.members, me, section = 'works', users = [];
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const MAX_IMAGES = 6;

function gate(title, text, ...actions) {
  root.replaceChildren(h('main', { class: 'empty' }, h('h1', {}, title), h('p', {}, text), h('div', { class: 'row' }, actions)));
}
const out = () => h('button', { class: 'btn quiet', onclick: () => db.signOut() }, 'Atsijungti');

const SECTIONS = { works: ['Darbai', worksView], clients: ['Klientai', clientsView], comments: ['Komentarai', commentsView], settings: ['Nustatymai', settingsView] };
const body = h('main', { class: 'a-body' });
let renderSeq = 0;
function frame() {
  const pending = users.filter(u => u.status === 'pending' && u.role !== 'admin').length;
  const nav = h('nav', { class: 'a-nav' }, Object.entries(SECTIONS).map(([k, [label]]) =>
    h('button', { 'aria-current': k === section ? 'page' : null, onclick: () => { section = k; frame(); render(); } }, label,
      k === 'clients' && pending > 0 && h('b', { 'aria-label': `laukia ${pending}` }, String(pending)))));
  root.replaceChildren(h('header', { class: 'top' }, h('span', { class: 'brand' }, pub.brand),
    h('nav', {}, h('a', { href: './' }, 'Galerija'), h('button', { class: 'link', onclick: () => db.signOut() }, 'Atsijungti'))), nav, body);
}
async function render() {
  const my = ++renderSeq;
  body.replaceChildren(h('p', { class: 'loading' }, 'Kraunama'));
  try { const n = await SECTIONS[section][1](); if (my === renderSeq) body.replaceChildren(...n); }
  catch (e) { if (my === renderSeq) body.replaceChildren(h('p', {}, errText(e)), h('button', { class: 'btn', onclick: render }, 'Bandyti dar kartą')); }
}

/* ---------- Darbai ---------- */
async function worksView() {
  const list = h('ul', { class: 'rows' });
  let last = null;
  const more = h('button', { class: 'btn quiet', onclick: () => busy(more, load) }, 'Rodyti daugiau');
  async function load() {
    const r = await db.listWorks({ all: true, after: last, limit: 24 });
    last = r.items.at(-1)?.id || last;
    more.hidden = !r.more;
    list.append(...r.items.map(row));
  }
  await load();
  return [h('div', { class: 'a-head' }, h('h1', {}, 'Darbai'), h('button', { class: 'btn', onclick: () => editor(null) }, 'Įkelti darbą')),
    list.children.length ? list : h('p', { class: 'none' }, 'Galerija dar tuščia. Įkelkite pirmą darbą, o patvirtinti klientai jį iškart pamatys.'), more];
}
function row(w) {
  return h('li', {}, picture(w.thumb, ''),
    h('div', { class: 'r-main' }, h('strong', {}, w.title), h('span', {}, [w.category, AVAIL[w.availability]].filter(Boolean).join(', ')),
      h('span', { class: w.published ? 'state on' : 'state' }, w.published ? 'Paskelbta' : w.firstPublishedAt ? 'Paslėpta' : 'Juodraštis')),
    h('div', { class: 'r-act' },
      h('button', { class: 'link', onclick: () => editor(w) }, 'Redaguoti'),
      h('button', { class: 'link', onclick: e => busy(e.target, async () => { await db.setPublished(w, !w.published); toast(w.published ? 'Paslėpta nuo klientų' : 'Paskelbta'); render(); }) }, w.published ? 'Slėpti' : 'Paskelbti'),
      h('button', { class: 'link bad', onclick: async e => { const b = e.target; if (await confirmBox(`Ištrinti „${w.title}“ su nuotraukomis ir komentarais? Atkurti nebus galima.`, 'Ištrinti')) busy(b, async () => { await db.deleteWork(w); toast('Ištrinta'); render(); }); } }, 'Ištrinti')));
}

async function editor(w) {
  let imgs = [], changed = false, dirty = false;
  if (w) {
    try { imgs = (await db.getImages(w.id)).map(data => ({ data })); } catch (e) { return toast(errText(e), true); }
  }
  const title = h('input', { required: true, maxlength: 120, value: w?.title || '' });
  const cats = [...new Set([...(mem.categories || []), w?.category].filter(Boolean))];
  const category = h('select', {}, cats.map(c => h('option', { selected: c === w?.category }, c)));
  const materials = h('input', { maxlength: 200, value: w?.materials || '', placeholder: '585 auksas, safyras' });
  const description = h('textarea', { rows: 4, maxlength: 3000, value: w?.description || '' });
  const availability = h('select', {}, Object.entries(AVAIL).map(([k, v]) => h('option', { value: k, selected: k === w?.availability }, v)));
  const mark = h('input', { type: 'checkbox', checked: true });
  const pics = h('ul', { class: 'pics' });
  const status = h('p', { class: 'hint', role: 'status' });
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr', onchange: async () => {
    const chosen = [...file.files]; file.value = '';
    const files = chosen.slice(0, MAX_IMAGES - imgs.length);
    if (files.length < chosen.length) toast(`Vienas darbas gali turėti iki ${MAX_IMAGES} nuotraukų.`, true);
    pick.disabled = save.disabled = draft.disabled = true;
    for (const [i, f] of files.entries()) {
      status.textContent = `Ruošiama nuotrauka ${i + 1} iš ${files.length}`;
      try { imgs.push(await prepare(f, mark.checked ? pub.brand : '')); changed = dirty = true; draw(); } catch (e) { toast(errText(e), true); }
    }
    status.textContent = ''; pick.disabled = save.disabled = draft.disabled = false;
  } });
  const pick = h('button', { type: 'button', class: 'btn quiet', onclick: () => file.click() }, 'Pridėti nuotraukų');
  const act = fn => { fn(); changed = dirty = true; draw(); };
  function draw() {
    pics.replaceChildren(...imgs.map((p, i) => h('li', {}, picture(p.data, `${i + 1} nuotrauka`),
      h('div', {}, i === 0 ? h('span', {}, 'Viršelis') : h('button', { type: 'button', class: 'link', onclick: () => act(() => imgs.unshift(...imgs.splice(i, 1))) }, 'Viršeliu'),
        h('button', { type: 'button', class: 'link bad', onclick: () => act(() => imgs.splice(i, 1)) }, 'Pašalinti')))));
  }
  async function submit(btn, published) {
    if (!form.reportValidity()) return;
    if (!imgs.length) return toast('Pridėkite bent vieną nuotrauką.', true);
    await busy(btn, async () => {
      const data = { title: title.value.trim(), category: category.value, materials: materials.value.trim(), description: description.value.trim(), availability: availability.value, published };
      if (changed) {
        const c = imgs[0].thumb ? imgs[0] : await cover(imgs[0].data);
        Object.assign(data, { thumb: c.thumb, w: c.w, h: c.h, tint: c.tint });
      } else if (w) Object.assign(data, { thumb: w.thumb, w: w.w, h: w.h, tint: w.tint, imageCount: w.imageCount });
      await db.saveWork(w, data, changed ? imgs.map(p => p.data) : null, (i, n) => { status.textContent = `Įkeliama nuotrauka ${i} iš ${n}`; });
      dirty = false; d.close(); toast(published ? 'Paskelbta' : 'Išsaugota, klientai šio darbo nemato'); render();
    });
    status.textContent = '';
  }
  const save = h('button', { type: 'button', class: 'btn', onclick: () => submit(save, true) }, w?.published ? 'Išsaugoti' : 'Paskelbti');
  const draft = h('button', { type: 'button', class: 'btn quiet', onclick: () => submit(draft, false) }, w?.published ? 'Išsaugoti ir paslėpti' : 'Išsaugoti juodraštį');
  const form = h('form', { oninput: () => { dirty = true; }, onsubmit: e => e.preventDefault() },
    pics, h('div', { class: 'row' }, pick, file, h('label', { class: 'check' }, mark, `Ant naujų nuotraukų užrašyti „${pub.brand}“`)), status,
    field('Pavadinimas', title), h('div', { class: 'two' }, field('Kategorija', category), field('Būsena', availability)),
    field('Medžiagos', materials), field('Aprašymas', description),
    h('div', { class: 'row end' }, draft, save));
  const leave = async () => { if (!dirty || await confirmBox('Uždaryti neišsaugojus pakeitimų?', 'Uždaryti')) d.close(); };
  const d = h('dialog', { class: 'editor' }, h('button', { class: 'close', 'aria-label': 'Uždaryti', onclick: leave }, '×'),
    h('h2', { tabindex: -1, autofocus: true }, w ? 'Redaguoti darbą' : 'Naujas darbas'), form);
  d.addEventListener('cancel', e => { if (e.target === d) { e.preventDefault(); leave(); } });
  d.addEventListener('close', () => d.remove());
  draw(); document.body.append(d); d.showModal();
}

/* ---------- Klientai ---------- */
async function clientsView() {
  users = await db.listUsers(); frame();
  const set = (u, s, msg) => e => busy(e.target, async () => { await db.setStatus(u.uid, s); toast(msg); render(); });
  const card = u => h('li', {}, h('div', { class: 'r-main' }, h('strong', {}, u.name), h('span', {}, u.email),
      h('span', { class: u.emailVerified ? 'state on' : 'state' }, u.emailVerified ? 'El. paštas patvirtintas' : 'El. paštas nepatvirtintas'),
      u.note && h('p', {}, u.note), h('small', {}, `Registravosi ${date(u.createdAt)}`)),
    h('div', { class: 'r-act' },
      u.role !== 'admin' && u.status !== 'approved' && h('button', { class: 'btn', onclick: set(u, 'approved', `${u.name}: prieiga suteikta`) }, u.status === 'pending' ? 'Patvirtinti' : 'Suteikti prieigą'),
      u.role !== 'admin' && u.status !== 'blocked' && h('button', { class: 'btn quiet', onclick: set(u, 'blocked', `${u.name}: prieiga uždaryta`) }, u.status === 'pending' ? 'Atmesti' : 'Blokuoti')));
  const group = (t, l, empty) => (l.length || empty) && [h('h2', {}, t), l.length ? h('ul', { class: 'rows' }, l.map(card)) : h('p', { class: 'none' }, empty)];
  const by = s => users.filter(u => u.status === s && u.role !== 'admin');
  return [h('h1', {}, 'Klientai'), group('Laukia patvirtinimo', by('pending'), 'Naujų registracijų nėra.'),
    group('Turi prieigą', by('approved'), 'Patvirtintų klientų dar nėra.'), group('Prieiga uždaryta', by('blocked'))].flat(3).filter(Boolean);
}

/* ---------- Komentarai ---------- */
async function commentsView() {
  const cs = await db.recentComments();
  const works = new Map(await Promise.all([...new Set(cs.map(c => c.workId))].map(async id => [id, await db.getWork(id).catch(() => null)])));
  return [h('h1', {}, 'Komentarai'), cs.length ? h('ul', { class: 'rows' }, cs.map(c => {
    const w = works.get(c.workId);
    return h('li', {}, w && picture(w.thumb, ''), h('div', { class: 'r-main' }, h('strong', {}, c.byAdmin ? `${c.name} (jūs)` : c.name), h('p', {}, c.text), h('small', {}, `${w ? w.title : 'Ištrintas darbas'}, ${date(c.createdAt)}`)),
      h('div', { class: 'r-act' }, w && h('a', { class: 'link', href: './#/darbas/' + w.id }, 'Atsakyti'),
        h('button', { class: 'link bad', onclick: async e => { const b = e.target; if (await confirmBox('Ištrinti šį komentarą?', 'Ištrinti')) busy(b, async () => { await db.deleteComment(c.id); toast('Ištrinta'); render(); }); } }, 'Ištrinti')));
  })) : h('p', { class: 'none' }, 'Komentarų dar nėra.')];
}

/* ---------- Nustatymai ---------- */
async function settingsView() {
  const brand = h('input', { required: true, maxlength: 60, value: pub.brand });
  const headline = h('input', { required: true, maxlength: 120, value: pub.headline });
  const intro = h('textarea', { rows: 3, maxlength: 400, value: pub.intro });
  const tg = h('input', { value: mem.telegram, placeholder: '@vardas arba +370…' });
  const cats = h('input', { value: (mem.categories || []).join(', ') });
  const btn = h('button', { class: 'btn' }, 'Išsaugoti');
  return [h('h1', {}, 'Nustatymai'), h('form', { class: 'settings', onsubmit: e => {
    e.preventDefault();
    if (tg.value.trim() && !telegramHandle(tg.value)) { tg.focus(); return toast('Telegram vardas netinka. Įrašykite, pavyzdžiui, @vardas arba +37061234567.', true); }
    busy(btn, async () => {
      const p = { brand: brand.value.trim(), headline: headline.value.trim(), intro: intro.value.trim() };
      const m = { telegram: tg.value.trim(), categories: [...new Set(cats.value.split(',').map(s => s.trim()).filter(Boolean))] };
      await db.saveSettings(p, m); pub = p; mem = m; frame(); toast('Išsaugota');
    });
  } }, field('Pavadinimas', brand, 'Matomas viršuje, ant nuotraukų ir prie jūsų komentarų.'), field('Antraštė prisijungimo puslapyje', headline), field('Tekstas po antrašte', intro),
    field('Telegram', tg, 'Į šį kontaktą klientai rašys iš kiekvieno darbo.'), field('Kategorijos', cats, 'Atskirkite kableliais.'), btn)];
}

/* ---------- Pradžia ---------- */
if (isDemo) document.body.prepend(demoBar());
db.onAuth(async user => {
  document.querySelectorAll('dialog').forEach(d => d.close());
  if (!user) return gate('Juvelyro skydelis', 'Prisijunkite galerijos puslapyje su administratoriaus paskyra.', h('a', { class: 'btn', href: './' }, 'Prisijungti'));
  try {
    me = await db.getProfile();
    if (me?.role !== 'admin') return gate('Skydelis skirtas juvelyrui', 'Ši paskyra neturi administratoriaus teisių.', h('a', { class: 'btn', href: './' }, 'Į galeriją'), out());
    const [p, m, u] = await Promise.all([db.getPublic(), db.getMembers(), db.listUsers()]);
    pub = { ...DEFAULTS.public, ...p }; mem = { ...DEFAULTS.members, ...m }; users = u;
    if (users.some(x => x.status === 'pending' && x.role !== 'admin')) section = 'clients';
    frame(); render();
  } catch (e) { gate('Nepavyko atidaryti skydelio', errText(e), h('button', { class: 'btn', onclick: () => location.reload() }, 'Bandyti dar kartą')); }
});
