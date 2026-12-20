// YellowBrokeIt's opt-in personal Studio connection. No account tokens or network polling.
(() => {
  'use strict';
  const BL = window.BL;
  // Private Site address is supplied at runtime, never baked into the public fork.
  const studioOrigin = value => {
    try {
      const u = new URL(value);
      if (u.protocol !== 'https:' || !u.hostname.endsWith('.chatgpt.site') || u.username || u.password || u.port || u.pathname !== '/' || u.search || u.hash) return null;
      return u.origin;
    } catch { return null; }
  };
  const STUDIO_ORIGIN = studioOrigin(new URLSearchParams(window.location?.search || '').get('studioOrigin'));
  const GAME_ORIGIN = 'https://yellowbrokeit.github.io';
  const IDS = Object.freeze(['default','og','angry','shy','sad','cool','musician','scientist','batman','skeptical','blanket','tearful','mcdonalds','thinking','fence','ice-warrior','smoking','shocked','laser-eyes','closed-eyes','boxer','crying-falling','flames']);
  const allowed = new Set(IDS), MAX_GAP = 6000, MAX_LEASE = 30000;
  // The host binds a single popup, with an unguessable nonce for this session.
  function receiver(nonce, popup, clock = Date.now) {
    if (!STUDIO_ORIGIN || !/^[0-9a-f]{32,64}$/.test(nonce) || !popup) throw new Error('Invalid Studio pairing');
    let id = 'default', last = -Infinity, expires = 0, lastSent = -Infinity, lastSeq = -1;
    function reset() { id = 'default'; expires = 0; last = -Infinity; }
    function receive(event) {
      const p = event?.data, now = clock();
      if (event?.origin !== STUDIO_ORIGIN || event.source !== popup || !p || p.type !== 'yellow-studio:state' || p.nonce !== nonce || !allowed.has(p.id)) return false;
      if (!Number.isSafeInteger(p.seq) || p.seq < 0 || !Number.isSafeInteger(p.sentAt) || p.sentAt < now - MAX_GAP || p.sentAt > now + 1500) return false;
      // Reject duplicate and out-of-order packets, while allowing an explicitly
      // reconnected Studio popup to reload with a new in-page sequence counter.
      if (p.sentAt < lastSent || (p.sentAt === lastSent && p.seq <= lastSeq)) return false;
      if (p.id === 'default') { if (p.expiresAt !== null) return false; expires = 0; }
      else {
        if (!Number.isSafeInteger(p.expiresAt) || p.expiresAt <= now || p.expiresAt > now + MAX_LEASE) return false;
        expires = p.expiresAt;
      }
      lastSent = p.sentAt; lastSeq = p.seq; last = now; id = p.id;
      return true;
    }
    function current() {
      const now = clock();
      if (popup.closed || now - last >= MAX_GAP || (id !== 'default' && expires <= now)) reset();
      return id;
    }
    return { receive, current, reset, connected: () => { current(); return Number.isFinite(last); } };
  }
  let popup = null, link = null;
  window.addEventListener('message', event => { if (link) link.receive(event); });
  function disconnect() { if (link) link.reset(); link = null; popup = null; }
  function connect() {
    if (!STUDIO_ORIGIN || window.location.origin !== GAME_ORIGIN) return false;
    if (!window.crypto?.getRandomValues) return false;
    const nonce = Array.from(window.crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2,'0')).join('');
    const target = STUDIO_ORIGIN + '/#ooga-pair=' + nonce + '&ooga-origin=' + encodeURIComponent(GAME_ORIGIN);
    disconnect();
    const opened = window.open(target, '_blank');
    if (!opened) return false;
    popup = opened; link = receiver(nonce, popup);
    return true;
  }
  window.addEventListener('pagehide', disconnect);
  BL.yellowStudio = Object.freeze({ IDS, STUDIO_ORIGIN, GAME_ORIGIN, studioOrigin, receiver, connect, disconnect, current: () => link?.current() || 'default', connected: () => !!link?.connected() });
})();
