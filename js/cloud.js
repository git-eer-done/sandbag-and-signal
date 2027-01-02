// Saves and layouts on every device by themselves, through the player's own GitHub account. Off until the player turns it on. Each layout and save
// is one file in an unlisted gist, and only files that changed are sent or fetched.
const API = 'https://api.github.com', NOTE = 'Sandbag & Signal: saves and layouts', MAX = 900000;
const hash = s => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'x';
export const nameOf = (k, id) => `${k}-${slug(id)}-${hash(String(id)).slice(0, 5)}.json`;
// What differs between this device, the cloud and the last time they agreed. Items: { file: { at, text } }; seen: { file: hash }.
export function plan(here, there, seen) {
  const up = {}, down = {}, next = {}; for (const f of new Set([...Object.keys(here), ...Object.keys(there)])) { const a = here[f], b = there[f], ha = a && hash(a.text), hb = b && hash(b.text); if (ha && ha === hb) { next[f] = ha; continue; }
    if (a && !b) { if (seen[f] === ha) down[f] = null; else { up[f] = a.text; next[f] = ha; } continue; } if (b && !a) { if (seen[f] === hb) up[f] = null; else { down[f] = b; next[f] = hb; } continue; }
    const mine = seen[f] !== ha, theirs = seen[f] !== hb; if (mine && (!theirs || a.at >= b.at)) { up[f] = a.text; next[f] = ha; } else { down[f] = b; next[f] = hb; } } return { up, down, next };
}
const parse = t => { try { const q = JSON.parse(t); return q?.g === 'ss' ? { at: +q.at || 0, text: t } : null; } catch { return null; } };
export class Cloud {
  constructor(token, id, seen = {}, f = (...a) => fetch(...a)) { Object.assign(this, { token, id, seen, f, sent: 0, got: 0 }); }
  async call(path, o = {}) { const r = await this.f(API + path, { ...o, cache: 'no-store', credentials: 'omit', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}`, ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }); if (r.status === 401) throw new Error('GitHub did not accept that token'); if (r.status === 403 || r.status === 429) throw new Error('GitHub asks us to wait, or the token may not write gists'); if (r.status === 404) throw new Error('missing'); if (!r.ok) throw new Error(`GitHub answered ${r.status}`); return r.json(); }
  async find() { for (let p = 1; p < 4; p++) { const l = await this.call(`/gists?per_page=100&page=${p}`), g = l.find(q => q.description === NOTE); if (g) return g.id; if (l.length < 100) return null; } return null; }
  async open() { if (this.id) return; this.id = await this.find(); if (!this.id) this.id = (await this.call('/gists', { method: 'POST', body: JSON.stringify({ description: NOTE, public: false, files: { 'about.txt': { content: 'Kept by the game Sandbag & Signal. Deleting this gist turns syncing off.' } } }) })).id; }
  async sync(here) {
    await this.open(); let g; try { g = await this.call('/gists/' + this.id); } catch (e) { if (e.message !== 'missing') throw e; this.id = null; this.seen = {}; await this.open(); g = await this.call('/gists/' + this.id); }
    const there = {}; for (const [n, q] of Object.entries(g.files || {})) { if (!/^(layout|save|book)-.*\.json$/.test(n)) continue; let t = q.content; if (q.truncated) { const r = await this.f(q.raw_url, { cache: 'no-store', credentials: 'omit' }); if (!r.ok) continue; t = await r.text(); } const v = parse(t); if (v) there[n] = v; }
    this.before?.(there, here); const ok = Object.fromEntries(Object.entries(here).filter(([, v]) => v.text.length < MAX)), big = Object.keys(here).length - Object.keys(ok).length, p = plan(ok, there, this.seen), n = Object.keys(p.up).length; if (n) await this.call('/gists/' + this.id, { method: 'PATCH', body: JSON.stringify({ files: Object.fromEntries(Object.entries(p.up).map(([f, t]) => [f, t === null ? null : { content: t }])) }) });
    this.seen = p.next; this.sent = n; this.got = Object.keys(p.down).length; return { ...p, big };
  }
}
