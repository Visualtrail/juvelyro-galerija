import { db, isDemo } from './backend.js';
import { h, $, toast, busy, confirmBox, errText, picture, date, logo, imgUrl, readPublic, AVAIL, DEFAULTS, demoBar } from './ui.js';
import { TEXTS, setTexts, defaultText } from './texts.js';
import { DIRECT, SOCIAL } from './contacts.js';
import { THEMES, applyTheme } from './themes.js';
import { prepare, cover, coverPhoto, logoImage } from './image.js';

const root = $('#app');
let pub = DEFAULTS.public, mem = DEFAULTS.members, me, section = 'works', users = [];
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const MAX_IMAGES = 6;

function gate(title, text, ...actions) {
  root.replaceChildren(h('main', { class: 'empty' }, h('h1', {}, title), h('p', {}, text), h('div', { class: 'row' }, actions)));
}
const out = () => h('button', { class: 'btn quiet', onclick: () => db.signOut() }, 'Atsijungti');

const SECTIONS = { works: ['Darbai', worksView], clients: ['Klientai', clientsView], comments: ['Komentarai', commentsView], page: ['Puslapis', pageView], contacts: ['Kontaktai', contactsView] };
const body = h('main', { class: 'a-body' });
let renderSeq = 0;
function frame() {
  const pending = users.filter(u => u.status === 'pending' && u.role !== 'admin').length;
  const nav = h('nav', { class: 'a-nav' }, Object.entries(SECTIONS).map(([k, [label]]) =>
    h('button', { 'aria-current': k === section ? 'page' : null, onclick: () => { section = k; frame(); render(); } }, label,
      k === 'clients' && pending > 0 && h('b', { 'aria-label': `laukia ${pending}` }, String(pending)))));
  root.replaceChildren(h('header', { class: 'top' }, h('a', { class: 'home', href: './' }, logo(pub)),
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
    list.children.length ? list : h('p', { class: 'none' }, 'Galerija dar tuščia. Įkelkite pirmą darbą, o patvirtinti klientai jį iškart pamatys.'), more, categoriesBox()];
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

/* ---------- Puslapis: logotipas, spalvos, tekstai ---------- */
async function pageView() {
  const draft = { logo: pub.logo, cover: pub.cover, theme: pub.theme };
  const brand = h('input', { required: true, maxlength: 60, value: pub.brand });
  const image = (key, label, hint, make, empty) => {
    const box = h('div', { class: 'pick-img p-' + key });
    const file = h('input', { type: 'file', accept: 'image/*', class: 'sr', onchange: () => { const f = file.files[0]; file.value = ''; if (f) busy(btn, async () => { draft[key] = await make(f); paint(); }); } });
    const btn = h('button', { type: 'button', class: 'btn quiet', onclick: () => file.click() });
    const del = h('button', { type: 'button', class: 'link bad', onclick: () => { draft[key] = null; paint(); } }, 'Pašalinti');
    const paint = () => { box.replaceChildren(draft[key] ? h('img', { src: imgUrl(draft[key]), alt: label }) : h('span', {}, empty)); btn.textContent = draft[key] ? 'Pakeisti' : 'Įkelti'; del.hidden = !draft[key]; };
    paint();
    return h('div', { class: 'field' }, h('span', {}, label), box, h('div', { class: 'row' }, btn, del, file), h('small', {}, hint));
  };
  const themes = h('div', { class: 'themes', role: 'radiogroup', 'aria-label': 'Spalvos' }, Object.entries(THEMES).map(([id, c]) =>
    h('label', {}, h('input', { type: 'radio', name: 'theme', value: id, checked: id === draft.theme, onchange: () => { draft.theme = id; applyTheme(id); } }),
      h('span', { class: 'sw' }, [c.bg, c.soft, c.accent, c.deep].map(x => h('i', { style: { background: x } }))), c.name)));
  const inputs = new Map();
  const groups = TEXTS.map(([name, list], i) => h('details', { open: i === 0 }, h('summary', {}, name), h('div', { class: 'texts' }, list.map(([k, label, def, long]) => {
    const val = pub.texts?.[k] ?? def;
    const el = long ? h('textarea', { rows: Math.min(5, Math.ceil((val.length + 20) / 60) + 1), maxlength: 1500, value: val }) : h('input', { maxlength: 200, value: val });
    inputs.set(k, el);
    return field(label, el);
  }))));
  const btn = h('button', { class: 'btn' }, 'Išsaugoti puslapį');
  return [h('div', { class: 'a-head' }, h('h1', {}, 'Puslapis'), h('a', { class: 'link', href: './', target: '_blank' }, 'Atidaryti svetainę')),
    h('form', { class: 'settings', onsubmit: e => {
      e.preventDefault();
      busy(btn, async () => {
        const texts = {};
        for (const [k, el] of inputs) { const v = el.value.trim(); if (v !== defaultText(k)) texts[k] = v; }
        const p = { ...pub, brand: brand.value.trim(), ...draft, texts };
        await db.savePublic(p); pub = p; setTexts(texts); frame(); toast('Išsaugota. Klientai pakeitimus matys perkrovę puslapį.');
      });
    } },
      h('h2', {}, 'Logotipas ir pavadinimas'),
      field('Pavadinimas', brand, 'Matomas naršyklės skirtuke, ant nuotraukų ir prie jūsų komentarų.'),
      image('logo', 'Logotipas', 'Geriausia PNG permatomu fonu. Be logotipo rodomas ženklas su pavadinimu.', logoImage, 'Rodomas ženklas su pavadinimu'),
      h('h2', {}, 'Spalvos'), themes,
      h('h2', {}, 'Pirmo puslapio vaizdas'),
      image('cover', 'Nuotrauka', 'Šią nuotrauką mato visi, net neprisijungę. Be nuotraukos rodomas besisukantis briliantas.', coverPhoto, 'Rodomas besisukantis briliantas'),
      h('h2', {}, 'Tekstai'), h('p', { class: 'hint' }, 'Žodžius riestiniuose skliaustuose, pvz., {vardas}, palikite: jie pakeičiami tikrais duomenimis.'),
      groups, h('div', { class: 'savebar' }, btn))];
}

/* ---------- Kontaktai ---------- */
async function contactsView() {
  const now = { ...mem.contacts, telegram: mem.telegram }, inputs = new Map();
  const make = ([k, label, ph]) => { const el = h('input', { value: now[k] || '', placeholder: ph, maxlength: 200 }); inputs.set(k, el); return field(label, el); };
  const open = h('input', { type: 'checkbox', checked: !!pub.contacts });
  const btn = h('button', { class: 'btn' }, 'Išsaugoti');
  return [h('h1', {}, 'Kontaktai'), h('form', { class: 'settings', onsubmit: e => {
    e.preventDefault();
    const c = {};
    for (const [k, label, ph, f] of [...DIRECT, ...SOCIAL]) {
      const v = inputs.get(k).value.trim();
      if (v && f && !f(v)) { inputs.get(k).focus(); return toast(`Patikrinkite lauką „${label}“. Tinka, pavyzdžiui: ${ph}`, true); }
      if (v) c[k] = v;
    }
    busy(btn, async () => {
      const { telegram = '', ...contacts } = c;
      const m = { ...mem, telegram, contacts }; await db.saveMembers(m); mem = m;
      const p = { ...pub, contacts: open.checked && Object.keys(c).length ? c : null }; await db.savePublic(p); pub = p;
      toast('Išsaugota');
    });
  } }, h('p', { class: 'hint' }, 'Klientai mato tik užpildytus laukus.'), DIRECT.map(make),
    h('h2', {}, 'Socialiniai tinklai'), field2(make(SOCIAL[0]), 'Į šį kontaktą klientai rašo iš kiekvieno darbo.'), SOCIAL.slice(1).map(make),
    h('label', { class: 'check' }, open, 'Kontaktus rodyti ir pirmame puslapyje, neprisijungusiems lankytojams'), btn)];
}
const field2 = (f, hint) => { f.append(h('small', {}, hint)); return f; };
function categoriesBox() {
  const cats = h('input', { value: (mem.categories || []).join(', ') }), btn = h('button', { class: 'btn' }, 'Išsaugoti kategorijas');
  return h('details', {}, h('summary', {}, 'Darbų kategorijos'), h('form', { class: 'texts', onsubmit: e => { e.preventDefault(); busy(btn, async () => {
    const m = { ...mem, categories: [...new Set(cats.value.split(',').map(s => s.trim()).filter(Boolean))] };
    await db.saveMembers(m); mem = m; toast('Kategorijos išsaugotos');
  }); } }, field('Kategorijos', cats, 'Atskirkite kableliais.'), h('div', {}, btn)));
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
    pub = readPublic(p); mem = { ...DEFAULTS.members, ...m }; users = u;
    setTexts(pub.texts); applyTheme(pub.theme);
    if (users.some(x => x.status === 'pending' && x.role !== 'admin')) section = 'clients';
    frame(); render();
  } catch (e) { gate('Nepavyko atidaryti skydelio', errText(e), h('button', { class: 'btn', onclick: () => location.reload() }, 'Bandyti dar kartą')); }
});
