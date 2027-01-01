import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const catalog = JSON.parse(await readFile('lib/catalog-data.json', 'utf8'));

test('each award has a transparent PNG and a loadable 3D model', async () => {
  const names = [...catalog.map(c => c.symbol), 'champion', 'signature'];
  for (const name of names) {
    const png = await readFile(`public/art/awards/${name}.png`);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png[25], 6, 'PNG must have an alpha channel');
    const glb = await readFile(`public/art/awards/${name}.glb`);
    assert.equal(glb.subarray(0, 4).toString(), 'glTF');
    assert.equal(glb.readUInt32LE(4), 2);
    assert.equal(glb.readUInt32LE(8), glb.length);
    const buffer = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength);
    const model = await new GLTFLoader().parseAsync(buffer, '');
    let meshes = 0;
    model.scene.traverse(object => { if (object.isMesh) meshes++; });
    assert.ok(meshes > 0, name + ' must contain geometry');
  }
});
