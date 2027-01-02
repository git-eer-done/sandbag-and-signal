// Talks to the iPhone and iPad app around the game, when there is one. In a browser none of this exists and nothing changes.
import { G } from './util.js';
const h = globalThis.webkit?.messageHandlers?.native, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
if (h) {
  const call = (k, o = {}) => h.postMessage({ k, ...o });
  G.native = { speak: async text => un64(await call('speak', { text })), translate: (text, to) => call('translate', { text, to }), tap: kind => call('tap', { kind }).catch(() => { }), state: null };
  // Heat, battery and Low Power Mode, straight from the device. Sent once at the start and again whenever one of them changes.
  globalThis.ssNative = s => { G.native.state = s; G.onNative?.(s); }; call('state').then(s => globalThis.ssNative(s)).catch(() => { });
}
