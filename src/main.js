import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const root = document.querySelector("#game");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eb7c5);
scene.fog = new THREE.Fog(0x9eb7c5, 180, 520);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1200);
camera.position.set(105, 115, 135);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 0, 0);
controls.minDistance = 25;
controls.maxDistance = 420;
controls.maxPolarAngle = Math.PI * 0.48;
controls.enablePan = true;

scene.add(new THREE.HemisphereLight(0xe4f1ff, 0x58634d, 2.0));
const sun = new THREE.DirectionalLight(0xfff0d7, 2.1);
sun.position.set(-100, 180, 80);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(420, 420),
  new THREE.MeshStandardMaterial({ color: 0x71866c, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.8;
scene.add(ground);

const grid = new THREE.GridHelper(420, 42, 0x536b5a, 0x879887);
grid.position.y = -0.65;
scene.add(grid);

// Temporary scale markers for Stage 1. Replace these with OSM-derived footprints.
const roadMat = new THREE.MeshStandardMaterial({ color: 0x42494d, roughness: 1 });
function road(x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), roadMat);
  mesh.position.set(x, -0.55, z);
  scene.add(mesh);
}
road(0, 0, 330, 13);
road(-45, 0, 13, 270);
road(75, 0, 11, 250);
road(0, -72, 250, 10);
road(0, 78, 260, 10);

const buildingMats = [
  0xd7c9ae, 0xc9cdd0, 0xe0d7bd, 0xd6b18b, 0xb9c2c3
].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));

function block(x, z, width, depth, height, materialIndex = 0) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    buildingMats[materialIndex % buildingMats.length]
  );
  mesh.position.set(x, height / 2 - 0.7, z);
  scene.add(mesh);
}
for (let i = 0; i < 7; i++) {
  block(-130 + i * 38, -45, 25, 30, 15 + (i % 3) * 2, i);
  block(-130 + i * 38, 48, 25, 32, 13 + (i % 4) * 2, i + 1);
}
for (let i = 0; i < 5; i++) {
  block(115, -105 + i * 48, 30, 27, 16 + (i % 2) * 3, i + 2);
}

const pond = new THREE.Mesh(
  new THREE.CircleGeometry(27, 48),
  new THREE.MeshStandardMaterial({ color: 0x477f98, roughness: 0.28, metalness: 0.08 })
);
pond.rotation.x = -Math.PI / 2;
pond.position.set(105, -0.48, 105);
scene.add(pond);

const resize = () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setSize(innerWidth, innerHeight);
};
addEventListener("resize", resize);

let frame = 0;
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
  frame++;
  if (frame === 2) status.textContent = "Stage 1 · blockout running";
}
try {
  animate();
} catch (error) {
  errorBox.textContent = "WebGL error: " + error.message;
  status.textContent = "Could not start";
}
