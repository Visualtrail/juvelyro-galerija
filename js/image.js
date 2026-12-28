// Nuotraukos paruošiamos naršyklėje: sumažinamos, pažymimos ir suspaudžiamos,
// kad tilptų į vieną Firestore įrašą (riba – 1 MiB).
const MAX = 900_000;

async function decode(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    const url = URL.createObjectURL(file);
    try { const i = new Image(); i.src = url; await i.decode(); return i; }
    catch { throw Object.assign(new Error('decode'), { userText: `Nepavyko atidaryti „${file.name}“. Naudokite JPG, PNG arba WebP nuotrauką.` }); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
}
function draw(src, long) {
  const w = src.naturalWidth || src.width, hh = src.naturalHeight || src.height;
  const k = Math.min(1, long / Math.max(w, hh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
async function encode(c, max) {
  for (let q = .88; ; q -= .08) {
    if (q < .45) { c = draw(c, Math.max(c.width, c.height) * .8); q = .8; }
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    if (b.size <= max) return new Uint8Array(await b.arrayBuffer());
  }
}
async function mark(c, text) {
  const g = c.getContext('2d');
  const s = Math.round(Math.max(c.width, c.height) * .02);
  await document.fonts.load(`${s}px "Tenor Sans"`, text).catch(() => {});
  g.font = `${s}px "Tenor Sans", sans-serif`;
  g.textAlign = 'right'; g.textBaseline = 'bottom';
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = s * .4;
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.fillText(text, c.width - s * 1.1, c.height - s);
  g.shadowBlur = 0;
}
// Darbo fono atspalvis – iš nuotraukos kraštų spalvos
function tintOf(c) {
  const n = 16, s = document.createElement('canvas'); s.width = s.height = n;
  const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data; let r = 0, gg = 0, b = 0, k = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (x < 2 || y < 2 || x > 13 || y > 13) { const i = (y * n + x) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; k++; }
  r /= k * 255; gg /= k * 255; b /= k * 255;
  const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), D = mx - mn;
  let hue = 262;
  if (D > .02) hue = (mx === r ? ((gg - b) / D + 6) % 6 : mx === gg ? (b - r) / D + 2 : (r - gg) / D + 4) * 60;
  return `hsl(${Math.round(hue)} ${Math.round(Math.min(26, 8 + D * 90))}% 88%)`;
}
export async function prepare(file, watermark) {
  const src = await decode(file);
  const c = draw(src, 2000);
  src.close?.();
  const tint = tintOf(c);
  if (watermark) await mark(c, watermark);
  return { data: await encode(c, MAX), thumb: await encode(draw(c, 720), 90_000), w: c.width, h: c.height, tint };
}
// Kai pirmąja nuotrauka tampa jau įkelta – perskaičiuojame miniatiūrą
export async function cover(bytes) {
  const src = await decode(new Blob([bytes]));
  const c = draw(src, 2000);
  return { thumb: await encode(draw(c, 720), 90_000), w: c.width, h: c.height, tint: tintOf(c) };
}

// Pirmo puslapio nuotrauka
export async function coverPhoto(file) { return encode(draw(await decode(file), 1600), 600_000); }
// Logotipas: PNG su permatomu fonu, apkarpytas iki turinio
export async function logoImage(file) {
  const src = await decode(file), sw = src.naturalWidth || src.width || 600, sh = src.naturalHeight || src.height || 200;
  for (let long = 640; ; long *= .8) {
    const k = Math.min(1, long / Math.max(sw, sh)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw Object.assign(new Error('empty'), { userText: 'Šis paveikslėlis tuščias.' });
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, -x0, -y0);
    const b = await new Promise(r => o.toBlob(r, 'image/png'));
    if (b.size <= 150_000) return new Uint8Array(await b.arrayBuffer());
  }
}
