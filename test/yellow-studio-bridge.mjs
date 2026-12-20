import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const listeners = new Map(), window = {BL:{},location:{search:'?studioOrigin=https%3A%2F%2Fexample.chatgpt.site'}, addEventListener:(type,fn)=>listeners.set(type,fn)};
vm.runInNewContext(readFileSync(new URL('../src/js/yellow-studio-bridge.js',import.meta.url),'utf8'),{window,URL,URLSearchParams});
const bridge = window.BL.yellowStudio; const nonce = 'a'.repeat(48), popup = {closed:false};
let now = 100000, seq = 0;
const r = bridge.receiver(nonce,popup,()=>now);
function packet(id, overrides={}, eventOverrides={}) {
  return {origin:bridge.STUDIO_ORIGIN,source:popup,data:{type:'yellow-studio:state', nonce, id, sentAt:now, seq:seq++, expiresAt:id==='default'?null:now+25000,...overrides},...eventOverrides};
}
assert.equal(bridge.STUDIO_ORIGIN,'https://example.chatgpt.site'); assert.equal(bridge.studioOrigin('https://example.chatgpt.site.evil.invalid'),null); assert.equal(bridge.studioOrigin('http://example.chatgpt.site'),null); assert.equal(bridge.studioOrigin('https://user@example.chatgpt.site'),null); assert.equal(bridge.studioOrigin('https://example.chatgpt.site/path'),null);
assert.equal(bridge.IDS.length,23); assert.equal(new Set(bridge.IDS).size,23);
assert.equal(r.current(),'default'); assert.equal(r.connected(),false);
for (const id of bridge.IDS) { now++; assert(r.receive(packet(id))); assert.equal(r.current(),id); assert(r.connected()); }
now++; assert(!r.receive(packet('og',{}, {origin:'https://evil.invalid'}))); assert(!r.receive(packet('og',{}, {source:{}}))); assert(!r.receive(packet('og',{nonce:'b'.repeat(48)}))); assert(!r.receive(packet('unknown'))); assert(!r.receive(packet('og',{sentAt:now-6001}))); assert(!r.receive(packet('og',{expiresAt:now+30001}))); assert(!r.receive(packet('og',{expiresAt:now}))); assert(!r.receive(packet('default',{expiresAt:now+1})));
const good = packet('og'); assert(r.receive(good)); assert(!r.receive(good));
now+=5999; assert.equal(r.current(),'og'); now++; assert.equal(r.current(),'default'); assert(!r.connected());
now++; assert(r.receive(packet('smoking',{expiresAt:now+500}))); now+=500; assert.equal(r.current(),'default');
now++; assert(r.receive(packet('cool'))); popup.closed=true; assert.equal(r.current(),'default');
console.log('PASS: all 23 valid IDs; invalid origin/source/nonce/id/timestamp/lease, replay, timeout, expiry and closed-popup reset.');
