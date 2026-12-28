// Judesys. Jei telefone ar kompiuteryje įjungtas „Reduce motion“, viskas rodoma iškart, be animacijų.
import { h } from './ui.js';
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Antraštės žodžiai iškyla iš po linijos vienas po kito
export function rise(el, delay = 0) {
  if (still) return el;
  const words = el.textContent.split(/\s+/).filter(Boolean);
  el.replaceChildren(...words.flatMap((w, i) => [h('span', { class: 'w' }, h('span', { style: { 'animation-delay': delay + i * 70 + 'ms' } }, w)), ' ']));
  el.classList.add('rise');
  return el;
}
// Elementas atsidengia, kai pasirodo ekrane
const io = still || !('IntersectionObserver' in window) ? null : new IntersectionObserver(es => {
  let k = 0;
  for (const e of es) if (e.isIntersecting) { e.target.style.setProperty('--d', Math.min(k++, 6) * 80 + 'ms'); e.target.classList.add('seen'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
export function reveal(el) { if (io) { el.classList.add('hid'); io.observe(el); } return el; }

// Pastraipos žodžiai „užsidega“ slenkant puslapį
export function litText(p) {
  if (still) return p;
  const ws = p.textContent.split(/(\s+)/).map(w => (/\S/.test(w) ? h('span', {}, w) : w));
  p.replaceChildren(...ws);
  const spans = ws.filter(w => typeof w !== 'string');
  onScroll(p, () => {
    const r = p.getBoundingClientRect(), k = (innerHeight * .92 - r.top) / (innerHeight * .42 + r.height);
    spans.forEach((s, i) => { s.style.opacity = Math.max(.22, Math.min(1, (k * (spans.length + 6) - i) / 6)); });
  });
  return p;
}
export function onScroll(el, fn) {
  let wait = false, was = false;
  const run = () => { wait = false; if (!el.isConnected) { if (was) { removeEventListener('scroll', ask); removeEventListener('resize', ask); } return; } was = true; fn(); };
  const ask = () => { if (!wait) { wait = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  ask();
}
// Bėganti juosta
export function ticker(text) {
  const items = text.split(',').map(s => s.trim()).filter(Boolean);
  if (!items.length) return null;
  const run = () => h('span', { 'aria-hidden': 'true' }, Array.from({ length: 4 }, () => items.map(x => h('i', {}, x))));
  return h('div', { class: 'ticker' }, h('p', { class: 'sr' }, items.join(', ')), h('div', {}, run(), run()));
}
// Nuotrauka iš galerijos „išauga“ į darbo langą
export function grow(from, change, target) {
  if (still || !from || !document.startViewTransition) return void change();
  from.style.viewTransitionName = 'work';
  const vt = document.startViewTransition(() => { from.style.viewTransitionName = ''; change(); target.style.viewTransitionName = 'work'; });
  const end = () => { from.style.viewTransitionName = ''; target.style.viewTransitionName = ''; };
  vt.finished.then(end, end);
}
