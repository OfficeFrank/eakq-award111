import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { renderTrophy } from './render-trophy.mjs';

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

const [name, source] = process.argv.slice(2);
if (!['mod', 'art', 'rival'].includes(name) || !source) {
  throw Error('Usage: node scripts/import-trophy.mjs <mod|art|rival> <file.obj>');
}
const out = path.resolve('public/art/imported');
await mkdir(out, { recursive: true });
const vertices = [], faces = [];
const text = await readFile(source, 'utf8');
for (const line of text.split(/\r?\n/)) {
  if (line.startsWith('v ')) {
    const p = line.trim().split(/\s+/);
    vertices.push(Number(p[1]), Number(p[2]), Number(p[3]));
  } else if (line.startsWith('f ')) {
    const p = line.trim().split(/\s+/).slice(1).map(x => Number(x.split('/')[0]) - 1);
    for (let i = 1; i < p.length - 1; i++) faces.push(p[0], p[i], p[i+1]);
  }
}
const positions = new Float32Array(vertices), indices = new Uint32Array(faces);
await MeshoptSimplifier.ready;
const weld = MeshoptSimplifier.generatePositionRemap(positions, 3);
for (let i=0;i<indices.length;i++) indices[i] = weld[indices[i]];
const [reduced, error] = MeshoptSimplifier.simplify(indices, positions, 3, 600000, .001);
const [remap, count] = MeshoptSimplifier.compactMesh(reduced);
const compact = new Float32Array(count*3);
for (let old=0;old<remap.length;old++) {
  const next = remap[old];
  if (next !== 0xffffffff) compact.set(positions.subarray(old*3,old*3+3),next*3);
}

// Taubin smoothing removes fine surface ripples while retaining the silhouette.
function smoothSurface(points, triangles, iterations = 48) {
  const count=points.length/3, weights=new Uint32Array(count);
  const sums=new Float32Array(points.length), next=new Float32Array(points.length);
  for(let i=0;i<triangles.length;i+=3) {
    weights[triangles[i]]+=2; weights[triangles[i+1]]+=2; weights[triangles[i+2]]+=2;
  }
  for(let pass=0;pass<iterations*2;pass++) {
    sums.fill(0);
    for(let i=0;i<triangles.length;i+=3) {
      const a=triangles[i]*3,b=triangles[i+1]*3,c=triangles[i+2]*3;
      for(let k=0;k<3;k++) {
        sums[a+k]+=points[b+k]+points[c+k];
        sums[b+k]+=points[a+k]+points[c+k];
        sums[c+k]+=points[a+k]+points[b+k];
      }
    }
    const factor=pass%2===0 ? .5 : -.53;
    for(let i=0;i<count;i++) for(let k=0;k<3;k++) {
      const p=i*3+k;
      next[p]=weights[i] ? points[p]+factor*(sums[p]/weights[i]-points[p]) : points[p];
    }
    points.set(next);
  }
}
smoothSurface(compact,reduced);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position',new THREE.BufferAttribute(compact,3));
geometry.setIndex(new THREE.BufferAttribute(reduced,1));
geometry.computeVertexNormals();
geometry.normalizeNormals();
const normals=geometry.getAttribute('normal');
for(let i=0;i<normals.count;i++) {
  if(!Number.isFinite(normals.getX(i)) || normals.getX(i)**2+normals.getY(i)**2+normals.getZ(i)**2 < .5) {
    normals.setXYZ(i,0,1,0);
  }
}
geometry.computeBoundingBox();
const box=geometry.boundingBox, center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
const bodyIndices=[], baseIndices=[];
const baseLine=box.min.y+size.y*.19;
for(let i=0;i<reduced.length;i+=3) {
  const a=reduced[i], b=reduced[i+1], c=reduced[i+2];
  const y=(compact[a*3+1]+compact[b*3+1]+compact[c*3+1])/3;
  (y<baseLine ? baseIndices : bodyIndices).push(a,b,c);
}
const bodyMat=new THREE.MeshStandardMaterial({color:0xa5a7ae,metalness:.91,roughness:.32});
const baseMat=new THREE.MeshStandardMaterial({color:0x292b30,metalness:.74,roughness:.25});
const group=new THREE.Group(); group.name='Imported '+name;
for(const [index,mat] of [[bodyIndices,bodyMat],[baseIndices,baseMat]]) {
  if(!index.length) continue;
  const part=new THREE.BufferGeometry();
  part.setAttribute('position',geometry.getAttribute('position'));
  part.setAttribute('normal',geometry.getAttribute('normal'));
  part.setIndex(index);
  group.add(new THREE.Mesh(part,mat));
}
group.position.copy(center).multiplyScalar(-1);
const glb=await new GLTFExporter().parseAsync(group,{binary:true});
await writeFile(path.join(out,name+'.glb'),Buffer.from(glb));
await renderTrophy(group,name,out);
console.log(name+': '+indices.length/3+' → '+reduced.length/3+' triangles, relative error '+error);
