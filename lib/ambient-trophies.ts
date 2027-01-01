import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type Item = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; model: THREE.Group; phase: number };
const items = new Set<Item>();
const models = new Map<string, Promise<THREE.Group>>();
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let camera: THREE.OrthographicCamera;
let frame = 0;
let last = 0;

function initialize() {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(512, 512);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1.85, 1.85, 1.85, -1.85, .1, 100);
    camera.position.set(3.5, 2.4, 11);
    camera.lookAt(0, 0, 0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, .04).texture;
    room.dispose();
    pmrem.dispose();
    scene.add(new THREE.AmbientLight(0xffffff, .4));
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.set(-3, 5, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 2);
    rim.position.set(4, 1, -3); scene.add(rim);
    return true;
  } catch {
    renderer = null;
    return false;
  }
}
function loadModel(url: string) {
  let promise = models.get(url);
  if (!promise) {
    promise = new GLTFLoader().loadAsync(url).then(gltf => {
      const root = new THREE.Group();
      const model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      model.position.sub(center);
      root.add(model);
      root.scale.setScalar(3.05 / Math.max(size.x, size.y, size.z, .001));
      return root;
    }).catch(error => { models.delete(url); throw error; });
    models.set(url, promise);
  }
  return promise;
}
function tick(time: number) {
  frame = 0;
  if (!renderer || !items.size || document.hidden) return;
  if (time - last >= 50) {
    last = time;
    for (const item of items) {
      item.model.rotation.y = .24 * Math.sin(time * .00065 + item.phase);
      item.model.rotation.x = .035 * Math.sin(time * .00047 + item.phase);
      scene.add(item.model);
      renderer.render(scene, camera);
      item.context.clearRect(0, 0, 512, 512);
      item.context.drawImage(renderer.domElement, 0, 0);
      scene.remove(item.model);
    }
  }
  frame = requestAnimationFrame(tick);
}
function resume() {
  if (!document.hidden && items.size && !frame) frame = requestAnimationFrame(tick);
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', resume);

export function mountTrophy(canvas: HTMLCanvasElement, url: string, ready: () => void) {
  let active = true;
  let item: Item | undefined;
  const context = canvas.getContext('2d');
  if (!context || !initialize()) return () => {};
  loadModel(url).then(model => {
    if (!active) return;
    item = { canvas, context, model: model.clone(true), phase: Math.random() * Math.PI };
    items.add(item);
    // Keep the image visible until the first rendered frame is available.
    if (renderer) {
      scene.add(item.model); renderer.render(scene, camera);
      context.drawImage(renderer.domElement, 0, 0); scene.remove(item.model);
      ready();
    }
    resume();
  }).catch(() => {});
  return () => {
    active = false;
    if (item) items.delete(item);
    if (!items.size && frame) { cancelAnimationFrame(frame); frame = 0; }
  };
}
