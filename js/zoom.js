// Nuotrauka per visą ekraną: priartinimas pirštais, dvigubu palietimu ar ratuku, perbraukimas į kitą.
import { h, picture, imgUrl } from './ui.js';

export function zoom({ count, start = 0, thumb, get, alt, onChange }) {
  let i = start, s = 1, x = 0, y = 0, moved = false, lastTap = 0, from = null;
  const pts = new Map();
  const img = picture(thumb, alt);
  const num = h('span', { class: 'z-num', 'aria-live': 'polite' });
  const arrow = (d, label) => count > 1 && h('button', { class: 'z-arrow ' + (d < 0 ? 'prev' : 'next'), 'aria-label': label, onclick: () => go(i + d) }, d < 0 ? '‹' : '›');
  const area = h('div', { class: 'z-area' }, img);
  const dlg = h('dialog', { class: 'zoom', 'aria-label': alt }, area, arrow(-1, 'Ankstesnė nuotrauka'), arrow(1, 'Kita nuotrauka'), num,
    h('button', { class: 'close', 'aria-label': 'Uždaryti', autofocus: true, onclick: () => dlg.close() }, '×'));

  const apply = smooth => {
    // Priartintos nuotraukos negalima nutempti už ekrano krašto.
    const mx = Math.max(0, (img.offsetWidth * s - area.clientWidth) / 2), my = Math.max(0, (img.offsetHeight * s - area.clientHeight) / 2);
    if (s > 1) { x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); }
    img.style.transition = smooth ? 'transform .25s ease-out' : 'none';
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
  async function go(k) {
    i = (k + count) % count; s = 1; x = y = 0; apply();
    num.textContent = count > 1 ? `${i + 1} / ${count}` : '';
    const my = i, b = await get(i);
    if (b && my === i) img.src = imgUrl(b);
    onChange?.(i);
  }
  const mid = () => { const p = [...pts.values()]; return p.length < 2 ? { ...p[0], d: 0 } : { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }; };
  area.addEventListener('pointerdown', e => {
    area.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) moved = false; else moved = true;
    from = mid();
  });
  area.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = mid();
    if (Math.hypot(m.x - from.x, m.y - from.y) > 6) moved = true;
    if (!moved) return;
    x += m.x - from.x; if (s > 1 || pts.size > 1) y += m.y - from.y;
    if (pts.size > 1 && from.d) scaleAt(s * m.d / from.d, m.x, m.y); else apply();
    from = m;
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size) { from = mid(); return; }
    if (s === 1 && moved) {
      if (count > 1 && Math.abs(x) > 60) return void go(i + (x < 0 ? 1 : -1));
      x = y = 0; apply(true);
    } else if (!moved && e.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap < 320) { scaleAt(s > 1 ? 1 : 2.6, e.clientX, e.clientY, true); lastTap = 0; } else lastTap = now;
    }
  };
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
  area.addEventListener('wheel', e => { e.preventDefault(); scaleAt(s * Math.exp(-e.deltaY * .0022), e.clientX, e.clientY); }, { passive: false });
  dlg.addEventListener('keydown', e => {
    if (count > 1 && e.key === 'ArrowRight') go(i + 1);
    if (count > 1 && e.key === 'ArrowLeft') go(i - 1);
    if (e.key === '+' || e.key === '=') scaleAt(s * 1.4, innerWidth / 2, innerHeight / 2, true);
    if (e.key === '-') scaleAt(s / 1.4, innerWidth / 2, innerHeight / 2, true);
  });
  dlg.addEventListener('close', e => { e.stopPropagation(); dlg.remove(); });
  document.body.append(dlg); dlg.showModal(); go(start);
}
