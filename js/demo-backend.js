// Demonstraciniai duomenys, kol neįrašyti Firebase raktai. Niekur nesaugomi.
import { facets, shade, DEFAULTS } from './ui.js';

const DAY = 864e5, now = Date.now();
const admin = { uid: 'admin', name: 'Juvelyras', email: 'juvelyras@pavyzdys.lt', role: 'admin', status: 'approved', emailVerified: true, note: '', createdAt: now - 90 * DAY };
const client = { uid: 'c1', name: 'Rūta K.', email: 'ruta@pavyzdys.lt', role: 'client', status: 'approved', emailVerified: true, note: 'Pirkau sužadėtuvių žiedą pavasarį.', createdAt: now - 40 * DAY, newsletter: true, newsletterAt: now - 40 * DAY };
const users = [
  { uid: 'c2', name: 'Tomas Petrauskas', email: 'tomas@pavyzdys.lt', role: 'client', status: 'pending', emailVerified: true, note: 'Rekomendavo Rūta, ieškau vestuvinių žiedų.', createdAt: now - 2 * 36e5, newsletter: true, newsletterAt: now - 2 * 36e5 },
  { uid: 'c3', name: 'Info Gold', email: 'info@pavyzdys.com', role: 'client', status: 'pending', emailVerified: false, note: '', createdAt: now - DAY },
  client, admin
];
let pub = { ...DEFAULTS.public }, mem = { ...DEFAULTS.members, telegram: 'pavyzdys', contacts: { phone: '+370 600 00000', email: 'juvelyras@pavyzdys.lt', address: 'Pavyzdžio g. 1, Vilnius', hours: 'I–V 10–18 val.', instagram: '@pavyzdys', facebook: 'pavyzdys' } };
let current = location.pathname.endsWith('admin.html') ? admin : null;
const subs = [];

function ellipse(g, x, y, rx, ry, w, hue) {
  const gr = g.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
  const m = { gold: ['#8d6a3a', '#f3dfb4', '#b48a4c', '#fbf0d2', '#7d5b2e'], silver: ['#7c7f8c', '#f6f7fb', '#a3a7b5', '#ffffff', '#6d707e'], rose: ['#8f5a4e', '#f6d8cd', '#bd8172', '#fdeae2', '#7d4a40'] }[hue];
  m.forEach((c, i) => gr.addColorStop(i / 4, c));
  g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke();
}
function stone(g, x, y, r, light, tone, sq = 1) {
  g.save(); g.translate(x, y); g.scale(r, r * sq); g.rotate(.2);
  g.shadowColor = 'rgba(43,29,51,.35)'; g.shadowBlur = r * .25; g.beginPath(); g.arc(0, 0, .97, 0, 7); g.fillStyle = '#ccc'; g.fill(); g.shadowBlur = 0; g.shadowColor = 'transparent';
  for (const f of facets()) { g.fillStyle = shade(f, light); g.strokeStyle = g.fillStyle; g.lineWidth = .008; g.beginPath(); f.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); g.stroke(); }
  g.globalCompositeOperation = 'multiply'; g.fillStyle = tone; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
}
async function art(kind, bg, metal, tone, w, hh, v = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d');
  const b = g.createRadialGradient(w * .35, hh * .25, 0, w / 2, hh / 2, hh * .9); b.addColorStop(0, bg[0]); b.addColorStop(1, bg[1]); g.fillStyle = b; g.fillRect(0, 0, w, hh);
  const x = w / 2, y = hh / 2, u = Math.min(w, hh) / 10, L = -2.2 + v;
  const sh = (sx, sy, rx, ry) => { g.save(); g.filter = 'blur(22px)'; g.fillStyle = 'rgba(43,29,51,.28)'; g.beginPath(); g.ellipse(sx, sy, rx, ry, 0, 0, 7); g.fill(); g.restore(); };
  if (kind === 'ring') { sh(x, y + 3.9 * u, 2.6 * u, .5 * u); ellipse(g, x, y + 1.1 * u, 2.6 * u, 2.7 * u, .42 * u, metal); if (v) { stone(g, x - 1.35 * u, y - 1.3 * u, .5 * u, L, tone); stone(g, x + 1.35 * u, y - 1.3 * u, .5 * u, L, tone); } stone(g, x, y - 1.9 * u, 1.25 * u, L, tone); }
  if (kind === 'band') { sh(x, y + 3 * u, 3 * u, .5 * u); ellipse(g, x - 1.1 * u, y, 2.2 * u, 2.5 * u, .62 * u, metal); ellipse(g, x + 1.3 * u, y + .5 * u, 2 * u, 2.3 * u, .4 * u, metal); }
  if (kind === 'ear') for (const s of [-1, 1]) { const ex = x + s * 1.8 * u; ellipse(g, ex, y - 2.4 * u, .5 * u, .9 * u, .12 * u, metal); stone(g, ex, y - .9 * u, .5 * u, L, '#fff'); stone(g, ex, y + 1.4 * u, 1.05 * u, L, tone, 1.5); }
  if (kind === 'pend') { g.save(); g.lineWidth = .09 * u; g.strokeStyle = metal === 'gold' ? '#b48a4c' : '#a3a7b5'; g.setLineDash([.14 * u, .07 * u]); g.beginPath(); g.moveTo(x - 3.2 * u, 0); g.quadraticCurveTo(x - 1.6 * u, y - .5 * u, x, y - .1 * u); g.quadraticCurveTo(x + 1.6 * u, y - .5 * u, x + 3.2 * u, 0); g.stroke(); g.restore(); ellipse(g, x, y + .1 * u, .25 * u, .3 * u, .1 * u, metal); ellipse(g, x, y + 1.9 * u, 1.45 * u, 1.55 * u, .16 * u, metal); stone(g, x, y + 1.9 * u, 1.3 * u, L, tone); }
  if (kind === 'brace') { sh(x, y + 2.2 * u, 3.4 * u, .5 * u); ellipse(g, x, y, 3.5 * u, 2 * u, .22 * u, metal); for (let i = 0; i < 9; i++) { const a = .35 + i * .305; stone(g, x + Math.cos(a) * 3.5 * u, y + Math.sin(a) * 2 * u, .42 * u, L + i * .3, tone); } }
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  return new Uint8Array(await blob.arrayBuffer());
}
const SEED = [
  ['Rytmečio žiedas', 'Žiedai', '585 geltonas auksas, morganitas', 'Aukšta karūnėlė akmenį iškelia taip, kad šviesa jį pasiekia iš visų pusių.', 'available', 'ring', ['#f3e6e8', '#d9bfc8'], 'gold', '#f6c9d2', 1000, 1250, 1],
  ['Lašai', 'Auskarai', 'Sidabras 925, žalias turmalinas', 'Lengvi, kasdien nešiojami auskarai. Ilgis 34 mm.', 'order', 'ear', ['#e4ece8', '#b9ccc4'], 'silver', '#9fcdb8', 1000, 1000, 3],
  ['Šerkšnas', 'Pakabukai', '750 baltas auksas, tanzanitas', 'Akmuo įstatytas į ploną apvadą, todėl ant kaklo atrodo beveik be metalo.', 'available', 'pend', ['#e3e6f2', '#b7c0dc'], 'silver', '#a9b4ec', 1000, 1333, 6],
  ['Dviese', 'Žiedai', '585 rausvas auksas', 'Vestuvinių žiedų pora. Vidinėje pusėje galima graviruoti datą ar vardus.', 'order', 'band', ['#efe7ee', '#cbb9cb'], 'rose', '#fff', 1200, 900, 12],
  ['Upė', 'Apyrankės', '585 geltonas auksas, devyni safyrai', 'Akmenys parinkti nuo šviesiausio iki tamsiausio.', 'sold', 'brace', ['#e6e9ee', '#bcc6d2'], 'gold', '#8fb0e0', 1200, 900, 21],
  ['Trejybė', 'Žiedai', 'Platina, trys briliantai', 'Centrinis akmuo 0,70 ct, šoniniai po 0,15 ct.', 'available', 'ring', ['#ecebf1', '#c3bfd0'], 'silver', '#ffffff', 1000, 1250, 30, .5],
  ['Vakaro lašai', 'Auskarai', '585 geltonas auksas, granatas', 'Pora prie vakarinės suknelės, užsegimas su saugikliu.', 'available', 'ear', ['#efe0e4', '#c9a5b2'], 'gold', '#d06a86', 1000, 1250, 44]
];
const rid = t => String(9999999999999 - t).padStart(13, '0') + '-' + Math.random().toString(36).slice(2, 6);
let works;
const ready = (async () => {
  works = await Promise.all(SEED.map(async ([title, category, materials, description, availability, kind, bg, metal, tone, w, hh, age, v]) => {
    const t = now - age * DAY, img = await art(kind, bg, metal, tone, w, hh, v);
    const extra = await art(kind, [bg[1], bg[0]], metal, tone, w, hh, 1.3);
    return { id: rid(t), title, category, materials, description, availability, published: true, firstPublishedAt: t, createdAt: t, w, h: hh, tint: bg[0], thumb: img, imgs: [img, extra], imageCount: 2 };
  }));
})();
let comments = [];
ready.then(() => {
  comments = [
    { id: 'k1', workId: works[0].id, uid: 'c1', name: client.name, text: 'Labai gražus! Ar galima tokį patį su žalsvu akmeniu?', createdAt: now - 5 * 36e5 },
    { id: 'k2', workId: works[0].id, uid: 'admin', name: admin.name, byAdmin: true, text: 'Taip, turiu du tinkamus turmalinus. Parašykite, atsiųsiu nuotraukas.', createdAt: now - 4 * 36e5 },
    { id: 'k3', workId: works[2].id, uid: 'c1', name: client.name, text: 'Koks grandinėlės ilgis?', createdAt: now - 3 * DAY }
  ];
});
const say = u => { current = u; subs.forEach(f => f(api.user())); };
const strip = w => { const { imgs, ...r } = w; return { ...r }; };
const fail = t => { throw Object.assign(new Error(t), { userText: t }); };

const api = {
  onAuth(cb) { subs.push(cb); setTimeout(() => cb(api.user())); },
  user: () => current && { uid: current.uid, email: current.email, emailVerified: current.emailVerified },
  async signIn(email) { say(users.find(u => u.email === email) || client); },
  async signOut() { say(null); },
  async resetPassword() {},
  async register({ name, email, note, newsletter }) { const u = { uid: 'n' + Date.now(), name, email, note, status: 'pending', role: 'client', emailVerified: false, createdAt: Date.now(), newsletter, newsletterAt: Date.now() }; users.unshift(u); say(u); },
  async createProfile() {}, async setNewsletter(on) { Object.assign(current, { newsletter: on, newsletterAt: Date.now() }); },
  async resendVerification() {},
  getProfile: async () => current,
  async deleteAccount() { users.splice(users.indexOf(current), 1); say(null); },
  getPublic: async () => pub, getMembers: async () => mem,
  async savePublic(p) { pub = p; }, async saveMembers(m) { mem = m; },
  async listWorks({ category, after, limit = 12, all } = {}) {
    await ready;
    const r = works.filter(w => (all || w.published) && (!category || w.category === category) && (!after || w.id > after)).sort((a, b) => (a.id < b.id ? -1 : 1));
    return { items: r.slice(0, limit).map(strip), more: r.length > limit };
  },
  async getWork(id) { await ready; const w = works.find(x => x.id === id); return w ? strip(w) : null; },
  getImage: async (id, i) => works.find(w => w.id === id)?.imgs[i] || null,
  getImages: async id => works.find(w => w.id === id).imgs,
  async saveWork(old, data, images) {
    const prev = old && works.find(w => w.id === old.id);
    const w = { ...(prev || { createdAt: Date.now(), firstPublishedAt: null }), ...data };
    if (images) { w.imgs = images; w.imageCount = images.length; }
    if (!prev || (data.published && !prev.firstPublishedAt)) w.id = rid(Date.now());
    if (data.published && !w.firstPublishedAt) w.firstPublishedAt = Date.now();
    works = works.filter(x => x !== prev).concat(w);
    return w.id;
  },
  async setPublished(w, published) { return api.saveWork(w, { published }, null); },
  async deleteWork(w) { works = works.filter(x => x.id !== w.id); comments = comments.filter(c => c.workId !== w.id); },
  listComments: async id => comments.filter(c => c.workId === id).sort((a, b) => a.createdAt - b.createdAt),
  recentComments: async () => { await ready; return [...comments].sort((a, b) => b.createdAt - a.createdAt); },
  async addComment(workId, text, p) { if (!text) fail('Tuščias komentaras.'); comments.push({ id: 'k' + Date.now(), workId, text, uid: p.uid, name: p.name, byAdmin: p.role === 'admin', createdAt: Date.now() }); },
  async deleteComment(id) { comments = comments.filter(c => c.id !== id); },
  listUsers: async () => users.map(u => ({ ...u })),
  async setStatus(uid, status) { users.find(u => u.uid === uid).status = status; }
};
export default api;
