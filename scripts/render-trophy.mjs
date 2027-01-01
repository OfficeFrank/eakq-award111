import * as THREE from 'three';
import sharp from 'sharp';
import path from 'node:path';

const view = new THREE.Vector3(3.5, 2.4, 11).normalize();
const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0), view).normalize();
const up = new THREE.Vector3().crossVectors(view, right).normalize();
const key = new THREE.Vector3(-.5,.85,1).normalize();
const rim = new THREE.Vector3(1,.35,-.65).normalize();
const half = key.clone().add(view).normalize();
const clamp = x => Math.max(0, Math.min(1, x));
const dot = (a,b) => a.x*b.x + a.y*b.y + a.z*b.z;
function boxLight(rx, ry, rz, dx, dy, dz, sx, sy) {
  const forward = rx*dx + ry*dy + rz*dz;
  if (forward <= .15) return 0;
  const u = (rx*dz - rz*dx) / forward;
  const v = (ry - forward*dy) / forward;
  const a = Math.max(0, 1 - Math.pow(Math.abs(u)/sx, 8));
  const b = Math.max(0, 1 - Math.pow(Math.abs(v)/sy, 8));
  return a*b;
}
function shade(mat, nx, ny, nz, screenX, screenY, signatureMetal) {
  const len = Math.hypot(nx,ny,nz) || 1;
  nx/=len; ny/=len; nz/=len;
  let vx=view.x*7-right.x*screenX-up.x*screenY;
  let vy=view.y*7-right.y*screenX-up.y*screenY;
  let vz=view.z*7-right.z*screenX-up.z*screenY;
  const vl=Math.hypot(vx,vy,vz); vx/=vl; vy/=vl; vz/=vl;
  const nv = Math.max(0, nx*vx + ny*vy + nz*vz);
  const rx=2*nv*nx-vx, ry=2*nv*ny-vy, rz=2*nv*nz-vz;
  const diffuse = Math.max(0,nx*key.x+ny*key.y+nz*key.z);
  const edge = Math.max(0,nx*rim.x+ny*rim.y+nz*rim.z);
  const spec = Math.pow(Math.max(0,nx*half.x+ny*half.y+nz*half.z), 65 / (1 + mat.roughness));
  const band = .055 + .27 * Math.max(0,ry) + .24 * Math.exp(-Math.pow((ry+.20)*8,2));
  const boxes = (boxLight(rx,ry,rz,-.55,.52,.65,.45,.78)*1.55
    + boxLight(rx,ry,rz,.70,.20,.68,.18,.90)*1.1
    + boxLight(rx,ry,rz,0,-.65,.76,.75,.16)*.62) * (1 - Math.max(0,mat.roughness-.18)*1.3);
  const metal = mat.metalness;
  const strength = .13 + diffuse*(1-metal)*.88 + edge*.22 + (band+boxes)*metal*1.65;
  const white = (spec*.88 + boxes*.24 + edge*.045) * (mat === signatureMetal ? .48 : 1);
  const c = mat.color;
  const gamma = x => Math.round(255 * Math.pow(clamp(x), 1/2.2));
  return [gamma(c.r*strength+white), gamma(c.g*strength+white), gamma(c.b*strength+white)];
}

export async function renderTrophy(group, name, out, signatureMetal = null) {
  group.updateMatrixWorld(true);
  const meshes = [], bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  group.traverse(obj => {
    if (!obj.isMesh) return;
    const geo = obj.geometry, pos = geo.getAttribute('position'), normal = geo.getAttribute('normal');
    const matrix = obj.matrixWorld, normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
    const vertices = [], normals = [], world = [];
    for (let i=0; i<pos.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(matrix);
      const n = new THREE.Vector3().fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize();
      world.push(p.toArray());
      const x=dot(p,right), y=dot(p,up), z=dot(p,view);
      bounds.minX=Math.min(bounds.minX,x); bounds.maxX=Math.max(bounds.maxX,x);
      bounds.minY=Math.min(bounds.minY,y); bounds.maxY=Math.max(bounds.maxY,y);
      vertices.push([x,y,z]); normals.push([n.x,n.y,n.z]);
    }
    meshes.push({ vertices, normals, world, index: geo.index?.array, mat: obj.material });
  });
  const size=1536, scale=Math.min(size*.84/(bounds.maxX-bounds.minX),size*.84/(bounds.maxY-bounds.minY));
  const cx=(bounds.minX+bounds.maxX)/2, cy=(bounds.minY+bounds.maxY)/2;
  const pixels=Buffer.alloc(size*size*4), depth=new Float32Array(size*size); depth.fill(-Infinity);
  const bottom=size/2+(cy-bounds.minY)*scale;
  for(let y=Math.max(0,Math.floor(bottom-size*.07));y<size;y++) for(let x=0;x<size;x++) {
    const u=(x-size/2)/(size*.36), v=(y-bottom)/(size*.052);
    const alpha=Math.exp(-3*(u*u+v*v))*155;
    pixels[(y*size+x)*4+3]=Math.round(alpha);
  }
  for (const {vertices, normals, world, index, mat} of meshes) {
    const pts=vertices.map(([x,y,z])=>[size/2+(x-cx)*scale,size/2-(y-cy)*scale,z]);
    const count=index?.length ?? pts.length;
    for(let t=0;t<count;t+=3) {
      const ia=index?index[t]:t, ib=index?index[t+1]:t+1, ic=index?index[t+2]:t+2;
      const a=pts[ia], b=pts[ib], c=pts[ic];
      const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
      if(Math.abs(den)<.00001) continue;
      const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))), x1=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))), y1=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      let na=normals[ia], nb=normals[ib], nc=normals[ic];
      if(mat.flatShading) {
        const va=new THREE.Vector3(...world[ib]).sub(new THREE.Vector3(...world[ia]));
        const vb=new THREE.Vector3(...world[ic]).sub(new THREE.Vector3(...world[ia]));
        na=nb=nc=va.cross(vb).normalize().toArray();
      }
      for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
        const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den;
        const v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den;
        const w=1-u-v;
        if(u<-.00001||v<-.00001||w<-.00001) continue;
        const z=u*a[2]+v*b[2]+w*c[2], p=y*size+x;
        if(z<=depth[p]) continue;
        depth[p]=z;
        const rgb=shade(mat,u*na[0]+v*nb[0]+w*nc[0],u*na[1]+v*nb[1]+w*nc[1],u*na[2]+v*nb[2]+w*nc[2],
          (x-size/2)/scale,(size/2-y)/scale,signatureMetal);
        pixels[p*4]=rgb[0]; pixels[p*4+1]=rgb[1]; pixels[p*4+2]=rgb[2]; pixels[p*4+3]=255;
      }
    }
  }
  await sharp(pixels,{raw:{width:size,height:size,channels:4}}).resize(1024,1024).png().toFile(path.join(out,name+'.png'));
}

