// Which saves belong together. Every game you start is a session with its own id, kept inside each of its saves:
// the one you named, the automatic one, and the recovery points. The Save Game screen shows one row for each session.
export const newSid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// Saves from before sessions existed each count as their own.
export const sidOf = s => s.sid || 's:' + s.id;
export const isAuto = s => /^auto/.test(s.id), isSnap = s => /^snap/.test(s.id), isNamed = s => !/^(auto|snap|print)/.test(s.id);
// One entry for each session: `main` is the save you made, `auto` the automatic one if you played on after it. Newest first.
export function sessions(list, prof = '') {
  const m = new Map(), mine = list.filter(s => (s.prof || '') === prof).sort((a, b) => b.at - a.at);
  for (const s of mine) if (isNamed(s)) { const k = sidOf(s), key = m.has(k) ? 's:' + s.id : k; m.set(key, { sid: k, main: s, auto: null }); }
  for (const s of mine) if (isAuto(s)) { const k = sidOf(s), r = m.get(k); if (!r) m.set(k, { sid: k, main: null, auto: s }); else if (!r.auto && !(r.main && r.main.at >= s.at)) r.auto = s; }
  const l = [...m.values()]; for (const r of l) { r.top = r.auto || r.main; r.at = r.top.at; } return l.sort((a, b) => b.at - a.at);
}
export const named = (list, sid) => list.find(s => isNamed(s) && sidOf(s) === sid);
// Sessions you saved yourself, and Ironman sieges, keep an automatic save of their own. All others share one, so quick tries do not pile up.
export const autoId = (list, sid, prof, iron) => iron || named(list, sid) || list.some(s => s.id === 'auto.' + sid) ? 'auto.' + sid : 'auto' + prof;
// When another battle needs the shared place, one you spent a minute or more on moves to a place of its own. The last three such battles stay.
export const worth = s => !!s && ((s.t || 0) >= 60 || !!s.iron);
export const crowd = (list, prof = '', most = 3) => list.filter(s => /^auto\./.test(s.id) && !s.iron && (s.prof || '') === prof && !named(list, sidOf(s))).sort((a, b) => b.at - a.at).slice(most).map(s => s.id);
// What a fresh save of a session makes unnecessary.
export const spent = (list, sid, points, keep) => list.filter(s => sidOf(s) === sid && s.id !== keep && (isAuto(s) || points && isSnap(s))).map(s => s.id);
// Three recovery points in turn: an empty place first, then the oldest.
export function slot(list) { const l = list.filter(isSnap); for (let i = 0; i < 3; i++) if (!l.some(s => s.id === 'snap' + i)) return 'snap' + i; return l.sort((a, b) => a.at - b.at)[0].id; }
export function freeName(name, list) { const has = n => list.some(s => isNamed(s) && s.name === n); if (!has(name)) return name; const base = name.replace(/ \d+$/, '').slice(0, 36); let i = 2; while (has(`${base} ${i}`)) i++; return `${base} ${i}`; }

// ---------- saved layouts ----------
// Saving again in the same session updates its layout. The list is never cut behind your back: when it is full, nothing is added and you are told.
export const MOST = 60, pid = () => Math.random().toString(36).slice(2, 10);
const own = (n, l) => { const has = q => l.some(p => p.n === q); if (!has(n)) return n; const b = n.replace(/ \d+$/, '').slice(0, 36); let i = 2; while (has(`${b} ${i}`)) i++; return `${b} ${i}`; };
export function putPrint(list, e, { copy = false, most = MOST } = {}) {
  const l = list.slice(), i = copy ? -1 : l.findIndex(q => e.sid && q.sid === e.sid || e.pid && q.pid === e.pid); if (i >= 0) { const n = e.n && e.pid && e.n !== l[i].n ? own(e.n, l.filter((_, j) => j !== i)) : l[i].n; l[i] = { ...l[i], ...e, n }; return { list: l, n, how: 'updated' }; }
  const twin = l.find(q => q.code === e.code); if (twin && !copy) return { list: l, n: twin.n, how: 'same' }; if (l.length >= most) return { list: l, n: '', how: 'full' };
  if (copy) for (const q of l) if (q.sid === e.sid) delete q.sid; const n = own(e.n, l); l.push({ ...e, n }); return { list: l, n, how: 'added' };
}
export function renamePrint(list, i, n) { const l = list.slice(); n = n.trim().slice(0, 40); if (!l[i] || !n || n === l[i].n) return l; l[i] = { ...l[i], n: own(n, l.filter((_, j) => j !== i)), at: Date.now() }; return l; }
