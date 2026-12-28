// Bendri pagalbiniai įrankiai abiem puslapiams.
import { t as text } from './texts.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (k === 'value' || k === 'checked' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  // Slaptažodžių pildymas siūlomas tik ten, kur laukas pats to prašo (registracija, prisijungimas).
  if ((tag === 'input' || tag === 'textarea') && !props?.autocomplete) for (const [k, v] of [['autocomplete', 'off'], ['data-1p-ignore', ''], ['data-lpignore', 'true'], ['data-bwignore', 'true'], ['data-form-type', 'other']]) e.setAttribute(k, v);
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return e;
}
export const $ = (s, r = document) => r.querySelector(s);

let toastTimer;
export function toast(text, bad) {
  let t = $('#toast');
  if (!t) document.body.append(t = h('div', { id: 'toast', role: 'status' }));
  // Atviras <dialog> uždengia puslapį, todėl pranešimą perkeliame į jį.
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(t);
  t.textContent = text;
  t.className = bad ? 'show bad' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, 5000);
}

const MSG = {
  'auth/invalid-credential': 'Neteisingas el. paštas arba slaptažodis.',
  'auth/wrong-password': 'Neteisingas slaptažodis.',
  'auth/user-not-found': 'Tokios paskyros nėra.',
  'auth/invalid-email': 'Patikrinkite el. pašto adresą.',
  'auth/email-already-in-use': 'Šis el. paštas jau užregistruotas. Prisijunkite.',
  'auth/weak-password': 'Slaptažodis per silpnas. Naudokite bent 8 simbolius.',
  'auth/password-does-not-meet-requirements': 'Slaptažodis per silpnas. Naudokite ilgesnį, su raidėmis ir skaičiais.',
  'auth/too-many-requests': 'Per daug bandymų. Palaukite kelias minutes ir bandykite dar kartą.',
  'auth/network-request-failed': 'Nėra interneto ryšio.',
  'auth/user-disabled': 'Ši paskyra išjungta.',
  'auth/operation-not-allowed': 'Firebase konsolėje neįjungtas prisijungimas el. paštu.',
  'permission-denied': 'Neturite teisės atlikti šio veiksmo.',
  'resource-exhausted': 'Pasiektas dienos limitas. Bandykite rytoj.',
  'unavailable': 'Nepavyko pasiekti serverio. Patikrinkite ryšį.'
};
export function errText(e) {
  console.error(e);
  return e?.userText || MSG[e?.code] || 'Nepavyko. Patikrinkite interneto ryšį ir bandykite dar kartą.';
}
// Mygtukas užrakinamas, kol veiksmas vyksta; klaida parodoma pranešimu.
export async function busy(btn, fn) {
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
  try { return await fn(); }
  catch (e) { toast(errText(e), true); }
  finally { if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }
}

export function confirmBox(text, action) {
  return new Promise(res => {
    const d = h('dialog', { class: 'confirm' },
      h('p', {}, text),
      h('div', { class: 'row end' },
        h('button', { class: 'btn quiet', onclick: () => d.close('') }, 'Atšaukti'),
        h('button', { class: 'btn danger', onclick: () => d.close('ok') }, action)));
    d.addEventListener('close', () => { d.remove(); res(d.returnValue === 'ok'); });
    document.body.append(d);
    d.showModal();
  });
}

const urls = new WeakMap();
export function imgUrl(bytes) {
  if (!bytes) return '';
  if (!urls.has(bytes)) urls.set(bytes, URL.createObjectURL(new Blob([bytes], { type: bytes[0] === 0x89 ? 'image/png' : 'image/jpeg' })));
  return urls.get(bytes);
}
export const picture = (bytes, alt, props = {}) =>
  h('img', { src: imgUrl(bytes), alt, draggable: 'false', oncontextmenu: e => e.preventDefault(), ...props });

const dtf = new Intl.DateTimeFormat('lt-LT', { year: 'numeric', month: 'long', day: 'numeric' });
export const date = t => (t ? dtf.format(t) : '');
export const plural = (n, one, few, many) => {
  const a = n % 10, b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && (b < 10 || b > 20) ? few : many}`;
};

export const AVAIL = { available: 'Galima įsigyti', order: 'Gaminama pagal užsakymą', sold: 'Parduota' };
export const DEFAULTS = {
  public: { brand: 'Mia juvelyrika', theme: 'electric', texts: {}, logo: null, cover: null },
  members: { telegram: '', contacts: {}, categories: ['Žiedai', 'Auskarai', 'Pakabukai', 'Apyrankės'] }
};

// Ankstesnėje versijoje antraštė ir tekstas buvo saugomi atskirai.
export const readPublic = p => {
  const { headline, intro, ...rest } = p;
  const old = { ...(headline && !headline.startsWith('Nauji darbai, kuriuos') && { headline }), ...(intro && !intro.startsWith('Tai uždara galerija') && { intro }) };
  return { ...DEFAULTS.public, ...rest, texts: { ...old, ...rest.texts } };
};

// 8 612… ir 0 612… paverčiami tarptautiniu 370612…
export const phoneDigits = v => v.replace(/\D/g, '').replace(/^00/, '').replace(/^[80](?=\d{8}$)/, '370');
// Priima @vardas, t.me/vardas arba +370… ir grąžina nuorodos dalį
export function telegramHandle(v) {
  v = (v || '').trim().replace(/^(https?:\/\/)?(www\.)?(t|telegram)\.me\//i, '').replace(/^@/, '').replace(/[?/].*$/, '');
  if (/^\+?[\d\s()-]{8,}$/.test(v)) return '+' + phoneDigits(v);
  return /^[a-z]\w{3,31}$/i.test(v) ? v : '';
}
export function telegramUrl(handle, work) {
  const t = telegramHandle(handle);
  if (!t) return '';
  const link = new URL('./', location.href).href.split('#')[0] + '#/darbas/' + (work?.id || '');
  const msg = work ? `${text('tgText', { pavadinimas: work.title })} ${link}` : 'Sveiki, rašau iš jūsų galerijos.';
  return `https://t.me/${t}?text=${encodeURIComponent(msg)}`;
}

// Įkeltas logotipas arba ženklas su pavadinimu
export function logo(pub) {
  if (pub.logo) return h('img', { class: 'logo-img', src: imgUrl(pub.logo), alt: pub.brand, draggable: 'false' });
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', 'M15 4h18l11 11v18L33 44H15L4 33V15zM18 15h12l3 3v12l-3 3H18l-3-3V18zM15 4l3 11M33 4l-3 11M44 15l-11 3M44 33l-11-3M33 44l-3-11M15 44l3-11M4 33l11-3M4 15l11 3');
  s.append(p);
  return h('span', { class: 'logo' }, s, h('span', {}, pub.brand));
}

/* Briliantinio šlifavimo vaizdas iš viršaus: briaunų spalva priklauso nuo šviesos kampo. */
const PAL = [[43, 29, 51], [116, 98, 140], [158, 170, 204], [197, 213, 208], [227, 203, 211], [250, 250, 252]];
const mix = t => {
  t = Math.max(0, Math.min(.999, t)) * (PAL.length - 1);
  const i = Math.floor(t), f = t - i;
  return `rgb(${PAL[i].map((c, k) => Math.round(c + (PAL[i + 1][k] - c) * f)).join()})`;
};
export function facets() {
  const P = (r, deg) => { const a = deg * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
  const out = [];
  const add = (pts, tilt, twist = 0) => {
    const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
    out.push({ pts, a: Math.atan2(c[1], c[0]) + twist, tilt });
  };
  for (let k = 0; k < 8; k++) {
    const d = k * 45;
    const T = P(.54, d), T2 = P(.54, d + 45), S0 = P(.76, d - 22.5), S = P(.76, d + 22.5);
    // Paviljono atspindžiai lentelės viduje
    const m = P(.3, d + 22.5), n = P(.3, d - 22.5);
    add([[0, 0], n, T, m], .85, k % 2 ? 2.4 : -1.1);
    add([m, T, T2], .7, 3.1);
    add([T, T2, S], .45);
    add([T, S0, P(1, d), S], .65);
    add([S, P(1, d), P(1, d + 22.5)], .95, .5);
    add([S, P(1, d + 22.5), P(1, d + 45)], .95, -.5);
  }
  return out;
}
export const shade = (f, light, lift = 0) => mix(.56 + lift + .46 * f.tilt * Math.cos(f.a - light) + .1 * Math.sin(3 * f.a + light * 2));

export function gem(box) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-1.02 -1.02 2.04 2.04');
  svg.setAttribute('aria-hidden', 'true');
  const fs = facets();
  const el = fs.map(f => {
    const p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', f.pts.map(q => q.map(x => x.toFixed(4)).join()).join(' '));
    svg.append(p);
    return p;
  });
  box.append(svg);
  let light = -2.2, target = -2.2, last = -1e9;
  const paint = () => fs.forEach((f, i) => { const c = shade(f, light); el[i].setAttribute('fill', c); el[i].setAttribute('stroke', c); });
  paint();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const move = e => {
    const r = svg.getBoundingClientRect();
    target = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    last = performance.now();
  };
  addEventListener('pointermove', move, { passive: true });
  let prev = 0;
  (function tick(t) {
    if (!svg.isConnected) return removeEventListener('pointermove', move);
    if (t - prev > 32) {
      prev = t;
      if (t - last > 2500) target += .006;
      light += Math.atan2(Math.sin(target - light), Math.cos(target - light)) * .07;
      paint();
    }
    requestAnimationFrame(tick);
  })(performance.now());
}

export const demoBar = () => h('div', { class: 'demobar' },
  'Demonstracija: duomenys pavyzdiniai ir perkrovus puslapį atsistato. ',
  location.pathname.endsWith('admin.html') ? h('a', { href: './' }, 'Kliento pusė') : h('a', { href: 'admin.html' }, 'Juvelyro skydelis'));
