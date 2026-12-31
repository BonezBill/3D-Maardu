import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const BOUNDS = { south: 59.465, west: 25.000, north: 59.492, east: 25.045 };
const CENTER_LAT = (BOUNDS.south + BOUNDS.north) / 2;
const CENTER_LON = (BOUNDS.west + BOUNDS.east) / 2;
const METRES_PER_DEGREE = 111320;
const LON_SCALE = METRES_PER_DEGREE * Math.cos(CENTER_LAT * Math.PI / 180);
const root = document.querySelector("#game");
const status = document.querySelector("#status");
const detail = document.querySelector("#detail");
const errorBox = document.querySelector("#error");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eb7c5);
scene.fog = new THREE.Fog(0x9eb7c5, 1800, 9000);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.5, 16000);
camera.position.set(1900, 1800, 2200);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
root.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.target.set(0, 0, 0);
controls.minDistance = 35;
controls.maxDistance = 9000;
controls.maxPolarAngle = Math.PI * 0.48;
controls.screenSpacePanning = false;

scene.add(new THREE.HemisphereLight(0xe4f1ff, 0x58634d, 1.7));
const sun = new THREE.DirectionalLight(0xfff0d7, 2.0);
sun.position.set(-1800, 2600, 1200);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(6200, 4300),
  new THREE.MeshStandardMaterial({ color: 0x71866c, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1;
scene.add(ground);

function project(lat, lon) {
  return [(lon - CENTER_LON) * LON_SCALE, -(lat - CENTER_LAT) * METRES_PER_DEGREE];
}
function setStatus(message) { status.textContent = message; }

function makeMergedMesh(positionSets, material, yOffset = 0) {
  const vertices = [];
  const indices = [];
  for (const positions of positionSets) {
    const base = vertices.length / 3;
    for (const p of positions) vertices.push(p[0], p[1] + yOffset, p[2]);
    for (let i = 0; i < positions.length; i++) indices.push(base + i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);
  return mesh;
}

function buildingHeight(tags) {
  const rawHeight = Number.parseFloat(tags.height || "");
  if (Number.isFinite(rawHeight) && rawHeight >= 2 && rawHeight <= 180) return rawHeight;
  const levels = Number.parseFloat(tags["building:levels"] || tags.levels || "");
  if (Number.isFinite(levels) && levels >= 1 && levels <= 45) return levels * 3.05;
  const type = tags.building || "yes";
  if (["house", "detached", "semidetached_house", "bungalow"].includes(type)) return 7.5;
  if (["industrial", "warehouse", "retail", "commercial"].includes(type)) return 8;
  if (["school", "hospital", "public"].includes(type)) return 12;
  return 10.5;
}

function buildBuildingGeometry(ways, nodes) {
  const groups = new Map();
  const mats = [
    new THREE.MeshStandardMaterial({ color: 0xd7c9ae, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xc9cdd0, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xe0d7bd, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xd6b18b, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xb9c2c3, roughness: 0.92 })
  ];
  for (const way of ways) {
    const t = way.tags || {};
    if (!t.building && !t["building:part"]) continue;
    if (way.nodes.length < 4 || way.nodes[0] !== way.nodes[way.nodes.length - 1]) continue;
    const ring = way.nodes.slice(0, -1).map(id => nodes.get(id)).filter(Boolean);
    if (ring.length < 3) continue;
    const points = ring.map(n => project(n.lat, n.lon));
    const area = THREE.ShapeUtils.area(points.map(p => new THREE.Vector2(p[0], p[1])));
    if (Math.abs(area) < 8 || Math.abs(area) > 80000) continue;
    const height = buildingHeight(t);
    const type = t.building || "yes";
    const matIndex = type === "retail" || type === "commercial" ? 3 :
      type === "industrial" || type === "warehouse" ? 4 :
      type === "house" || type === "detached" ? 2 :
      (Number.parseFloat(t["building:levels"] || "0") >= 5 ? 1 : 0);
    const group = groups.get(matIndex) || [];
    const base = group.length / 3;
    const triangulated = THREE.ShapeUtils.triangulateShape(
      points.map(p => new THREE.Vector2(p[0], p[1])), []
    );
    for (const tri of triangulated) {
      for (const index of tri) {
        const p = points[index];
        group.push(p[0], height, p[1]);
      }
    }
    // Side walls: each footprint edge is a vertical quad, split into two triangles.
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      group.push(a[0], 0, a[1], b[0], 0, b[1], b[0], height, b[1]);
      group.push(a[0], 0, a[1], b[0], height, b[1], a[0], height, a[1]);
    }
    groups.set(matIndex, group);
  }
  for (const [index, flat] of groups) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(flat, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, mats[index]);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    scene.add(mesh);
  }
}

function buildRoads(ways, nodes) {
  const buckets = new Map();
  const widthFor = type => ({
    motorway: 13, trunk: 12, primary: 10, secondary: 8, tertiary: 6.5,
    residential: 5.5, unclassified: 4.5, living_street: 4.5,
    service: 3.2, track: 2.8, cycleway: 2.2, footway: 1.7,
    path: 1.5, pedestrian: 3, steps: 1.4
  }[type] || 2.5);
  for (const way of ways) {
    const type = way.tags?.highway;
    if (!type) continue;
    const pts = way.nodes.map(id => nodes.get(id)).filter(Boolean).map(n => project(n.lat, n.lon));
    if (pts.length < 2) continue;
    const bucket = buckets.get(type) || [];
    const half = widthFor(type) / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const nx = -dz / len * half, nz = dx / len * half;
      bucket.push(
        [a[0] + nx, 0.04, a[1] + nz], [b[0] + nx, 0.04, b[1] + nz],
        [b[0] - nx, 0.04, b[1] - nz], [a[0] - nx, 0.04, a[1] - nz]
      );
    }
    buckets.set(type, bucket);
  }
  const colors = {
    motorway: 0x353a3d, trunk: 0x393e41, primary: 0x42484b,
    secondary: 0x484e50, tertiary: 0x505658, residential: 0x555b5d,
    unclassified: 0x5b6263, living_street: 0x626968, service: 0x666d6a,
    track: 0x887f6c, footway: 0xb9b6a8, path: 0xaaa18d,
    cycleway: 0xa6a995, pedestrian: 0xc2bda9, steps: 0xaaa69a
  };
  for (const [type, quads] of buckets) {
    const positions = [];
    for (const q of quads) {
      positions.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    scene.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: colors[type] || 0x555b5d, roughness: 1, side: THREE.DoubleSide
    })));
  }
}

function buildWater(ways, nodes) {
  const material = new THREE.MeshStandardMaterial({ color: 0x477f98, roughness: 0.32, metalness: 0.05, side: THREE.DoubleSide });
  for (const way of ways) {
    const t = way.tags || {};
    if (!(t.natural === "water" || t.water || t.landuse === "reservoir")) continue;
    if (way.nodes.length < 4 || way.nodes[0] !== way.nodes[way.nodes.length - 1]) continue;
    const points = way.nodes.slice(0, -1).map(id => nodes.get(id)).filter(Boolean).map(n => project(n.lat, n.lon));
    if (points.length < 3) continue;
    const shape = new THREE.Shape(points.map((p, i) => i ? new THREE.Vector2(p[0], p[1]) : new THREE.Vector2(p[0], p[1])));
    const geometry = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.12;
    scene.add(mesh);
  }
}

function addPlaceMarkers(elements, nodes) {
  const seen = new Set();
  for (const el of elements) {
    if (el.type !== "node" || !el.tags?.name) continue;
    const t = el.tags;
    if (!(t.amenity || t.shop || t.leisure || t.tourism || t.historic)) continue;
    const p = project(el.lat, el.lon);
    const key = t.name + ":" + Math.round(p[0] / 8) + ":" + Math.round(p[1] / 8);
    if (seen.has(key)) continue;
    seen.add(key);
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8c66a }));
    marker.position.set(p[0], 0.8, p[1]);
    scene.add(marker);
  }
}

async function loadCity() {
  setStatus("Loading real Maardu map…");
  const bbox = [BOUNDS.south, BOUNDS.west, BOUNDS.north, BOUNDS.east].join(",");
  const query = `[out:json][timeout:90];(way["building"](${bbox});way["building:part"](${bbox});way["highway"](${bbox});way["natural"="water"](${bbox});way["water"](${bbox});way["landuse"="reservoir"](${bbox});node["amenity"](${bbox});node["shop"](${bbox});node["leisure"](${bbox});node["tourism"](${bbox}););out body;>;out skel qt;`;
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
  ];
  let data;
  let lastError;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: "data=" + encodeURIComponent(query)
      });
      if (!response.ok) throw new Error("Overpass HTTP " + response.status);
      data = await response.json();
      break;
    } catch (e) { lastError = e; }
  }
  if (!data) throw lastError || new Error("Map data unavailable");
  const nodes = new Map();
  for (const el of data.elements) {
    if (el.type === "node") nodes.set(el.id, el);
  }
  const ways = data.elements.filter(el => el.type === "way");
  const buildings = ways.filter(w => w.tags?.building || w.tags?.["building:part"]).length;
  const roads = ways.filter(w => w.tags?.highway).length;
  buildRoads(ways, nodes);
  buildBuildingGeometry(ways, nodes);
  buildWater(ways, nodes);
  addPlaceMarkers(data.elements, nodes);
  controls.target.set(0, 0, 0);
  camera.position.set(1900, 1800, 2200);
  setStatus(`Real OSM map loaded · ${buildings} buildings · ${roads} road segments`);
  detail.textContent = "Maardu · OpenStreetMap geometry · summer blockout";
}

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener("resize", resize);

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
loadCity().catch(error => {
  setStatus("Map data could not be loaded");
  errorBox.textContent = "Не удалось получить геометрию OSM: " + error.message +
    ". Проверь подключение к интернету и обнови страницу.";
});
