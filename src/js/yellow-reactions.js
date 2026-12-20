// YellowBrokeIt's opt-in Preview Five reactions, expressed in the native 3D geometry format.
// Local presentation only: never edits the shared template, animation, equipment state or collision.
// Native props may be masked by a scoped camera owner; the engine still updates them as always.
(() => {
  "use strict";
  const BL = window.BL, M = BL.models, S = BL.scene, rgb = BL.math.hexToRgb;
  const YELLOW = "#ffe363", BLACK = "#14110e", WHITE = "#fffaf0", BLUE = "#71ccef";
  const TAU = Math.PI * 2, mix = (a,b,t) => a+(b-a)*t;
  const specs = Object.freeze({
    angry: { brow: "angry", mouth: "fangs", pupil: .030 },
    shy: { brow: "soft", mouth: "smallSmile", pupil: .045, blush: true, look: -.040 },
    sad: { brow: "sad", mouth: "frown", pupil: .038, tears: 1 },
    cool: { brow: "relaxed", mouth: "smirk", prop: "cool" },
    musician: { brow: "soft", mouth: "sing", eye: "closed", prop: "mic" },
    scientist: { brow: "raised", mouth: "smile", prop: "scientist" },
    batman: { brow: "angry", mouth: "frown", prop: "nightCowl" },
    skeptical: { brow: "relaxed", mouth: "flat", eye: "tired", pupil: .030 },
    blanket: { brow: "sad", mouth: "smallSmile", eye: "tired", prop: "blanket" },
    tearful: { brow: "sad", mouth: "cry", tears: 2, pupil: .045 },
    mcdonalds: { brow: "sad", mouth: "frown", prop: "poor" },
    thinking: { brow: "asymmetric", mouth: "whisper", eye: "narrow", look: -.085 },
    fence: { brow: "asymmetric", mouth: "smirk", eye: "narrow", look: .07 },
    "ice-warrior": { brow: "angry", mouth: "flat", prop: "iceArmor" },
    smoking: { brow: "relaxed", mouth: "smirk", prop: "bad" },
    shocked: { brow: "raised", mouth: "shock", pupil: .020 },
    "laser-eyes": { brow: "angry", mouth: "flat", eye: "laser", prop: "laser" },
    "closed-eyes": { brow: "soft", mouth: "grin", eye: "closed" },
    boxer: { brow: "angry", mouth: "grin", prop: "gloves" },
    "crying-falling": { brow: "raised", mouth: "shock", tears: 2, prop: "falling" },
    flames: { brow: "angry", mouth: "grin", prop: "flames" }
  });
  const ids = Object.freeze(["default", "og", ...Object.keys(specs)]);
  // One bounded, lazily built geometry per face and one accessory set per preset. Nodes are per clone.
  const variants = new Map(), states = new WeakMap();
  const coloured = (g, smooth = false) => { if (smooth) g.smooth = true; return M.characterGeometry(g); };
  const union = (...g) => coloured(M.merge(...g));
  const box = (w,h,d,x,y,z,color,emissive=0) => M.box({w,h,d,color,emissive,offset:{x,y,z}});
  const rounded = (w,h,d,x,y,z,color) => M.bevelBox({w,h,d,color,offset:{x,y,z}});
  const ellipsoid = (c,r,color, { segments=20,rings=12,emissive=0 } = {}) => {
    const g=M.geometry(), levels=[], ink=rgb(color), opts={emissive};
    const bottom=M.pushVert(g,c[0],c[1]-r[1],c[2]);
    for (let j=1;j<rings;j++) {
      const a=-Math.PI/2+Math.PI*j/rings, y=Math.sin(a), rr=Math.cos(a), row=[];
      for (let i=0;i<segments;i++) {
        const t=TAU*i/segments;
        row.push(M.pushVert(g,c[0]+r[0]*Math.sin(t)*rr,c[1]+r[1]*y,c[2]+r[2]*Math.cos(t)*rr));
      }
      levels.push(row);
    }
    const top=M.pushVert(g,c[0],c[1]+r[1],c[2]);
    for (let i=0;i<segments;i++) {
      const n=(i+1)%segments;
      M.face(g,[bottom,levels[0][n],levels[0][i]],ink,opts);
      M.face(g,[levels.at(-1)[i],levels.at(-1)[n],top],ink,opts);
    }
    for (let j=0;j<levels.length-1;j++) for(let i=0;i<segments;i++) {
      const n=(i+1)%segments;
      M.face(g,[levels[j][i],levels[j][n],levels[j+1][n],levels[j+1][i]],ink,opts);
    }
    g.smooth=true; return g;
  };
  const stroke = (path,r,color,rings=12) => {
    const a=path(0), b=path(1);
    const pieces=[M.tube({path,radius:()=>r,rings,segments:8,colorFn:()=>color}),
      ellipsoid([a.x,a.y,a.z],[r,r,r],color,{segments:10,rings:6}),
      ellipsoid([b.x,b.y,b.z],[r,r,r],color,{segments:10,rings:6})];
    return M.merge(...pieces);
  };
  const patch = (points,z,d,color,emissive=0) => {
    // Native prism requires a CCW outline viewed from the front.
    const area=points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-p[1]*q[0];},0);
    return M.moved(M.prism(area>0?points:points.slice().reverse(),d,color,emissive),0,0,z);
  };
  // The head envelope is the approved Preview Five profile, resampled with the same cubic curve.
  const skull = () => {
    const rows=[[-.09,.40,.26,0],[-.075,.455,.31,0],[-.025,.49,.34,-.005],[.10,.50,.35,-.015],
      [.23,.49,.34,-.03],[.34,.445,.31,-.03],[.43,.34,.24,-.03],[.485,.17,.13,-.03],[.50,.001,.001,-.03]];
    const cat=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    const profile=[], rings=[], g=M.geometry(), N=36;
    for(let j=0;j<rows.length-1;j++) for(let step=0;step<3;step++) {
      const t=step/3; profile.push(rows[j].map((v,k)=>k===0?mix(v,rows[j+1][k],t):
        cat(rows[Math.max(j-1,0)][k],v,rows[j+1][k],rows[Math.min(j+2,rows.length-1)][k],t)));
    }
    profile.push(rows.at(-1));
    for(let j=0;j<profile.length;j++) {
      const [y,rx,rz,cz]=profile[j], row=[];
      for(let i=0;i<N;i++){
        const a=i/N*TAU, grain=.0012*Math.sin(i*2.39+j*4.13)*Math.sin(Math.PI*j/(profile.length-1));
        row.push(M.pushVert(g,Math.sin(a)*(Math.max(.0005,rx)+grain),y,cz+Math.cos(a)*(Math.max(.0005,rz)+grain)));
      }
      rings.push(row);
    }
    const tone=rgb(YELLOW);
    for(let j=0;j<rings.length-1;j++) for(let i=0;i<N;i++) {
      const n=(i+1)%N, jitter=1+.014*Math.sin(i*7.31+j*4.27);
      M.face(g,[rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i]],tone.map(v=>Math.min(255,Math.round(v*jitter))));
    }
    M.face(g,rings[0].slice().reverse(),tone); M.face(g,rings.at(-1).slice(),tone); g.smooth=true;
    return g;
  };
  let baseHead;
  const base = () => {
    if(baseHead) return baseHead;
    const bits=[skull(),ellipsoid([0,.060,.339],[.304,.136,.085],WHITE,{segments:30,rings:16}),
      ellipsoid([0,.175,.427],[.065,.047,.045],"#0e0c0d"),ellipsoid([-.015,.197,.475],[.020,.007,.004],"#ffffff")];
    for(const [side,height] of [[-1,.142],[0,.180],[1,.15]]) {
      const path=t=>({x:side*(.025+.075*t),y:.468+height*t,z:.12-.022*t});
      bits.push(stroke(path,.020,YELLOW));
    }
    return baseHead=M.merge(...bits);
  };
  const mouth = kind => {
    if(["sing","shock","cry","fangs","grin","whisper"].includes(kind)) {
      const dims={sing:[.115,.080],shock:[.085,.095],cry:[.155,.082],fangs:[.200,.070],grin:[.205,.056],whisper:[.085,.033]}[kind];
      const [w,h]=dims, parts=[ellipsoid([0,.042,.417],[w,h,.019],BLACK,{segments:24,rings:12})];
      if(kind==="grin"||kind==="fangs") {
        parts.push(ellipsoid([0,.064,.437],[w*.84,.023,.009],WHITE));
        if(kind==="fangs") for(const side of [-1,1]) parts.push(patch([[side*.122-.024,.063],[side*.122+.024,.063],[side*.122,.015]].reverse(),.445,.012,WHITE));
      } else if(kind==="sing"||kind==="cry") parts.push(ellipsoid([0,.010,.435],[w*.62,.018,.009],"#e17777"));
      return M.merge(...parts);
    }
    const width=kind==="smallSmile"?.130:.222;
    return stroke(t=>{
      const q=2*t-1, x=q*width;
      let y=.035;
      if(kind==="smile"||kind==="smallSmile") y+=.043*q*q;
      else if(kind==="frown") y+=.057*(1-q*q);
      else if(kind==="smirk") y+=.023*q+.026*q*q;
      return {x,y,z:.339+.085*Math.sqrt(1-(x/.304)**2)+.014};
    },.009,BLACK);
  };
  const browHeight=(style,side,t)=>{
    if(style==="angry") return .422+.158*t;
    if(style==="sad") return .585-.128*t;
    if(style==="soft") return .469+.048*Math.sin(Math.PI*t)+.014*t;
    if(style==="raised") return .525+.078*Math.sin(Math.PI*t);
    if(style==="asymmetric") return side<0?.481+.079*t:.542-.030*t;
    return .468+.040*t;
  };
  const faceGeom=(spec, blink)=>{
    const bits=[base(),mouth(spec.mouth)];
    for(const side of [-1,1]) {
      const cx=side*.185, closed=blink||spec.eye==="closed", tired=spec.eye==="tired", narrow=spec.eye==="narrow";
      if(closed) {
        bits.push(ellipsoid([cx,.306,.305],[.180,.180,.115],YELLOW));
        bits.push(stroke(t=>({x:cx+mix(-.154,.154,t),y:.302+.039*Math.sin(Math.PI*t),
          z:.305+.116*Math.sqrt(1-(mix(-.154,.154,t)/.180)**2)+.016}),.010,BLACK));
      } else {
        const ry=tired?.089:narrow?.106:.200, cy=tired?.294:narrow?.307:.316;
        const skin=spec.eye==="laser"?"#f64fbd":WHITE;
        bits.push(ellipsoid([cx,cy,.305],[.180,ry,.115],skin,{segments:24,rings:16,emissive:spec.eye==="laser"?.9:0}));
        const dx=spec.look===undefined?side*.075:spec.look, py=cy-.006;
        const px=cx+dx,pz=.305+.115*Math.sqrt(Math.max(0,1-(dx/.180)**2-((py-cy)/ry)**2))+.012;
        const pr=spec.pupil||.028;
        bits.push(ellipsoid([px,py,pz],[pr,pr*1.1,.010],spec.eye==="laser"?"#fff5ff":BLACK,{emissive:spec.eye==="laser"?1:0}));
        if(spec.blush) bits.push(ellipsoid([side*.322,.184,.324],[.075,.036,.023],"#f69c8d"));
        if(tired) bits.push(stroke(t=>({x:cx+mix(-.104,.104,t),y:.200-.015*Math.sin(Math.PI*t),z:.398+.012*Math.sin(Math.PI*t)}),.009,"#ba8d53"));
      }
      const brow=t=>({x:side*(.049+.285*t),y:browHeight(spec.brow,side,t),z:.407+.006*Math.sin(Math.PI*t)});
      bits.push(stroke(brow,spec.brow==="angry"?.035:.024,BLACK));
      if(spec.tears&&(spec.tears===2||side===-1)) {
        bits.push(ellipsoid([side*.260,.171,.414],[.034,.095,.019],BLUE),ellipsoid([side*.281,.061,.419],[.036,.046,.023],BLUE));
        if(spec.tears===2) bits.push(ellipsoid([side*.315,-.014,.371],[.021,.031,.019],"#b0e8ff"));
      }
    }
    const result=M.merge(...bits); result.smooth=true; return coloured(result);
  };
  const item=(part,geometry)=>({part,geometry:coloured(geometry)});
  const glasses=(bad=false)=>{
    const pieces=[box(.13,.037,.05,0,.323,.445,BLACK)];
    for(const side of [-1,1]) {
      const x=side*.190;
      pieces.push(bad?rounded(.34,.224,.08,x,.322,.432,"#202022"):ellipsoid([x,.322,.434],[.193,.134,.045],"#182428"));
      pieces.push(M.turnedZ(box(.088,.012,.014,x,.379,.486,"#a9b5b9"),0));
      pieces.push(box(.10,.033,.08,side*.376,.350,.327,BLACK));
    }
    return M.merge(...pieces);
  };
  const flame=(x,y,z,h,wide=.09)=>{
    const profile=[[0,0],[wide,.04],[wide*.92,h*.35],[wide*.47,h*.68],[0,h]];
    const fn=M.lathe({profile,segments:10,color:"#f46b24",emissive:.3});
    const inner=M.lathe({profile:[[0,0],[wide*.6,.035],[wide*.54,h*.22],[0,h*.66]],segments:9,color:"#ffd35b",emissive:.65});
    return M.merge(M.moved(fn,x,y,z),M.moved(inner,x,y,z+wide*.32));
  };
  const extras=key=>{
    if(!key) return [];
    switch(key) {
      case "cool": return [item("head",glasses())];
      case "bad": return [item("head",M.merge(glasses(true),...[[.26,.072,.44,.020],[.34,.104,.43,.031],[.405,.153,.42,.040],[.46,.219,.40,.048]].map(([x,y,z,r])=>ellipsoid([x,y,z],[r*.9,r,r*.75],"#b6b9b7"))))];
      case "mic": return [item("fingersR",M.merge(box(.050,.25,.050,-.046,-.074,.133,"#434643"),ellipsoid([-.046,.080,.133],[.066,.068,.064],"#a3aaaf"),box(.045,.020,.045,-.046,.012,.133,"#242525"))),
        item("head",M.merge(stroke(t=>({x:.45*Math.cos(Math.PI*t),y:.32+.252*Math.sin(Math.PI*t),z:.055}),.028,"#333639"),
          ellipsoid([-.45,.285,.13],[.066,.092,.075],"#45484b"),ellipsoid([.45,.285,.13],[.066,.092,.075],"#45484b"),
          stroke(t=>({x:mix(-.457,-.265,t),y:mix(.27,.105,t),z:mix(.23,.425,t)}),.022,"#42464a"),ellipsoid([-.256,.101,.434],[.045,.032,.030],"#323638")))];
      case "scientist": {
        const goggles=[box(.16,.038,.045,0,.327,.440,"#708b95")];
        for(const x of [-.19,.19]) goggles.push(ellipsoid([x,.321,.435],[.194,.144,.045],"#4e585c"),ellipsoid([x,.321,.480],[.153,.108,.031],"#72c6e1"),box(.070,.012,.013,x,.377,.516,"#dcf7ff"));
        return [item("head",M.merge(...goggles)),item("fingersL",M.merge(rounded(.08,.14,.08,0,-.055,.10,"#70b5c3"),box(.045,.035,.045,0,.031,.10,"#c4c9cf")))];
      }
      case "nightCowl": {
        const ears=[[-.25,1],[.25,-1]].map(([x,s])=>patch([[x-.09,.415],[x+.09,.415],[x+s*.012,.700]],.152,.2,"#282e3a"));
        const mask=M.merge(...ears,ellipsoid([0,.366,-.004],[.508,.197,.359],"#222832"),
          box(.11,.047,.03,0,.404,.410,"#222832"));
        return [item("head",mask),item("torso",patch([[-.49,.07],[.49,.07],[.38,.685],[-.38,.685]],-.385,.050,"#222832"))];
      }
      case "blanket": return [item("fingersL",M.merge(M.moved(M.lathe({profile:[[.066,-.08],[.070,.07],[.058,.09]],segments:12,color:"#ded3c0"}),0,-.04,.070),ellipsoid([0,.050,.07],[.056,.012,.056],"#805544")))];
      case "poor": return [item("head",M.merge(ellipsoid([0,.465,.025],[.39,.155,.252],"#b73838"),ellipsoid([0,.475,.315],[.335,.030,.205],"#bd3c35")))];
      case "iceArmor": return [item("head",M.merge(ellipsoid([0,.438,-.005],[.463,.142,.326],"#536b7d"),
        patch([[-.316,.432],[-.188,.420],[-.295,.663]],.065,.14,"#dcebf1"),patch([[.188,.420],[.316,.432],[.295,.663]],.065,.14,"#dcebf1"))),
        ...["armR","armL"].map(part=>item(part,ellipsoid([0,.025,0],[.150,.110,.139],"#7894a8")))];
      case "laser": return [item("head",M.merge(...[-1,1].map(side=>M.tube({
        path:t=>({x:side*(.185+.23*t),y:.316+.026*t,z:.431+.48*t}),radius:t=>mix(.027,.013,t),rings:10,segments:9,colorFn:()=>"#a3edff",emissive:1}))))];
      case "gloves": return [item("fingersL",ellipsoid([.020,-.092,.039],[.145,.136,.118],"#d52e37")),item("fingersR",ellipsoid([-.020,-.092,.039],[.145,.136,.118],"#d52e37")),
        ...["legL","legR"].map(part=>item(part,ellipsoid([0,-.046,0],[.118,.085,.108],"#c03638")))];
      case "falling": return [item("torso",M.merge(...[-1,1].flatMap(s=>[.19,.36,.53].map((y,i)=>stroke(t=>({x:s*(.58+.18*t),y:y+.076*t,z:.025+i*.045}),.013,"#9ddef4")))))];
      case "flames": return [item("head",M.merge(...[-.40,-.22,.02,.23,.40].map((x,i)=>flame(x,.438-Math.abs(x)*.10,-.04,.245+.070*(i%3),.105)))),
        item("torso",M.merge(flame(-.575,.40,-.08,.255,.12),flame(.575,.40,-.08,.295,.12)))];
      default: return [];
    }
  };
  // Conformal garment shells copy the real torso, not an approximated intersecting ellipsoid.
  // The originals are untouched and remain underneath the removable shell.
  const shellCache=new WeakMap();
  const shellColor=(id,x,y,z)=>{
    const front=z>.25, ax=Math.abs(x);
    switch(id) {
      case "scientist":
        if(front&&ax<.06) return "#a9b5b9";
        if(front&&y>.37&&ax<.24&&(ax<(.70-y)*.57+.055)) return "#bac9cc";
        if(front&&x>.19&&x<.33&&y>.30&&y<.40) return "#c3d4d7";
        return "#ece9e2";
      case "batman": return y<.15&&y>.075?"#d7ad4d":front&&ax<.15&&y>.40&&y<.52?"#b5a15b":"#29303d";
      case "blanket": return y>.575||y<.11?"#77a8cb":(Math.abs(y-.42)<.024||Math.abs(y-.23)<.023)?"#668bb1":Math.abs(ax-.24)<.035?"#587fa9":"#416d9e";
      case "mcdonalds": return y<.15?"#763830":front&&x<-.10&&x>-.28&&y>.42&&y<.52?"#edce72":"#b74136";
      case "ice-warrior": return front&&ax/.24+Math.abs(y-.45)/.17<1?"#b1e2ea":y>.57||y<.125?"#8098a7":"#405565";
      default: return "#ed9826";
    }
  };
  const shells=Object.freeze(["scientist","batman","blanket","mcdonalds","ice-warrior"]);
  const shell=(id,original)=>{
    let byId=shellCache.get(original);
    if(!byId) { byId=new Map(); shellCache.set(original,byId); }
    let g=byId.get(id);
    if(g) return g;
    g=M.merge(original);
    for(let i=0;i<g.verts.length;i+=3) {
      g.verts[i]*=1.065; g.verts[i+1]=.347+(g.verts[i+1]-.347)*1.045; g.verts[i+2]=.04+(g.verts[i+2]-.04)*1.065;
    }
    for(const f of g.faces) {
      let x=0,y=0,z=0;
      for(const i of f.i){x+=g.verts[i*3];y+=g.verts[i*3+1];z+=g.verts[i*3+2];}
      f.color=rgb(shellColor(id,x/f.i.length,y/f.i.length,z/f.i.length));
    }
    g.smooth=true; coloured(g); byId.set(id,g); return g;
  };
  const variant = id => {
    let v=variants.get(id);
    if(!v) {
      const spec=specs[id], open=faceGeom(spec,false), closed=spec.eye==="closed"?open:faceGeom(spec,true);
      v={open,closed,extras:extras(spec.prop)}; variants.set(id,v);
    }
    return v;
  };
  const isYellow = cave => typeof cave?.traits?.name==="string" && cave.traits.name.toLowerCase()==="yellowbrokeit";
  // This face was authored for the low-hip Preview Five native rig only, not for older or other Oogas.
  const compatible = cave => isYellow(cave) && (cave.template?.baked||cave.baked===true) &&
    Math.abs(cave.hip-.235)<1e-5 && Math.abs(cave.traits.height-.964)<1e-5 &&
    Math.abs(cave.headOffset-1.295375)<1e-5 && cave.parts?.head && cave.headOpen && cave.headClosed;
  // The actual held-can mesh can be used as a club. Leave equipment state and its visibility flags
  // alone; only mask the original can/cigarette from rendering for this cosmetic preset's owner.
  const mask = (s,key,node) => {
    if(s[key]===node) return;
    if(s[key]) S.hideFromCamera(s[key],s,false);
    if(node) S.hideFromCamera(node,s,true);
    s[key]=node;
  };
  const masks = (cave,s) => {
    const club=cave.parts?.club, can=cave.template?.skins?.club?.default||cave.skins?.club?.default;
    mask(s,"maskedCan",s.id!=="cool"&&club&&can&&club.geometry===can?club:null);
    let cigarette=null;
    if(s.id!=="smoking") {
      if(s.cigTemplate!==cave.template) {
        s.cigTemplate=cave.template;
        s.cigGeometry=cave.template?.parts?.fingersL?.children.find(n=>n.geometry&&Math.abs(n.rotation.x-2.29)<1e-5)?.geometry;
      }
      const hand=cave.parts?.fingersL;
      if(hand&&s.cigGeometry) {
        if(s.maskedCigarette?.parent===hand&&s.maskedCigarette.geometry===s.cigGeometry) cigarette=s.maskedCigarette;
        else for(const n of hand.children) if(n.geometry===s.cigGeometry) { cigarette=n; break; }
      }
    }
    mask(s,"maskedCigarette",cigarette);
  };
  const reset = cave => {
    if(!cave) return false;
    const s=states.get(cave);
    if(!s) return false;
    for(const n of s.nodes) if(n.parent) S.removeChild(n.parent,n);
    mask(s,"maskedCan",null); mask(s,"maskedCigarette",null);
    // Do not write an obsolete face over a different wardrobe/model installed while the preset was active.
    if(cave.parts?.head===s.part && cave.headOpen===s.v.open && cave.headClosed===s.v.closed) {
      const current=s.part.geometry;
      cave.headOpen=s.open; cave.headClosed=s.closed;
      if(cave.portraitHead===s.v.open) cave.portraitHead=s.portrait;
      if(current===s.v.open || current===s.v.closed) {
        const blink=s.v.open!==s.v.closed&&current===s.v.closed;
        s.part.geometry=cave.state==="sleeping"||blink||(s.v.open===s.v.closed&&s.wasClosed)?s.closed:s.open;
      }
    }
    states.delete(cave); return true;
  };
  const apply = (cave,id) => {
    if(!isYellow(cave)||!ids.includes(id)) return false;
    if(id==="default"||id==="og") { reset(cave); return true; }
    const existing=states.get(cave);
    if(existing?.id===id && existing.part===cave.parts?.head && cave.headOpen===existing.v.open && cave.headClosed===existing.v.closed) { masks(cave,existing); return true; }
    if(existing) reset(cave);
    if(!compatible(cave)) return false;
    const v=variant(id), part=cave.parts.head;
    const s={id,v,part,open:cave.headOpen,closed:cave.headClosed,portrait:cave.portraitHead,nodes:[],maskedCan:null,maskedCigarette:null,wasClosed:part.geometry===cave.headClosed};
    const isClosed=s.wasClosed;
    cave.headOpen=v.open; cave.headClosed=v.closed; cave.portraitHead=v.open; part.geometry=isClosed?v.closed:v.open;
    const torso=cave.parts.torso;
    const extrasFor=shells.includes(id)&&torso?.geometry?[...v.extras,{part:"torso",geometry:shell(id,torso.geometry)}]:v.extras;
    for(const extra of extrasFor) {
      const parent=cave.parts[extra.part]; if(!parent) continue;
      const n=S.createNode({geometry:extra.geometry,oogaBody:true,sightHidden:true});
      S.addChild(parent,n); s.nodes.push(n);
    }
    masks(cave,s); states.set(cave,s); return true;
  };
  BL.yellowReactions=Object.freeze({ids,apply,reset,active:cave=>states.get(cave)?.id||"default"});
})();
