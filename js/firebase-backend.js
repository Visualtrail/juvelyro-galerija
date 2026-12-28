import * as F from '../vendor/firebase.js';
import { firebaseConfig } from './config.js';

const app = F.initializeApp(firebaseConfig);
const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
auth.languageCode = 'lt';
const fs = F.getFirestore(app);
if (firebaseConfig.emulator) {
  F.connectAuthEmulator(auth, firebaseConfig.emulator.auth, { disableWarnings: true });
  F.connectFirestoreEmulator(fs, '127.0.0.1', firebaseConfig.emulator.firestorePort);
}

const ref = (...p) => F.doc(fs, ...p);
const col = (...p) => F.collection(fs, ...p);
const ms = t => (t && t.toMillis ? t.toMillis() : null);
const rows = async q => (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() }));
const pub = u => u && { uid: u.uid, email: u.email, emailVerified: u.emailVerified };
// Naujesni darbai gauna mažesnį ID, todėl rikiuojasi pirmi be papildomų indeksų.
const newId = () => String(9999999999999 - Date.now()).padStart(13, '0') + '-' + Math.random().toString(36).slice(2, 8);
const toWork = w => ({ ...w, thumb: w.thumb?.toUint8Array(), firstPublishedAt: ms(w.firstPublishedAt), createdAt: ms(w.createdAt) });
const toComment = c => ({ ...c, createdAt: ms(c.createdAt) ?? Date.now() });

async function readImages(id) {
  const r = await rows(F.query(col('works', id, 'images')));
  return r.sort((a, b) => a.i - b.i).map(x => x.data.toUint8Array());
}
async function writeImages(id, images, onProgress) {
  for (let i = 0; i < images.length; i++) {
    onProgress?.(i + 1, images.length);
    await F.setDoc(ref('works', id, 'images', String(i)), { i, data: F.Bytes.fromUint8Array(images[i]) });
  }
}
async function removeImages(id, from, to) {
  for (let i = from; i < to; i++) await F.deleteDoc(ref('works', id, 'images', String(i)));
}

const api = {
  onAuth: cb => F.onAuthStateChanged(auth, u => cb(pub(u))),
  user: () => pub(auth.currentUser),
  signIn: (email, pw) => F.signInWithEmailAndPassword(auth, email, pw),
  signOut: () => F.signOut(auth),
  resetPassword: email => F.sendPasswordResetEmail(auth, email),
  async register({ name, email, pw, note, newsletter }) {
    await F.createUserWithEmailAndPassword(auth, email, pw);
    await api.createProfile({ name, note, newsletter });
    // Jei laiško išsiųsti nepavyko, klientas gali jį išsiųsti iš laukimo ekrano.
    await F.sendEmailVerification(auth.currentUser).catch(() => {});
  },
  async createProfile({ name, note, newsletter }) {
    const r = ref('users', auth.currentUser.uid), base = {
      name, note, email: auth.currentUser.email, status: 'pending', role: 'client',
      emailVerified: auth.currentUser.emailVerified, createdAt: F.serverTimestamp()
    };
    try { await F.setDoc(r, { ...base, newsletter: !!newsletter, newsletterAt: F.serverTimestamp() }); }
    catch (e) {
      if (e.code !== 'permission-denied') throw e;
      // Firebase konsolėje dar senos taisyklės be naujienlaiškių laukų: registracija vis tiek turi pavykti.
      console.warn('Atnaujinkite firestore.rules: sutikimas gauti naujienlaiškius neišsaugotas.');
      await F.setDoc(r, base);
    }
  },
  setNewsletter: on => F.updateDoc(ref('users', auth.currentUser.uid), { newsletter: on, newsletterAt: F.serverTimestamp() }),
  resendVerification: () => F.sendEmailVerification(auth.currentUser),
  async getProfile() {
    const u = auth.currentUser;
    const s = await F.getDoc(ref('users', u.uid));
    if (!s.exists()) return null;
    const p = { uid: u.uid, ...s.data() };
    if (!p.emailVerified) {
      await F.reload(u).catch(() => {});
      if (u.emailVerified) {
        await u.getIdToken(true);
        await F.updateDoc(ref('users', u.uid), { emailVerified: true }).then(() => { p.emailVerified = true; }).catch(() => {});
      }
    }
    return p;
  },
  async deleteAccount(pw) {
    const u = auth.currentUser;
    await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, pw));
    for (const c of await rows(F.query(col('comments'), F.where('uid', '==', u.uid)))) await F.deleteDoc(ref('comments', c.id));
    await F.deleteDoc(ref('users', u.uid));
    await F.deleteUser(u);
  },

  async getPublic() {
    const p = (await F.getDoc(ref('settings', 'public'))).data() || {};
    for (const k of ['logo', 'cover']) if (p[k]) p[k] = p[k].toUint8Array();
    return p;
  },
  getMembers: async () => (await F.getDoc(ref('settings', 'members'))).data() || {},
  async savePublic(p) {
    const d = { ...p };
    for (const k of ['logo', 'cover']) d[k] = p[k] ? F.Bytes.fromUint8Array(p[k]) : null;
    await F.setDoc(ref('settings', 'public'), d);
  },
  saveMembers: m => F.setDoc(ref('settings', 'members'), m),

  async listWorks({ category, after, limit = 12, all } = {}) {
    const c = [];
    if (!all) c.push(F.where('published', '==', true));
    if (category) c.push(F.where('category', '==', category));
    c.push(F.orderBy(F.documentId()));
    if (after) c.push(F.startAfter(after));
    c.push(F.limit(limit + 1));
    const r = (await rows(F.query(col('works'), ...c))).map(toWork);
    return { items: r.slice(0, limit), more: r.length > limit };
  },
  async getWork(id) { const s = await F.getDoc(ref('works', id)); return s.exists() ? toWork({ id, ...s.data() }) : null; },
  async getImage(id, i) { const s = await F.getDoc(ref('works', id, 'images', String(i))); return s.exists() ? s.data().data.toUint8Array() : null; },
  getImages: readImages,
  // old – esamas darbas (redaguojant), images – null, jei nuotraukos nepakito
  async saveWork(old, data, images, onProgress) {
    // Pirmą kartą skelbiamas juodraštis perkeliamas į galerijos pradžią.
    const moving = old && data.published && !old.firstPublishedAt;
    const id = old && !moving ? old.id : newId();
    if (moving && !images) images = await readImages(old.id);
    const { thumb, ...rest } = data;
    const body = { ...rest, updatedAt: F.serverTimestamp() };
    if (thumb) body.thumb = F.Bytes.fromUint8Array(thumb);
    if (images) { await writeImages(id, images, onProgress); body.imageCount = images.length; }
    if (data.published && !old?.firstPublishedAt) body.firstPublishedAt = F.serverTimestamp();
    if (old && !moving) {
      await F.updateDoc(ref('works', id), body);
      if (images) await removeImages(id, images.length, old.imageCount);
    } else {
      await F.setDoc(ref('works', id), { firstPublishedAt: null, createdAt: F.serverTimestamp(), ...body });
      if (moving) { await removeImages(old.id, 0, old.imageCount); await F.deleteDoc(ref('works', old.id)); }
    }
    return id;
  },
  async setPublished(w, published) {
    if (published && !w.firstPublishedAt) {
      const { id, firstPublishedAt, createdAt, updatedAt, ...data } = w;
      return api.saveWork(w, { ...data, published: true }, null);
    }
    await F.updateDoc(ref('works', w.id), { published });
  },
  async deleteWork(w) {
    for (const c of await rows(F.query(col('comments'), F.where('workId', '==', w.id)))) await F.deleteDoc(ref('comments', c.id));
    await removeImages(w.id, 0, w.imageCount);
    await F.deleteDoc(ref('works', w.id));
  },

  listComments: async workId => (await rows(F.query(col('comments'), F.where('workId', '==', workId), F.limit(200))))
    .map(toComment).sort((a, b) => a.createdAt - b.createdAt),
  recentComments: async () => (await rows(F.query(col('comments'), F.orderBy('createdAt', 'desc'), F.limit(100)))).map(toComment),
  async addComment(workId, text, profile) {
    await F.setDoc(F.doc(col('comments')), {
      workId, text, uid: profile.uid, name: profile.name, byAdmin: profile.role === 'admin', createdAt: F.serverTimestamp()
    });
  },
  deleteComment: id => F.deleteDoc(ref('comments', id)),

  listUsers: async () => (await rows(F.query(col('users')))).map(u => ({ ...u, uid: u.id, createdAt: ms(u.createdAt), newsletterAt: ms(u.newsletterAt) }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
  setStatus: (uid, status) => F.updateDoc(ref('users', uid), { status, decidedAt: F.serverTimestamp() })
};
export default api;
