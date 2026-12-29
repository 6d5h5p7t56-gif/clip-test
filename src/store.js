// Everything lives on this device: clips, projects, scripts and settings.
const NAMES = ['clips', 'projects', 'scripts', 'kv'];
const db = new Promise((ok, no) => {
  const r = indexedDB.open('clips', 1);
  r.onupgradeneeded = () => NAMES.forEach((n) => r.result.createObjectStore(n));
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const run = async (name, mode, fn) => {
  const d = await db;
  return new Promise((ok, no) => {
    const t = d.transaction(name, mode), q = fn(t.objectStore(name));
    t.oncomplete = () => ok(q.result);
    t.onerror = t.onabort = () => no(t.error || new Error('Storage is full'));
  });
};
export const get = (name, k) => run(name, 'readonly', (s) => s.get(k));
export const all = (name) => run(name, 'readonly', (s) => s.getAll());
export const put = (name, v, k = v.id) => run(name, 'readwrite', (s) => s.put(v, k));
export const del = (name, k) => run(name, 'readwrite', (s) => s.delete(k));
export const uid = () => crypto.randomUUID().slice(0, 8);
