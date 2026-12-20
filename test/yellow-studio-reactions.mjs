import { strict as assert } from "node:assert";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here=path.dirname(fileURLToPath(import.meta.url));
const game=path.resolve(here,"..");
const module=path.join(game,"src/js/yellow-reactions.js");
globalThis.window=globalThis;
globalThis.location={search:"?compactGeometry=0"};
for(const name of ["math","scene","compact-geometry","models","hero-body","body-frame-v2","lifehash","ooga-sculpt","ooga-rig","contributor-identities","characters","character-baked"])
  vm.runInThisContext(fs.readFileSync(path.join(game,"src/js",name+".js"),"utf8"),{filename:name+".js"});
vm.runInThisContext(fs.readFileSync(module,"utf8"),{filename:module});
vm.runInThisContext(fs.readFileSync(path.join(game,"src/js/yellow-studio-preview.js"),"utf8"));
const {BL}=globalThis, data=BL.yellowStudioPreview();
const cave=BL.models.caveman({name:"YellowBrokeIt",...data.character.look,baked:data}), other=BL.models.caveman({name:"YellowBrokeIt",...data.character.look,baked:data});
assert.equal(cave.template.baked,true);
const originals={open:cave.headOpen,closed:cave.headClosed,portrait:cave.portraitHead,torso:cave.parts.torso.geometry,club:cave.parts.club.geometry};
assert.equal(BL.characterBaked.validate(data),null);
const can=cave.parts.club,cigarette=cave.parts.fingersL.children[0];
assert.equal(can.cameraHidden,false);assert.equal(cigarette.cameraHidden,false);
const refs=()=>JSON.stringify([cave.template.headOpen.verts,cave.template.headOpen.faces,cave.template.headClosed.verts,cave.template.headClosed.faces,cave.template.parts.torso.geometry.verts,cave.template.parts.torso.geometry.faces]);
const templateBefore=refs();
const count=root=>1+root.children.reduce((sum,node)=>sum+count(node),0);
const baseline=count(cave.root);
const checkGeometry=g=>{
  assert.ok(g.verts.length>=9&&g.faces.length>0);
  assert.ok(Array.from(g.verts).every(Number.isFinite));
  const max=g.verts.length/3;
  for(const f of g.faces) {
    assert.ok(f.i.length>=3&&f.i.every(i=>Number.isInteger(i)&&i>=0&&i<max));
    assert.ok(f.color.length===3&&f.color.every(v=>Number.isFinite(v)&&v>=0&&v<=255));
  }
};
const newGeos=new Set();
const ids=BL.yellowReactions.ids;
assert.equal(ids.length,23); assert.equal(new Set(ids).size,23);
// Every visual variant executes using real upstream model, scene and geometry functions.
for(const id of ids.filter(v=>v!=="default"&&v!=="og")) {
  assert.equal(BL.yellowReactions.apply(cave,id),true,id);
  assert.equal(BL.yellowReactions.active(cave),id);
  assert.equal(can.cameraHidden,id!=="cool");assert.equal(cigarette.cameraHidden,id!=="smoking");
  assert.notEqual(cave.headOpen,originals.open,id);
  assert.notEqual(cave.headClosed,originals.closed,id);
  checkGeometry(cave.headOpen);checkGeometry(cave.headClosed);
  const n=count(cave.root);assert.ok(n>=baseline&&n<=baseline+4,id);
  newGeos.add(cave.headOpen);
  BL.scene.updateWorld(cave.root);
  BL.scene.traverseVisible(cave.root,node=>{
    assert.ok(Array.from(node.world).every(Number.isFinite),id);
    if(node.sightHidden&&node.geometry&&node.oogaBody) checkGeometry(node.geometry);
  });
  assert.ok(BL.yellowReactions.apply(cave,id)); assert.equal(count(cave.root),n); // repeated ticks no growth
  assert.equal(other.headOpen,originals.open); assert.equal(count(other.root),baseline); // clones unaffected
  assert.ok(BL.yellowReactions.reset(cave));
  assert.equal(cave.headOpen,originals.open); assert.equal(cave.headClosed,originals.closed);assert.equal(cave.portraitHead,originals.portrait);
  assert.equal(count(cave.root),baseline); assert.equal(BL.yellowReactions.active(cave),"default");
  assert.equal(cave.parts.torso.geometry,originals.torso);assert.equal(can.geometry,originals.club);
  assert.equal(can.cameraHidden,false);assert.equal(cigarette.cameraHidden,false);
}
assert.equal(newGeos.size,21);
// Direct switch, unknown input, the user's explicit OG/default reset, blink and replaced model behavior.
for(let run=0;run<3;run++) for(const id of ids) {
  assert.ok(BL.yellowReactions.apply(cave,id)); assert.ok(count(cave.root)<=baseline+4);
}
assert.ok(BL.yellowReactions.apply(cave,"og"));assert.equal(count(cave.root),baseline);
assert.equal(BL.yellowReactions.apply(cave,"invalid"),false);
assert.equal(BL.yellowReactions.apply({traits:{name:"someoneElse"}},"angry"),false);
assert.equal(BL.yellowReactions.apply({traits:{name:"YellowBrokeIt",height:.964},hip:.99},"angry"),false);
cave.parts.head.geometry=originals.closed;
assert.ok(BL.yellowReactions.apply(cave,"angry"));assert.equal(cave.parts.head.geometry,cave.headClosed);
assert.ok(BL.yellowReactions.apply(cave,"default"));assert.equal(cave.parts.head.geometry,originals.closed);
cave.parts.head.geometry=originals.open;
assert.ok(BL.yellowReactions.apply(cave,"boxer"));
cave.headOpen=other.headOpen;cave.headClosed=other.headClosed;cave.parts.head.geometry=other.headOpen;
assert.ok(BL.yellowReactions.reset(cave));assert.equal(cave.parts.head.geometry,other.headOpen);assert.equal(count(cave.root),baseline);
// Camera masking never steals another camera owner's hide and never suppresses a replacement weapon.
const otherOwner={};BL.scene.hideFromCamera(can,otherOwner,true);
assert.ok(BL.yellowReactions.apply(cave,"musician"));assert.equal(can.cameraHidden,true);
assert.ok(BL.yellowReactions.reset(cave));assert.equal(can.cameraHidden,true);
BL.scene.hideFromCamera(can,otherOwner,false);assert.equal(can.cameraHidden,false);
assert.ok(BL.yellowReactions.apply(cave,"boxer"));assert.equal(can.cameraHidden,true);
can.geometry=BL.models.box({color:"#fff"});assert.ok(BL.yellowReactions.apply(cave,"boxer"));assert.equal(can.cameraHidden,false);
can.geometry=originals.club;assert.ok(BL.yellowReactions.apply(cave,"boxer"));assert.equal(can.cameraHidden,true);
assert.ok(BL.yellowReactions.reset(cave));assert.equal(can.cameraHidden,false);assert.equal(cigarette.cameraHidden,false);
assert.equal(templateBefore,refs(),"shared baked template remains byte-equivalent");
console.log(`PASS ${ids.length} choices, 21 real native reaction face meshes, per-clone isolation, native geometry/winding indices, world matrices, reset, blink, scoped prop masking, repeated switch/resource bounds`);
