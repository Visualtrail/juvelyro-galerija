// Kontaktai ir socialiniai tinklai: laukai skydeliui ir vaizdas klientams.
import { h, telegramHandle, phoneDigits } from './ui.js';
import { t } from './texts.js';

// Priima @vardas, vardas arba pilną nuorodą. Leidžiamos tik http(s) nuorodos.
const profile = base => v => {
  v = v.trim();
  if (/^(https?:\/\/|www\.)/i.test(v) || /^[\w-]+(\.[\w-]+)+\//.test(v)) return site(v);
  v = v.replace(/^@/, '');
  return /^[\w.\-]+$/.test(v) ? base + v : '';
};
function site(v) {
  try {
    const u = new URL(/^https?:\/\//i.test(v.trim()) ? v.trim() : 'https://' + v.trim());
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : '';
  } catch { return ''; }
}
const digits = v => { const d = phoneDigits(v); return d.length >= 8 ? d : ''; };

export const DIRECT = [
  ['phone', 'Telefonas', '+370 612 34567', v => digits(v) && 'tel:+' + digits(v)],
  ['email', 'El. paštas', 'vardas@pastas.lt', v => (/^[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(v.trim()) ? 'mailto:' + v.trim() : '')],
  ['address', 'Adresas', 'Gatvė 1, Miestas', v => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v)],
  ['hours', 'Darbo laikas', 'I–V 10–18 val.', null]
];
export const SOCIAL = [
  ['telegram', 'Telegram', '@vardas arba +370…', v => telegramHandle(v) && 'https://t.me/' + telegramHandle(v)],
  ['whatsapp', 'WhatsApp', '+370 612 34567', v => digits(v) && 'https://wa.me/' + digits(v)],
  ['instagram', 'Instagram', '@vardas arba nuoroda', profile('https://www.instagram.com/')],
  ['facebook', 'Facebook', 'puslapio vardas arba nuoroda', profile('https://www.facebook.com/')],
  ['tiktok', 'TikTok', '@vardas arba nuoroda', profile('https://www.tiktok.com/@')],
  ['pinterest', 'Pinterest', 'vardas arba nuoroda', profile('https://www.pinterest.com/')],
  ['youtube', 'YouTube', '@kanalas arba nuoroda', profile('https://www.youtube.com/@')],
  ['website', 'Kita svetainė', 'www.pavyzdys.lt', site]
];
const link = (href, ...kids) => h('a', { href, ...(/^http/.test(href) && { target: '_blank', rel: 'noopener' }) }, ...kids);
const has = (list, c) => list.filter(([k, , , f]) => c[k] && (!f || f(c[k])));

export function contactsBlock(c, tag = 'h1') {
  const a = has(DIRECT, c), b = has(SOCIAL, c);
  return h('section', { class: b.length ? 'contacts' : 'contacts solo' },
    h('div', { class: 'c-direct' }, h(tag, {}, t('contactsTitle')), t('contactsText') && h('p', { class: 'intro' }, t('contactsText')),
      a.length > 0 && h('dl', {}, a.map(([k, label, , f]) => h('div', {}, h('dt', {}, label), h('dd', {}, f ? link(f(c[k]), c[k]) : c[k])))),
      !a.length && !b.length && h('p', { class: 'none' }, 'Kontaktai dar neįrašyti.')),
    b.length > 0 && h('div', { class: 'c-social' }, h('h2', {}, t('socialTitle')),
      h('ul', {}, b.map(([k, label, , f]) => h('li', {}, link(f(c[k]), h('span', {}, label), h('small', {}, /^https?:|\//.test(c[k]) ? '' : c[k])))))));
}
