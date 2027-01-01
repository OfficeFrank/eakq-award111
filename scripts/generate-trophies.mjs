import { renderTrophy } from './render-trophy.mjs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The exporter uses the browser FileReader interface for binary GLB buffers.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then(result => {
      this.result = 'data:' + blob.type + ';base64,' + Buffer.from(result).toString('base64');
      this.onloadend?.();
    });
  }
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public/art/awards');
await mkdir(out, { recursive: true });
const brandOut = path.join(root, 'public/brand');
await mkdir(brandOut, { recursive: true });
const logoSource = path.join(root, 'assets/brand/eakq-eagle-source.png');
await sharp(logoSource).trim().png().toFile(path.join(brandOut, 'eakq-eagle.png'));
await sharp(logoSource).trim().resize(96, 96, { fit: 'contain', background: '#00000000' }).png()
  .toFile(path.join(brandOut, 'eakq-icon.png'));
const logo = await sharp(path.join(root, 'assets/brand/eakq-eagle-source.png'))
  .trim().resize({ width: 160 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

const material = (color, metalness, roughness, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
const copper = material(0x9b9da4, .94, .20);
const bright = material(0xe2e4e9, .92, .17);
const side = material(0x555760, .90, .26);
const black = material(0x17181c, .72, .25);
const inset = material(0x292b31, .76, .23);
const silver = material(0xd5d5d9, .88, .22);
const signatureMetal = material(0xaeb0b9, .96, .25);
const crystal = material(0x494c55, .90, .17, { flatShading: true });

function polygon(points) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  s.closePath();
  return s;
}
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); s.closePath();
  return s;
}
function scaledHole(shape, scale) {
  const points = shape.getPoints(48).map(p => new THREE.Vector2(p.x * scale, p.y * scale));
  return new THREE.Path(points.reverse());
}
function add(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z); parent.add(m); return m;
}
function extrude(parent, shape, mat, x, y, z, depth = .18, bevel = .035) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments: 32, bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4
  });
  g.translate(0, 0, -depth / 2);
  return add(parent, g, mat, x, y, z);
}
function ringShape(parent, shape, scale, mat, x, y, z, depth, bevel) {
  shape.holes.push(scaledHole(shape, scale));
  return extrude(parent, shape, mat, x, y, z, depth, bevel);
}
function tube(parent, points, radius, mat, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed);
  return add(parent, new THREE.TubeGeometry(curve, 64, radius, 12, closed), mat);
}
function cylinder(parent, radius, height, mat, x, y, z, segments = 48) {
  return add(parent, new THREE.CylinderGeometry(radius, radius, height, segments), mat, x, y, z);
}
function footprint(w, d, cut) {
  return polygon([[-w/2+cut,-d/2],[w/2-cut,-d/2],[w/2,-d/2+cut],
    [w/2,d/2-cut],[w/2-cut,d/2],[-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]]);
}
function slab(parent, w, d, cut, y, height, mat, bevel = .018) {
  const g = new THREE.ExtrudeGeometry(footprint(w, d, cut), {
    depth: height, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3
  });
  const m = add(parent, g, mat, 0, y, 0);
  m.rotation.x = -Math.PI / 2;
}
function eagleGeometry() {
  const { data, info } = logo, shapes = [];
  const width = .34, height = width * info.height / info.width;
  for (let y = 0; y < info.height; y++) {
    let start = -1;
    for (let x = 0; x <= info.width; x++) {
      const on = x < info.width && data[(y * info.width + x) * 4 + 3] > 105;
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        const x0 = (start / info.width - .5) * width, x1 = (x / info.width - .5) * width;
        const y0 = (.5 - (y + 1) / info.height) * height, y1 = (.5 - y / info.height) * height;
        shapes.push(polygon([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])); start = -1;
      }
    }
  }
  return new THREE.ExtrudeGeometry(shapes, { depth: .008, bevelEnabled: false });
}
const eagle = eagleGeometry();

// Trace the supplied mark into closed contours for the full-size sculpture.
const mark = await sharp(logoSource).trim().resize({ width: 360 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
function markContours() {
  const { data, info: { width: w, height: h } } = mark;
  const solid = (x,y) => x >= 0 && y >= 0 && x < w && y < h && data[(y*w+x)*4+3] > 95;
  const edges = new Map();
  const key = (x,y) => y*(w+1)+x;
  const edge = (x,y,a,b) => {
    const k=key(x,y), list=edges.get(k) || [];
    list.push([a,b]); edges.set(k,list);
  };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(solid(x,y)) {
    if(!solid(x,y-1)) edge(x,y,x+1,y);
    if(!solid(x+1,y)) edge(x+1,y,x+1,y+1);
    if(!solid(x,y+1)) edge(x+1,y+1,x,y+1);
    if(!solid(x-1,y)) edge(x,y+1,x,y);
  }
  const distance = (p,a,b) => {
    const dx=b[0]-a[0], dy=b[1]-a[1], t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy || 1)));
    return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
  };
  const simplify = points => {
    if(points.length<3) return points;
    let max=0, at=0;
    for(let i=1;i<points.length-1;i++) {
      const d=distance(points[i],points[0],points.at(-1));
      if(d>max) { max=d; at=i; }
    }
    return max>1.15 ? [...simplify(points.slice(0,at+1)).slice(0,-1),...simplify(points.slice(at))] : [points[0],points.at(-1)];
  };
  const loops=[];
  while(edges.size) {
    const first=edges.keys().next().value;
    let k=first, points=[];
    do {
      const x=k%(w+1), y=Math.floor(k/(w+1));
      points.push([x,y]);
      const list=edges.get(k);
      if(!list?.length) break;
      const [a,b]=list.pop();
      if(!list.length) edges.delete(k);
      k=key(a,b);
    } while(k!==first && points.length < w*h*4);
    if(k!==first || points.length<8) continue;
    const area=points.reduce((s,p,i)=>s+p[0]*points[(i+1)%points.length][1]-points[(i+1)%points.length][0]*p[1],0)/2;
    if(Math.abs(area)<20) continue;
    const half=Math.floor(points.length/2);
    const clean=[...simplify(points.slice(0,half+1)).slice(0,-1),...simplify([...points.slice(half),points[0]]).slice(0,-1)];
    loops.push({ points:clean, area });
  }
  const inside = (p, poly) => {
    let result=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
      const a=poly[i], b=poly[j];
      if((a[1]>p[1]) !== (b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) result=!result;
    }
    return result;
  };
  const transform = p => new THREE.Vector2((p[0]/w-.5)*2.5,(.5-p[1]/h)*2.5*h/w);
  const outer=loops.filter(l=>l.area>0).map(l=>({ ...l, shape:new THREE.Shape(l.points.map(transform)) }));
  for(const hole of loops.filter(l=>l.area<0)) {
    const parent=outer.filter(l=>inside(hole.points[0],l.points)).sort((a,b)=>a.area-b.area)[0];
    if(parent) parent.shape.holes.push(new THREE.Path(hole.points.map(transform)));
  }
  return outer.map(l=>l.shape);
}
const signatureShapes = markContours();

function makeSignature(g) {
  const emblem = new THREE.Group();
  g.add(emblem); emblem.position.set(0,1.68,0); emblem.rotation.y = -.08;
  const back = new THREE.ExtrudeGeometry(signatureShapes, {
    depth:.22, bevelEnabled:true, bevelSize:.014, bevelThickness:.018, bevelSegments:3
  });
  add(emblem,back,side,0,0,-.15);
  const front = new THREE.ExtrudeGeometry(signatureShapes, {
    depth:.10, bevelEnabled:true, bevelSize:.008, bevelThickness:.012, bevelSegments:3
  });
  add(emblem,front,signatureMetal,0,0,.06);
  stem(g,.94);
}
function pedestal(parent) {
  const base = new THREE.Group();
  parent.add(base);
  base.scale.set(.84, 1, .84);
  parent = base;
  slab(parent, 2.04, 1.25, .20, .025, .055, black);
  slab(parent, 2.01, 1.23, .20, .085, .028, bright, .008);
  slab(parent, 1.91, 1.15, .18, .12, .29, black, .025);
  slab(parent, 1.92, 1.16, .18, .415, .026, copper, .008);
  slab(parent, 1.79, 1.08, .17, .45, .065, inset);
  slab(parent, 1.54, .86, .15, .525, .045, side, .012);
  slab(parent, 1.48, .81, .14, .57, .025, bright, .008);
  extrude(parent, roundRect(.70, .275, .04), side, 0, .265, .588, .022, .008);
  extrude(parent, roundRect(.65, .24, .03), black, 0, .265, .605, .012, .004);
  add(parent, eagle.clone(), silver, 0, .265, .616);
  cylinder(parent, .24, .09, side, 0, .64, 0);
  cylinder(parent, .19, .045, bright, 0, .705, 0);
}
function stem(g, top) {
  const bottom = .72, height = top - bottom;
  add(g, new THREE.CylinderGeometry(.075, .14, height, 8), side, 0, bottom + height/2, 0);
  cylinder(g, .145, .035, bright, 0, bottom + .025, 0);
}
function facet(g, points, mat) {
  const [a,b,c] = points;
  const cross = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
  const ordered = cross < 0 ? [a,c,b] : [a,b,c];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ordered.flat(), 3));
  geo.computeVertexNormals();
  return add(g, geo, mat);
}
function modShield() {
  const s = new THREE.Shape();
  s.moveTo(0, .89);
  s.lineTo(.75, .61); s.lineTo(.69, -.12);
  s.quadraticCurveTo(.61, -.55, 0, -.88);
  s.quadraticCurveTo(-.61, -.55, -.69, -.12);
  s.lineTo(-.75, .61);
  s.closePath(); return s;
}
function makeMod(g) {
  const h = new THREE.Group(); g.add(h);
  h.position.y = 1.63; h.rotation.y = -.12;
  extrude(h, modShield(), side, 0, 0, -.035, .23, .045);
  extrude(h, modShield(), copper, 0, 0, .085, .14, .035);
  const rim = extrude(h, modShield(), bright, 0, 0, .17, .035, .015);
  rim.scale.set(.91, .91, 1);
  const face = extrude(h, modShield(), inset, 0, 0, .205, .035, .018);
  face.scale.set(.83, .83, 1);
  const check = polygon([[-.42,.02],[-.18,-.26],[.44,.39],[.34,.48],[-.17,-.04],[-.32,.13]]);
  extrude(h, check, bright, 0, 0, .27, .07, .025);
  stem(g, .92);
}
function makeBrush(g) {
  const brush = new THREE.Group();
  g.add(brush); brush.position.y = 1.64; brush.rotation.z = -.36;
  // Tapered handle, rounded at the heel.
  const handle = new THREE.Shape();
  handle.moveTo(-.07,-.82);
  handle.quadraticCurveTo(-.16,-.76,-.15,-.60);
  handle.lineTo(-.11,.02); handle.lineTo(.11,.02); handle.lineTo(.15,-.60);
  handle.quadraticCurveTo(.16,-.76,.07,-.82);
  handle.quadraticCurveTo(0,-.87,-.07,-.82); handle.closePath();
  extrude(brush, handle, inset, 0, 0, 0, .19, .045);
  tube(brush, [[-.055,-.69,.13],[-.045,-.35,.13],[-.03,-.02,.13]], .018, bright);
  // Metal ferrule with two raised bands.
  const ferrule = polygon([[-.13,-.04],[-.20,.30],[.20,.30],[.13,-.04]]);
  extrude(brush, ferrule, copper, 0, 0, 0, .23, .025);
  for (const y of [.015,.23]) {
    extrude(brush, roundRect(y < .1 ? .29 : .39,.035,.015), bright, 0, y, .13, .035, .008);
  }
  // Pointed bristles with individually raised strands.
  const bristles = new THREE.Shape();
  bristles.moveTo(-.19,.29);
  bristles.bezierCurveTo(-.29,.50,-.08,.68,.15,.92);
  bristles.bezierCurveTo(.10,.72,.31,.53,.19,.29);
  bristles.closePath();
  extrude(brush, bristles, side, 0, 0, 0, .19, .035);
  for (let i = -2; i <= 2; i++) {
    const x = i * .062;
    tube(brush, [[x,.33,.135],[x*.88+.015,.52,.14],[x*.30+.09,.72,.11]], .012, i % 2 ? copper : bright);
  }
  tube(g, [[0,.72,0],[-.10,.79,0],[-.27,.90,0]], .068, side);
}
function makeHourglass(g) {
  const y = 1.63;
  for (const sign of [-1, 1]) {
    const cone = add(g, new THREE.CylinderGeometry(.37, .045, .66, 8, 1), crystal, 0, y + sign*.37, 0);
    if (sign < 0) cone.rotation.z = Math.PI;
    cylinder(g, .51, .095, copper, 0, y + sign*.79, 0, 48);
    cylinder(g, .47, .035, bright, 0, y + sign*.85, 0, 48);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .4;
    cylinder(g, .045, 1.53, bright, Math.cos(a)*.44, y, Math.sin(a)*.44, 20);
  }
  add(g, new THREE.OctahedronGeometry(.095), bright, 0, y-.07, 0);
}
function makeChat(g) {
  stem(g, 1.28);
  const bubble = (w,h) => {
    const s = roundRect(w,h,.18);
    return s;
  };
  const back = extrude(g, bubble(1.20,.83), side, .17, 1.82, -.20, .18, .045);
  back.rotation.z = -.12;
  const front = extrude(g, bubble(1.25,.82), copper, -.10, 1.58, .07, .23, .055);
  front.rotation.z = .09;
  extrude(g, polygon([[-.44,0],[-.10,0],[-.44,-.32]]), copper, 0,1.24,.07,.22,.035);
  extrude(g, roundRect(.99,.54,.13), inset, -.10, 1.60, .21, .025, .015).rotation.z = .09;
  for (let i = -1; i <= 1; i++) add(g, new THREE.SphereGeometry(.073, 24, 16), bright, -.10+i*.25, 1.61+i*.022, .25);
}
function makeBolt(g) {
  const bolt = polygon([[.17,.91],[-.61,-.08],[-.12,-.08],[-.30,-.87],[.63,.25],[.10,.25]]);
  const m = extrude(g, bolt, copper, 0,1.61,0,.27,.045); m.rotation.y = -.13;
  extrude(g, polygon([[.14,.79],[-.49,-.01],[-.07,.01],[.01,.25]]), bright, 0,1.61,.18,.012,.004);
  facet(g, [[.17,2.50,.17],[-.07,1.86,.27],[.63,1.86,.17]], copper);
  facet(g, [[-.07,1.86,.27],[-.30,.74,.17],[.63,1.86,.17]], side);
}
function makeLock(g) {
  stem(g, 1.04);
  const arc = add(g, new THREE.TorusGeometry(.39,.085,16,64,Math.PI), bright, 0,1.89,0);
  arc.rotation.z = 0;
  cylinder(g,.08,.25,copper,-.39,1.81,0);
  cylinder(g,.08,.25,copper,.39,1.81,0);
  extrude(g, roundRect(1.08,.84,.17), copper, 0,1.35,0,.31,.05);
  extrude(g, roundRect(.87,.64,.13), inset, 0,1.35,.19,.04,.018);
  add(g,new THREE.SphereGeometry(.11,24,16),bright,0,1.43,.235);
  extrude(g,polygon([[-.045,.03],[.045,.03],[.085,-.15],[-.085,-.15]]),bright,0,1.36,.245,.03,.008);
}
function makeSmile(g) {
  stem(g, 1.09);
  const torus = add(g,new THREE.TorusGeometry(.62,.105,20,80),copper,0,1.63,0);
  torus.rotation.y = -.12;
  const face = add(g,new THREE.CylinderGeometry(.53,.53,.12,64),inset,0,1.63,-.06);
  face.rotation.x = Math.PI/2;
  for (const x of [-.22,.22]) {
    const eye = add(g,new THREE.SphereGeometry(.10,24,16),bright,x,1.78,.08);
    eye.scale.y = 1.25;
  }
  tube(g,[[-.30,1.53,.10],[-.16,1.39,.10],[0,1.36,.10],[.16,1.39,.10],[.30,1.53,.10]],.054,bright);
}
function makeClips(g) {
  stem(g, 1.15);
  const board = new THREE.Group();
  g.add(board); board.position.y = 1.65; board.rotation.y = -.16; board.rotation.z = -.06;
  extrude(board, roundRect(1.45,.94,.13), side, 0,-.10,0,.29,.045);
  extrude(board, roundRect(1.32,.80,.10), copper, 0,-.10,.16,.07,.022);
  extrude(board, roundRect(1.15,.62,.08), inset, 0,-.10,.21,.04,.014);
  extrude(board, polygon([[-.18,-.34],[-.18,.13],[.25,-.10]]), bright, 0,0,.26,.055,.018);
  const arm = new THREE.Group(); board.add(arm); arm.position.set(-.03,.48,0); arm.rotation.z=.18;
  extrude(arm, roundRect(1.48,.22,.055), copper, 0,0,.02,.26,.025);
  for (let i=0;i<5;i++) {
    const x=-.60+i*.28;
    extrude(arm, polygon([[x,-.085],[x+.13,-.085],[x+.23,.085],[x+.10,.085]]), inset, 0,0,.17,.025,.005);
  }
  const pin=add(board,new THREE.CylinderGeometry(.085,.085,.10,24),bright,-.62,.38,.20);
  pin.rotation.x=Math.PI/2;
}
function makeDiscordEngagement(g) {
  stem(g, 1.18);
  const badge = new THREE.Group();
  g.add(badge); badge.position.y = 1.65; badge.rotation.y = -.13;
  const message = polygon([[-.76,.53],[-.53,.76],[.53,.76],[.76,.53],[.76,-.30],[.53,-.53],[-.13,-.53],[-.49,-.80],[-.49,-.53],[-.76,-.30]]);
  extrude(badge, message, side, 0,0,0,.26,.045);
  extrude(badge, message, copper, 0,0,.12,.12,.03);
  const face = extrude(badge, message, inset, 0,0,.20,.035,.015);
  face.scale.set(.82,.82,1);
  for (const [x,h] of [[-.34,.28],[0,.53],[.34,.39]]) {
    extrude(badge, roundRect(.13,h,.055), bright, x,.10,.255,.055,.012);
  }
}
function makeEye(g) {
  stem(g, 1.31);
  const s = new THREE.Shape();
  s.moveTo(-.83,0); s.quadraticCurveTo(0,.93,.83,0); s.quadraticCurveTo(0,-.78,-.83,0); s.closePath();
  ringShape(g,s,.72,copper,0,1.65,0,.24,.045);
  const iris = add(g,new THREE.OctahedronGeometry(.36,0),bright,0,1.65,.02);
  iris.scale.set(.77,1.3,.65);
  add(g,new THREE.OctahedronGeometry(.14,0),crystal,0,1.65,.24);
}
function makeChampion(g) {
  stem(g, 1.28);
  const crown = polygon([[-.80,-.44],[-.91,.53],[-.42,.13],[0,.87],[.42,.13],[.91,.53],[.80,-.44]]);
  extrude(g,crown,copper,0,1.67,0,.31,.045);
  extrude(g,polygon([[-.68,-.31],[-.72,.19],[-.36,-.01],[0,.48],[.36,-.01],[.72,.19],[.68,-.31]]),inset,0,1.67,.18,.025,.015);
  extrude(g,roundRect(1.52,.14,.04),bright,0,1.22,.03,.38,.025);
  const jewel=add(g,new THREE.OctahedronGeometry(.20),bright,0,1.70,.23);
  jewel.scale.y=1.45;
}
const designs = {
  mod: makeMod, art: makeBrush, 'active-mod': makeHourglass, discord: makeChat,
  luck: makeBolt, personality: makeClips, viewer: makeSmile, rival: makeEye, champion: makeChampion,
  'discord-engagement': makeDiscordEngagement,
  signature: makeSignature
};

const requested = process.argv.slice(2);
for (const [name, design] of Object.entries(designs)) {
  if (requested.length && !requested.includes(name)) continue;
  const group = new THREE.Group(); group.name = 'eakq-' + name;
  pedestal(group); design(group);
  const box = new THREE.Box3().setFromObject(group), center = box.getCenter(new THREE.Vector3());
  group.position.sub(center);
  const glb = await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:true});
  await writeFile(path.join(out,name+'.glb'),Buffer.from(glb));
  await renderTrophy(group,name,out,signatureMetal);
  console.log('Created',name);
}
