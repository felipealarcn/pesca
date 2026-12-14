// Almacenamiento local (IndexedDB). Todo se guarda en el teléfono.
let _db;
function abrir() {
  if (_db) return _db;
  _db = new Promise((res, rej) => {
    const r = indexedDB.open('pesca', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('personas', { keyPath: 'id' });
      d.createObjectStore('visitas', { keyPath: 'id' });
      d.createObjectStore('actividades', { keyPath: 'id' });
      d.createObjectStore('meta', { keyPath: 'k' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return _db;
}
async function correr(store, modo, fn) {
  const d = await abrir();
  return new Promise((res, rej) => {
    const t = d.transaction(store, modo);
    const rq = fn(t.objectStore(store));
    t.oncomplete = () => res(rq && rq.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const todos = s => correr(s, 'readonly', o => o.getAll());
export const poner = (s, v) => correr(s, 'readwrite', o => o.put(v));
export const borrar = (s, k) => correr(s, 'readwrite', o => o.delete(k));
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() :
  'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
export async function leerMeta() {
  const out = {};
  for (const m of await todos('meta')) out[m.k] = m.v;
  return out;
}
export const guardarMeta = (k, v) => poner('meta', { k, v });
