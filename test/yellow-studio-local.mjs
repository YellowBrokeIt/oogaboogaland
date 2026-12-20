// Isolated native model/protocol integration checks for the personal fork preview.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url), src = path => new URL(`src/js/${path}.js`, root);
globalThis.window = globalThis;
globalThis.location = { search: "?yellowStudio=1&compactGeometry=0&studioOrigin=https%3A%2F%2Fexample.chatgpt.site", origin: "http://127.0.0.1:8000", hostname: "127.0.0.1", pathname: "/" };
const elements = new Map(), noop = () => {};
globalThis.document = { getElementById(id) { if (!elements.has(id)) elements.set(id,{ hidden:true, textContent:"", setAttribute:noop, addEventListener:noop }); return elements.get(id); } };
globalThis.addEventListener = noop;
const load = name => vm.runInThisContext(readFileSync(src(name), "utf8"), { filename: name + ".js" });
for (const name of ["math","scene","compact-geometry","models","hero-body","body-frame-v2","lifehash","ooga-sculpt","ooga-rig","contributor-identities","characters","character-baked","equipment-wardrobe","character-wardrobe","yellow-reactions","yellow-studio-bridge","yellow-studio-og","yellow-studio-preview"]) load(name);
const baked=BL.yellowStudioPreview(), original=BL.yellowStudioOG();
const digest = model => createHash("sha256").update(JSON.stringify(model)).digest("hex");
assert.equal(digest(baked), "345b8a213dd5782e52f85dfa29a358cf76dad062e8a0a92f45f06656a538a831");
assert.equal(digest(original),"e7ee54c30895b151057588d46329c3c9b3c080c735264a11943e0b70e9fc04bf");
assert.equal(BL.characterBaked.validate(baked), null);assert.equal(BL.characterBaked.validate(original), null);
// An unmodified upstream authored character: no private model in global registry or baked cache.
vm.runInThisContext(readFileSync(new URL("src/characters/YellowBrokeIt.js",root),"utf8"));
const registryBefore=BL.characters.get("YellowBrokeIt"), traits=BL.characters.traitsFor("YellowBrokeIt"), cave=BL.models.caveman(traits), other=BL.models.caveman(traits);
cave.humanControlled = true; cave.baseY = cave.root.position.y;
const publicBefore=cave.template, publicHead=cave.headOpen, partsBefore=cave.parts, rootBefore=cave.root;
const remoteHead=other.headOpen, publicY=cave.root.position.y;
assert.equal(cave.hip,original.build.hip);assert.ok(!registryBefore.baked);
// Native controller operates through the actual bridge receiver; use a stub popup and synthetic clock.
let now=100000, seq=0, popup={closed:false}, nonce="a".repeat(48), receive=BL.yellowStudio.receiver(nonce,popup,()=>now), bridge=BL.yellowStudio;
BL.yellowStudio={...bridge,current:()=>receive.current(),connected:()=>receive.connected(),disconnect:()=>receive.reset()};
BL.deferred={ load:()=>null };
let refreshes=0; BL.crew={refreshBody(c){assert.equal(c,cave);refreshes++;}};
load("yellow-studio-game");
const controller=BL.yellowStudioGame; assert(controller.enabled);
const send=id=>{now++; assert(receive.receive({origin:bridge.STUDIO_ORIGIN,source:popup,data:{type:"yellow-studio:state", nonce, id, seq:seq++, sentAt:now, expiresAt:id==="default"?null:now+25000}}));};
const settle=()=>new Promise(r=>setImmediate(r));
send("default");controller.update(cave);await settle();controller.update(cave);
assert.equal(controller.error,"",controller.error);assert.equal(cave.hip,baked.build.hip);assert.equal(other.template,publicBefore);
const modelBefore=cave.template, headBefore=cave.headOpen, restY=cave.root.position.y;
assert.notEqual(modelBefore,publicBefore);assert.ok(Math.abs((restY-publicY)-(baked.build.hip-original.build.hip))<1e-8);
assert.equal(BL.yellowReactions.active(other),"default");
for (const id of bridge.IDS.filter(x=>x!=="og")) {
  send(id);controller.update(cave);assert.equal(controller.applied,id,controller.error);assert.equal(BL.yellowReactions.active(cave),id);assert.equal(other.headOpen,remoteHead);
}
send("og");controller.update(cave);await settle();controller.update(cave);
assert.equal(controller.applied,"og",controller.error);
assert.equal(cave.root,rootBefore);assert.equal(cave.parts,partsBefore);assert.notEqual(cave.template,modelBefore);
assert.notEqual(cave.headOpen,headBefore);assert.equal(other.headOpen,remoteHead);assert.equal(cave.hip,original.build.hip);
assert.ok(Math.abs((cave.root.position.y-restY)-(original.build.hip-baked.build.hip))<1e-8);
// Selecting another reaction restores Preview Five before applying the face, preserving the root and native parts.
send("musician");controller.update(cave);assert.equal(controller.applied,"musician",controller.error);assert.equal(cave.template,modelBefore);
assert.equal(cave.hip,baked.build.hip);assert.ok(Math.abs(cave.root.position.y-restY)<1e-8);
// Timeout, direct release and non-driven/remote actors never retain or acquire reactions.
now+=6001;controller.update(cave);assert.equal(controller.applied,"default");assert.equal(cave.headOpen,headBefore);
send("og");controller.update(cave);assert.equal(controller.applied,"og");controller.release(cave);assert.equal(cave.template,publicBefore);assert.equal(cave.headOpen,publicHead);
assert.ok(Math.abs(cave.root.position.y-publicY)<1e-8);
send("flames");other.humanControlled=false;controller.update(other);assert.equal(BL.yellowReactions.active(other),"default");other.humanControlled=true;other.remoteControlled=true;controller.update(other);assert.equal(BL.yellowReactions.active(other),"default");
assert.ok(refreshes>=4);assert.equal(BL.characters.get("YellowBrokeIt"),registryBefore);assert.ok(!registryBefore.baked);
assert.equal(BL.models.caveman(BL.characters.traitsFor("YellowBrokeIt")).template,publicBefore);
// A real wardrobe change also releases the private model before normal equipment applies.
controller.update(cave);assert.equal(controller.applied,"flames",controller.error);controller.beforeWardrobe(cave,{mask:{piece:"example"}});assert.equal(cave.template,publicBefore);
// With no opt-in flag, ordinary users cannot activate any models even with valid received state.
location.search="";load("yellow-studio-game");assert(!BL.yellowStudioGame.enabled);BL.yellowStudioGame.update(cave);assert.equal(cave.template,publicBefore);
console.log("PASS: native local bridge/controller, 23 choices, exact OG/Preview Five rig swap and reset, identity/pose/root and remote/global isolation, lease timeout, wardrobe handoff, opt-in requirement.");
