import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('#cam'), home = document.querySelector('#home');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene(), view = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const light = (color, power, x, y, z) => { const l = new THREE.DirectionalLight(color, power); l.position.set(x, y, z); scene.add(l); };
light(0xffffff, 2.2, -4, 5, 6); light(0xff5430, 4, 6, 1, -3); light(0xffd9b0, 1.2, -6, -2, -2);

const mat = (o) => new THREE.MeshStandardMaterial(o);
const body = mat({ color: 0x17151a, roughness: 0.42, metalness: 0.55 });
const black = mat({ color: 0x08080a, roughness: 0.28, metalness: 0.7 });
const metal = mat({ color: 0xcfc8bd, roughness: 0.24, metalness: 1 });
const red = mat({ color: 0xc92a18, roughness: 0.3, metalness: 0.4 });

/* leather grain drawn once, used as a bump map */
const grain = document.createElement('canvas'); grain.width = grain.height = 256;
const g = grain.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() > 0.5 ? '#c0c0c0' : '#404040'; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 0, 7); g.fill(); }
const bump = new THREE.CanvasTexture(grain); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 2);
const leather = mat({ color: 0x0d0b0c, roughness: 0.8, bumpMap: bump, bumpScale: 2 });

const rig = new THREE.Group(); scene.add(rig);
const add = (geo, m, x = 0, y = 0, z = 0, parent = rig) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
const box = (w, h, d, r, m, x, y, z) => add(new RoundedBoxGeometry(w, h, d, 5, r), m, x, y, z);
const cyl = (r, h, m, x, y, z, parent) => add(new THREE.CylinderGeometry(r, r, h, 64), m, x, y, z, parent);
/* dial or ring with real knurled teeth */
function knurled(r, len, teeth, m, parent) {
  const group = new THREE.Group(); parent.add(group);
  cyl(r, len, m, 0, 0, 0, group);
  const ridges = new THREE.InstancedMesh(new THREE.BoxGeometry(r * 0.045, len * 0.92, r * 0.07), m, teeth);
  const d = new THREE.Object3D();
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; d.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); d.rotation.y = a; d.updateMatrix(); ridges.setMatrixAt(i, d.matrix); }
  group.add(ridges); return group;
}

/* body */
box(4.6, 2.5, 1.2, 0.22, body, 0, 0, -0.9);
box(4.64, 1.65, 1.24, 0.1, leather, 0, -0.18, -0.9);
box(1.05, 2.4, 1.15, 0.45, leather, 1.82, -0.05, -0.25);
box(1.75, 0.8, 1.05, 0.18, body, -0.1, 1.45, -0.95);
box(0.8, 0.12, 0.7, 0.04, metal, -0.1, 1.91, -0.95);
box(1.1, 0.52, 0.1, 0.05, black, -0.1, 1.45, -0.4);
for (const [x, r, teeth, m] of [[1.35, 0.46, 56, metal], [-1.55, 0.4, 48, black]]) { const d = knurled(r, 0.34, teeth, m, rig); d.position.set(x, 1.4, -0.9); }
const button = cyl(0.21, 0.24, red, 1.95, 1.36, -0.28); button.rotation.x = 0.2;
for (const x of [-2.36, 2.36]) add(new THREE.TorusGeometry(0.17, 0.045, 12, 32), metal, x, 0.85, -0.9).rotation.y = Math.PI / 2;
const lamp = add(new THREE.SphereGeometry(0.11, 32, 16), new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2a10, emissiveIntensity: 1.5 }), -1.75, 0.85, -0.27);

/* lens: each layer slides forward on scroll */
const layers = [];
const layer = (z, spread) => { const group = new THREE.Group(); group.position.z = z; group.userData = { z, spread }; rig.add(group); layers.push(group); return group; };
const tube = (r, len, m, parent, z = 0) => { const o = add(new THREE.CylinderGeometry(r, r, len, 96, 1, true), m, 0, 0, z, parent); o.rotation.x = Math.PI / 2; return o; };
const ring = (r, t, m, parent, z = 0) => add(new THREE.TorusGeometry(r, t, 20, 128), m, 0, 0, z, parent);
const wall = m => Object.assign(m.clone(), { side: THREE.DoubleSide });
const hollow = wall(black);

const mount = layer(-0.2, 0); tube(1.3, 0.4, hollow, mount); ring(1.3, 0.06, metal, mount, 0.2);
const focus = layer(0.33, 0.8); const grip = knurled(1.24, 0.62, 110, leather, focus); grip.rotation.x = Math.PI / 2;
grip.children[0].geometry = new THREE.CylinderGeometry(1.24, 1.24, 0.62, 96, 1, true); grip.children[0].material = wall(leather);
const barrel = layer(0.86, 1.6); tube(1.18, 0.44, hollow, barrel); ring(1.18, 0.035, red, barrel, -0.12); ring(1.19, 0.05, metal, barrel, 0.22);

/* aperture blades */
const iris = layer(0.55, 2.35), blades = [];
const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.62, 0.08, 0.98, 0.62); shape.lineTo(0.3, 0.92); shape.quadraticCurveTo(0.05, 0.45, 0, 0);
const bladeGeo = new THREE.ShapeGeometry(shape, 24), bladeMat = mat({ color: 0x25222a, roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide });
for (let i = 0; i < 9; i++) { const pivot = new THREE.Group(); const a = (i / 9) * Math.PI * 2; pivot.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, i * 0.003); pivot.rotation.z = a; iris.add(pivot); const b = add(bladeGeo, bladeMat, 0, 0, 0, pivot); blades.push(b); }
ring(0.99, 0.07, black, iris);

/* front glass */
const front = layer(1.14, 3.1);
const ringCanvas = document.createElement('canvas'); ringCanvas.width = ringCanvas.height = 1024;
const t = ringCanvas.getContext('2d'), label = new THREE.CanvasTexture(ringCanvas); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 8;
function lettering() {
  t.fillStyle = '#0a0909'; t.fillRect(0, 0, 1024, 1024); t.fillStyle = '#f4eee6'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.font = "800 62px 'Big Shoulders Display', Impact, sans-serif";
  const write = (str, mid) => { const step = 0.105; [...str].forEach((c, i) => { t.save(); t.translate(512, 512); t.rotate(mid + (i - (str.length - 1) / 2) * step); t.fillText(c, 0, -442); t.restore(); }); };
  write('SHOTBYSHAMMAS', 0); write('50mm  1:1.8', Math.PI);
  label.needsUpdate = true;
}
lettering(); document.fonts?.load("800 62px 'Big Shoulders Display'").then(lettering);
add(new THREE.RingGeometry(0.9, 1.12, 128), mat({ map: label, roughness: 0.5, metalness: 0.3 }), 0, 0, 0.02, front);
ring(1.13, 0.06, black, front); ring(0.89, 0.035, metal, front, 0.03);
const glass = new THREE.MeshPhysicalMaterial({ color: 0x4a1d52, metalness: 0.2, roughness: 0.02, transparent: true, opacity: 0.42, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, envMapIntensity: 2.5, depthWrite: false });
const dome = add(new THREE.SphereGeometry(1.6, 96, 48, 0, Math.PI * 2, 0, Math.asin(0.89 / 1.6)), glass, 0, 0, -1.6 * Math.cos(Math.asin(0.89 / 1.6)) - 0.02, front);
dome.rotation.x = Math.PI / 2; dome.position.z = -1.3;
add(new THREE.CircleGeometry(1.15, 64), mat({ color: 0x050305, roughness: 1 }), 0, 0, -0.45, mount);
rig.children.forEach((o) => { if (o.isMesh) o.userData.body = true; });

/* ---------- input ---------- */
let px = 0, py = 0, dragX = 0, dragY = 0, spin = 0, held = null, shutter = 0;
addEventListener('pointermove', (e) => {
  px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5;
  if (!held) return;
  const dx = (e.clientX - held.x) * 0.008;
  dragX += dx; dragY = Math.max(-0.8, Math.min(0.8, dragY + (e.clientY - held.y) * 0.006));
  spin = dx; held = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointerdown', (e) => { held = { x: e.clientX, y: e.clientY }; spin = 0; });
addEventListener('pointerup', () => { held = null; });
addEventListener('pointercancel', () => { held = null; });
const flash = document.querySelector('#flash');
document.querySelector('#snap').addEventListener('click', () => {
  shutter = 1; flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
});

/* ---------- loop ---------- */
let w = 0, h = 0, last = performance.now(), progress = 0, visible = true, born = last;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(home);
const damp = (from, to, speed, dt) => from + (to - from) * (1 - Math.exp(-speed * dt));
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!visible) return;
  if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false); view.aspect = w / h; view.updateProjectionMatrix();
  }
  const goal = Math.min(1, Math.max(0, scrollY / Math.max(1, home.offsetHeight - innerHeight)));
  progress = still ? goal : damp(progress, goal, 6, dt);
  const e = progress * progress * (3 - 2 * progress), time = still ? 0 : now / 1000;
  const intro = still ? 1 : 1 - Math.pow(1 - Math.min(1, (now - born) / 1600), 4);
  if (!held) { spin *= Math.exp(-4 * dt); dragX = damp(dragX + spin, 0, 0.7, dt); dragY = damp(dragY, 0, 0.9, dt); }

  /* fit the camera to narrow and wide screens */
  const half = Math.tan(THREE.MathUtils.degToRad(15));
  const dist = Math.max(3.4 / half, (3 + e * 1.4) / (half * view.aspect)) * (1 + (1 - intro) * 0.5);
  view.position.set(0, 0, dist);

  rig.rotation.y = -0.38 - e * 0.75 + px * 0.5 + dragX + Math.sin(time * 0.5) * 0.05 - (1 - intro) * 2.4;
  rig.rotation.x = 0.14 + e * 0.12 + py * 0.25 + dragY + Math.sin(time * 0.7) * 0.02;
  rig.position.set(e * 1.3, -0.25 + Math.sin(time * 0.9) * 0.06 - (view.aspect < 0.8 ? 0.6 : 0), -e * 1.2);
  for (const l of layers) l.position.z = l.userData.z + l.userData.spread * e * 0.9;

  shutter = Math.max(0, shutter - dt * 2.6);
  const open = 0.55 - Math.sin(shutter * Math.PI) * 0.9 + Math.sin(time * 0.8) * 0.07 - e * 0.15;
  for (const b of blades) b.rotation.z = 2.05 + open * 0.75;
  focus.rotation.z = e * 2.4 + shutter * 0.8;
  button.position.y = 1.36 - Math.sin(shutter * Math.PI) * 0.09;
  lamp.material.emissiveIntensity = 1 + shutter * 6;
  renderer.render(scene, view);
}
requestAnimationFrame(frame);
