// Checks one posted challenge score. Reads the post from the environment, never from a command line, and prints only its own words.
import { readResult, possible } from '../js/contest.js';
const t = `${process.env.TITLE || ''} ${(process.env.BODY || '').slice(0, 4000)}`, r = readResult(t), why = !r ? 'No complete result code was found in this post.' : possible(r);
const bad = r && /(fuck|shit|cunt|nigg|fagg|rape|hitler|nazi)/i.test(r.name) ? 'Please choose another name.' : '';
console.log(JSON.stringify(why || bad ? { ok: false, say: `This score was not added: ${why || bad}` } : { ok: true, say: `Checked and added: ${r.name}, ${r.score} points for ${r.key}. The counts add up and are possible in that battle.` }));
process.exit(0);
