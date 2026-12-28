// Nuotrauka per visą ekraną: priartinimas pirštais, dvigubu palietimu ar ratuku, perbraukimas į kitą.
import { h, picture, imgUrl } from './ui.js';

// slide: { thumb, load, title, num }; step(-1 | 1, peek) grąžina kitą skaidrę arba null
export function zoom({ slide, step, onClose }) {
  let s = 1, x = 0, y = 0, moved = false, lastTap = 0, from = null, busy = false;
  const pts = new Map();
  const img = picture(slide.thumb, slide.title);
  const num = h('p', { class: 'z-num', 'aria-live': 'polite' });
  const arrow = (d, label) => h('button', { class: 'z-arrow ' + (d < 0 ? 'prev' : 'next'), 'aria-label': label, onclick: () => go(d) }, d < 0 ? '‹' : '›');
  const prev = arrow(-1, 'Ankstesnė nuotrauka'), next = arrow(1, 'Kita nuotrauka');
  const area = h('div', { class: 'z-area' }, img);
  const dlg = h('dialog', { class: 'zoom', 'aria-label': 'Nuotrauka per visą ekraną' }, area, prev, next, num,
    h('button', { class: 'close', 'aria-label': 'Uždaryti', autofocus: true, onclick: () => dlg.close() }, '×'));

  const apply = smooth => {
    // Priartintos nuotraukos negalima nutempti už ekrano krašto.
    if (s > 1) {
      const mx = Math.max(0, (img.offsetWidth * s - area.clientWidth) / 2), my = Math.max(0, (img.offsetHeight * s - area.clientHeight) / 2);
      x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
    }
    img.style.transition = smooth ? 'transform .22s ease-out' : 'none';
    img.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    area.classList.toggle('in', s > 1);
  };
  const scaleAt = (ns, cx, cy, smooth) => {
    ns = Math.max(1, Math.min(5, ns));
    const r = area.getBoundingClientRect(), dx = cx - r.left - r.width / 2, dy = cy - r.top - r.height / 2;
    x = dx - (dx - x) * ns / s; y = dy - (dy - y) * ns / s; s = ns;
    if (s === 1) x = y = 0;
    apply(smooth);
  };
  function paint() {
    const my = slide;
    img.src = imgUrl(slide.thumb); img.alt = slide.title;
    num.replaceChildren(h('span', {}, slide.title), slide.num || '');
    prev.hidden = !step(-1, true); next.hidden = !step(1, true);
    slide.load().then(b => { if (b && my === slide) img.src = imgUrl(b); });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function go(d) {
    if (busy) return;
    const to = step(d);
    if (!to) { s = 1; x = y = 0; return apply(true); }
    busy = true;
    // Sena nuotrauka išslenka, nauja įslenka iš kitos pusės.
    const w = area.clientWidth;
    s = 1; y = 0; x = -d * w; apply(true); await wait(200);
    slide = to; x = d * w; apply(); paint();
    img.getBoundingClientRect();
    x = 0; apply(true); await wait(220);
    busy = false;
  }
  const mid = () => { const p = [...pts.values()]; return p.length < 2 ? { ...p[0], d: 0 } : { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }; };
  // iPhone naršyklė gali perimti slinkimą sau, todėl jį atšaukiame tiesiogiai.
  for (const n of ['touchstart', 'touchmove', 'gesturestart']) area.addEventListener(n, e => e.preventDefault(), { passive: false });
  area.addEventListener('pointerdown', e => {
    if (busy) return;
    e.preventDefault(); // kitaip dvigubas palietimas pažymi tekstą ir nutraukia slinkimą
    if (e.isPrimary) pts.clear();
    try { area.setPointerCapture(e.pointerId); } catch { /* pirštas jau pakeltas */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = pts.size > 1;
    from = mid();
  });
  area.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = mid();
    if (Math.hypot(m.x - from.x, m.y - from.y) > 5) moved = true;
    if (!moved) return;
    x += m.x - from.x; if (s > 1) y += m.y - from.y;
    if (pts.size > 1 && from.d) scaleAt(s * m.d / from.d, m.x, m.y); else apply();
    from = m;
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size) { from = mid(); return; }
    if (s === 1 && moved) {
      if (Math.abs(x) > 45) return void go(x < 0 ? 1 : -1);
      x = y = 0; apply(true);
    } else if (!moved && e.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap < 320) { scaleAt(s > 1 ? 1 : 2.6, e.clientX, e.clientY, true); lastTap = 0; } else lastTap = now;
    }
  };
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
  area.addEventListener('wheel', e => { e.preventDefault(); scaleAt(s * Math.exp(-e.deltaY * .0022), e.clientX, e.clientY); }, { passive: false });
  dlg.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === '+' || e.key === '=') scaleAt(s * 1.4, innerWidth / 2, innerHeight / 2, true);
    if (e.key === '-') scaleAt(s / 1.4, innerWidth / 2, innerHeight / 2, true);
  });
  dlg.addEventListener('close', () => { dlg.remove(); onClose?.(); });
  document.body.append(dlg); dlg.showModal(); paint();
}
