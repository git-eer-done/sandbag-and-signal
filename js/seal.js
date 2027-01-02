// A seal on the one save of an Ironman siege. The key is made on this device and can never be read out, so a save that was edited, copied back
// from earlier or moved here from elsewhere no longer matches. Nobody is locked out: the siege goes on, but its seal is broken and it earns no honors.
const sub = globalThis.crypto?.subtle, enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const DB = 'sandbag-seal'; let db = null;
const open = () => db ? Promise.resolve(db) : new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(db = r.result); r.onerror = r.onblocked = () => no(r.error || new Error('blocked')); });
export const shelf = { get: k => open().then(d => new Promise((ok, no) => { const q = d.transaction('k').objectStore('k').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); })), set: (k, v) => open().then(d => new Promise((ok, no) => { const t = d.transaction('k', 'readwrite'); t.objectStore('k').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); })), side: { get: k => { try { return JSON.parse(localStorage.getItem('ss.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('ss.' + k, JSON.stringify(v)); } catch { } } } };
const plain = d => { const { seal, ...r } = d; void seal; return JSON.stringify(r); };
async function key(s) { let k = await s.get('key'); if (!k) { k = await sub.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); await s.set('key', k); } return k; }
const mac = async (s, run, n, d) => hex(await sub.sign('HMAC', await key(s), enc.encode(`${run}|${n}|${hex(await sub.digest('SHA-256', enc.encode(plain(d))))}`)));
// The count goes up with every stored save and is written down in two places, so an older copy is recognized.
export async function seal(d, run, s = shelf) { if (!sub) return null; const n = Math.max((await s.get('n:' + run)) || 0, s.side.get('n_' + run) || 0) + 1; return { run, n, m: await mac(s, run, n, d) }; }
// Called once the save is really stored. A device that dies in between leaves the save before it valid.
export async function landed(q, s = shelf) { if (!q) return; const n = Math.max(q.n, (await s.get('n:' + q.run)) || 0, s.side.get('n_' + q.run) || 0); await s.set('n:' + q.run, n); s.side.set('n_' + q.run, n); }
// 'ok', or why not: 'none' (never sealed), 'changed' (edited, or made on another device), 'old' (an earlier copy was put back).
export async function check(d, s = shelf) { if (!sub) return 'ok'; const q = d?.seal; if (!q?.run) return 'none'; if (await mac(s, q.run, q.n, d) !== q.m) return 'changed'; return q.n < Math.max((await s.get('n:' + q.run)) || 0, s.side.get('n_' + q.run) || 0) ? 'old' : 'ok'; }
export const WHY = { none: 'this save was never sealed', changed: 'the save was changed outside the game, or comes from another device', old: 'an earlier copy was put back' };
