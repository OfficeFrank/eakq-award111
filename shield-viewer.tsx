'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Move, RotateCcw, RotateCw } from 'lucide-react';

const names = ['mod','art','active-mod','discord','luck','personality','viewer','rival'];
const outlines: number[][][] = [
  [[0,1.25],[1.03,.91],[.91,-.35],[.63,-.88],[0,-1.28],[-.63,-.88],[-.91,-.35],[-1.03,.91]],
  [[0,1.28],[.83,1.02],[1.08,.68],[.85,-.48],[.48,-.96],[0,-1.27],[-.48,-.96],[-.85,-.48],[-1.08,.68],[-.83,1.02]],
  [[0,1.23],[1.02,.95],[1.02,.17],[.78,-.55],[.42,-.98],[0,-1.27],[-.42,-.98],[-.78,-.55],[-1.02,.17],[-1.02,.95]],
  [[0,1.3],[.70,1.05],[1.08,.79],[.94,-.34],[.61,-.89],[0,-1.27],[-.61,-.89],[-.94,-.34],[-1.08,.79],[-.7,1.05]],
  [[0,1.22],[1.02,.96],[.9,.44],[.99,.13],[.67,-.69],[0,-1.28],[-.67,-.69],[-.99,.13],[-.9,.44],[-1.02,.96]],
  [[0,1.3],[.91,1.0],[1.04,.4],[.83,-.48],[.47,-.97],[0,-1.28],[-.47,-.97],[-.83,-.48],[-1.04,.4],[-.91,1.0]],
  [[0,1.3],[1.0,.92],[.95,-.18],[.69,-.7],[.29,-1.04],[0,-1.28],[-.29,-1.04],[-.69,-.7],[-.95,-.18],[-1,.92]],
  [[0,1.3],[.76,1.03],[1.06,.76],[.9,-.35],[.56,-.89],[0,-1.28],[-.56,-.89],[-.9,-.35],[-1.06,.76],[-.76,1.03]]
];
const glyphs = [
  'M32 5 L54 14 L51 38 Q47 51 32 59 Q17 51 13 38 L10 14 Z M22 31 L29 38 L43 22',
  'M32 8 C17 8 7 20 8 34 C9 48 21 55 34 54 C40 53 42 49 39 45 C36 41 40 37 46 38 C54 39 58 32 54 23 C51 14 42 8 32 8 Z M20 24 a3 3 0 1 0 0 .1 M29 17 a3 3 0 1 0 0 .1 M41 19 a3 3 0 1 0 0 .1 M17 35 a3 3 0 1 0 0 .1 M39 44 L57 26 L60 29 L43 47',
  'M32 12 a8 8 0 1 0 0 .1 M16 19 a6 6 0 1 0 0 .1 M48 19 a6 6 0 1 0 0 .1 M18 47 V41 Q18 29 32 29 Q46 29 46 41 V47 Z M7 41 V35 Q7 27 17 27 M57 41 V35 Q57 27 47 27',
  'M11 13 H53 Q57 13 57 18 V40 Q57 45 52 45 H33 L21 54 V45 H12 Q7 45 7 40 V18 Q7 13 11 13 Z M20 27 H44 M20 34 H37',
  'M32 5 L40 22 L58 25 L45 38 L48 57 L32 48 L16 57 L19 38 L6 25 L24 22 Z M35 10 L28 27 L36 31 L28 45',
  'M16 38 Q8 33 10 23 Q13 7 32 7 Q51 7 54 23 Q56 33 48 38 L46 48 L39 48 L37 55 H27 L25 48 H18 Z M20 28 a5 5 0 1 0 0 .1 M44 28 a5 5 0 1 0 0 .1 M28 39 L32 35 L36 39 M26 48 H38',
  'M25 12 a9 9 0 1 0 0 .1 M9 52 V45 Q9 29 25 29 Q33 29 39 35 M49 26 L52 32 L59 33 L54 38 L55 45 L49 42 L43 45 L44 38 L39 33 L46 32 Z',
  'M8 19 Q20 20 32 11 Q44 20 56 19 L51 38 Q43 52 32 55 Q21 52 13 38 Z M15 28 Q23 24 28 30 Q22 37 15 28 Z M49 28 Q41 24 36 30 Q42 37 49 28 Z M27 43 Q32 46 37 43'
];

function shapeFrom(points: number[][], scale = 1) {
  const shape = new THREE.Shape();
  points.forEach(([x,y], i) => i ? shape.lineTo(x*scale, y*scale) : shape.moveTo(x*scale, y*scale));
  shape.closePath();
  return shape;
}

function decal(index: number, hero: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const chrome = ctx.createLinearGradient(0, 40, 390, 460);
  [[0,'#777'],[.18,'#fff'],[.32,'#888'],[.47,'#f5f5f5'],[.61,'#777'],[.78,'#fff'],[1,'#555']].forEach(([p,c]) => chrome.addColorStop(Number(p),String(c)));
  ctx.strokeStyle = chrome;
  ctx.fillStyle = chrome;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (hero) {
    ctx.save(); ctx.translate(157, 55); ctx.scale(3.1, 3.1);
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D('M8 22 L19 31 L32 10 L45 31 L56 22 L51 47 L13 47 Z M15 52 H49'));
    ctx.restore();
    ctx.font = 'italic 900 172px Arial'; ctx.textAlign = 'center'; ctx.fillText('eakq', 256, 310);
    ctx.fillRect(202, 342, 108, 4);
  } else {
    ctx.save(); ctx.translate(112, 94); ctx.scale(4.5,4.5);
    ctx.lineWidth = 3; ctx.stroke(new Path2D(glyphs[index])); ctx.restore();
    ctx.font = 'italic 900 55px Arial'; ctx.textAlign = 'center'; ctx.fillText('eakq', 256, 426);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function ShieldViewer({ symbol = 'mod', hero = false, modelUrl, preview = false, onPreviewReady }: {
  symbol?: string; hero?: boolean; modelUrl?: string | null; preview?: boolean; onPreviewReady?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const spinning = useRef(false);
  const [spin, setSpin] = useState(false);
  const [failed, setFailed] = useState(false);
  const index = Math.max(0, names.indexOf(symbol));

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
    catch { setFailed(true); return; }
    setFailed(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
    camera.position.set(1.85, 1.25, hero ? 6.8 : 5.9);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = !preview;
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 9;
    controls.target.set(0, -.15, 0);
    controls.update(); controls.saveState();
    controlsRef.current = controls;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, .04);
    scene.environment = environment.texture;
    room.dispose();
    scene.add(new THREE.AmbientLight(0xffffff, .4));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(-3, 5, 4); scene.add(light);
    const rim = new THREE.DirectionalLight(0xffffff, 2);
    rim.position.set(4, 1, -3); scene.add(rim);

    const group = new THREE.Group(); scene.add(group);
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d5d5, metalness: 1, roughness: .16 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x171717, metalness: .78, roughness: .36 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: .95, roughness: .22 });
    const texture = decal(index, hero);
    function base(radius: number, height: number, y: number, material: THREE.Material) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius*1.04, height, 64), material);
      mesh.position.y = y; group.add(mesh);
    }
    {
    const points = outlines[hero ? 0 : index];
    const extrude = (scale: number, depth: number, bevel: number, material: THREE.Material, z: number) => {
      const geo = new THREE.ExtrudeGeometry(shapeFrom(points, scale), {
        depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, steps: 1
      });
      const mesh = new THREE.Mesh(geo, material); mesh.position.z = z; group.add(mesh);
    };
    extrude(1, .19, .045, chrome, -.12);
    extrude(.93, .055, .025, trim, .095);
    extrude(.88, .04, .018, chrome, .15);
    extrude(.84, .035, .025, dark, .19);
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(1.12,1.12),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    emblem.position.set(0, .05, .259); group.add(emblem);
    base(.91,.17,-1.53,dark); base(.94,.035,-1.44,chrome);
    base(.74,.13,-1.38,trim); base(.76,.025,-1.31,chrome);
    }
    let custom: THREE.Group | null = null;
    let disposed = false;
    let ready = !modelUrl;
    if (modelUrl) {
      new GLTFLoader().load(modelUrl, gltf => {
        if (disposed) return;
        custom = gltf.scene;
        const box = new THREE.Box3().setFromObject(custom);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        custom.position.sub(center);
        const holder = new THREE.Group(); holder.add(custom);
        holder.scale.setScalar(3 / Math.max(size.x, size.y, size.z, .001));
        group.visible = false; scene.add(holder);
        ready = true;
      }, undefined, () => { ready = true; });
    }
    const resize = () => {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h);
    };
    const observer = new ResizeObserver(resize); observer.observe(container); resize();
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.autoRotate = preview || spinning.current;
      controls.autoRotateSpeed = preview ? 2 : 1.3;
      controls.update(); renderer.render(scene, camera);
      if (preview && ready) {
        onPreviewReady?.();
        ready = false;
      }
    };
    animate();
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose();
      controlsRef.current = null;
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const mats = Array.isArray(object.material) ? object.material : [object.material];
          mats.forEach(m => m.dispose());
        }
      });
      texture.dispose(); environment.dispose(); pmrem.dispose(); renderer.dispose();
      if (preview) renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [index, hero, modelUrl, preview, onPreviewReady]);

  if (preview) return <div className="viewer-preview" aria-hidden="true"><div className="viewer-canvas" ref={host} /></div>;
  return <div className="viewer">
    <div className="viewer-canvas" ref={host}>
      {failed && <img className="viewer-fallback" src={hero ? '/art/hero-trophy.svg' : `/art/${names[index]}.svg`} alt="معاينة المجسم" />}
    </div>
    <div className="viewer-controls">
      <span><Move size={16} /> {failed ? 'العرض ثلاثي الأبعاد غير متاح' : 'اسحب لتدوير المجسم'}</span>
      <div>
        <button disabled={failed} onClick={() => { spinning.current = !spin; setSpin(!spin); }} aria-pressed={spin}>
          <RotateCw size={17} /> {spin ? 'إيقاف الدوران' : 'تشغيل الدوران'}
        </button>
        <button disabled={failed} onClick={() => { controlsRef.current?.reset(); spinning.current = false; setSpin(false); }}><RotateCcw size={17} /> إعادة الضبط</button>
      </div>
    </div>
  </div>;
}
