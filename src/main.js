import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {PlayerController} from "./player.js";
const B={south:59.465,west:25,north:59.492,east:25.045}, CLAT=(B.south+B.north)/2, CLON=(B.west+B.east)/2;
const M=111320, LS=M*Math.cos(CLAT*Math.PI/180), root=document.querySelector("#game"), status=document.querySelector("#status"), detail=document.querySelector("#detail"), errorBox=document.querySelector("#error");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9eb7c5);scene.fog=new THREE.Fog(0x9eb7c5,1200,6500);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,10000);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;root.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=4;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.48;controls.enablePan=false;
scene.add(new THREE.HemisphereLight(0xe4f1ff,0x58634d,1.8));const sun=new THREE.DirectionalLight(0xfff0d7,2);sun.position.set(-800,1200,600);scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(6200,4300),new THREE.MeshStandardMaterial({color:0x71866c,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;scene.add(ground);
const project=(lat,lon)=>[(lon-CLON)*LS,-(lat-CLAT)*M], collisions=[];
function height(t){const h=parseFloat(t.height),l=parseFloat(t["building:levels"]||t.levels);if(Number.isFinite(h)&&h>=2&&h<=180)return h;if(Number.isFinite(l)&&l>=1&&l<=45)return l*3.05;const k=t.building||"yes";if(["house","detached","semidetached_house","bungalow"].includes(k))return 7.5;if(["industrial","warehouse","retail","commercial"].includes(k))return 8;if(["school","hospital","public"].includes(k))return 12;return 10.5;}
function buildings(ways,nodes){
 const groups=new Map(),windowMatrices=[],frameMatrices=[],mats=[0xd7c9ae,0xc9cdd0,0xe0d7bd,0xd6b18b,0xb9c2c3].map(color=>new THREE.MeshStandardMaterial({color,roughness:.92})),glassMat=new THREE.MeshStandardMaterial({color:0x344c58,roughness:.28,metalness:.12}),frameMat=new THREE.MeshStandardMaterial({color:0xc9c2b5,roughness:.82}),roofDefault=new THREE.MeshStandardMaterial({color:0x62584d,roughness:.94});
 for(const w of ways){const t=w.tags||{};if(!t.building&&!t["building:part"])continue;if(w.nodes.length<4||w.nodes[0]!==w.nodes.at(-1))continue;
 const ring=w.nodes.slice(0,-1).map(id=>nodes.get(id)).filter(Boolean);if(ring.length<3)continue;const p=ring.map(n=>project(n.lat,n.lon)),area=THREE.ShapeUtils.area(p.map(v=>new THREE.Vector2(v[0],v[1])));if(Math.abs(area)<8||Math.abs(area)>80000)continue;
 const h=height(t),xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);collisions.push({minX:xs.reduce((a,b)=>Math.min(a,b),Infinity),maxX:xs.reduce((a,b)=>Math.max(a,b),-Infinity),minZ:zs.reduce((a,b)=>Math.min(a,b),Infinity),maxZ:zs.reduce((a,b)=>Math.max(a,b),-Infinity)});
 const k=t.building||"yes",mi=k==="retail"||k==="commercial"?3:k==="industrial"||k==="warehouse"?4:k==="house"||k==="detached"?2:parseFloat(t["building:levels"]||"0")>=5?1:0,arr=groups.get(mi)||[],shape=p.map(v=>new THREE.Vector2(v[0],v[1]));
 for(const tri of THREE.ShapeUtils.triangulateShape(shape,[]))for(const i of tri)arr.push(p[i][0],h,p[i][1]);
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];arr.push(a[0],0,a[1],b[0],0,b[1],b[0],h,b[1],a[0],0,a[1],b[0],h,b[1],a[0],h,a[1]);}
 groups.set(mi,arr);
 const levels=Math.max(1,Math.min(18,Math.round(parseFloat(t["building:levels"]||"")||h/3.05)));
 const floorHeight=h/levels;
 if(t.window!=="no" && !["industrial","warehouse","garages","shed"].includes(k)){
   for(let edge=0;edge<p.length;edge++){
     const a=p[edge],b=p[(edge+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
     const count=Math.max(0,Math.min(18,Math.floor(len/3.8)));
     if(count<1)continue;
     const nx=dz/len,nz=-dx/len;
     for(let j=0;j<count;j++)for(let floor=0;floor<levels;floor++){
       const along=(j+1)/(count+1),x=a[0]+dx*along,z=a[1]+dz*along,y=Math.min(h-.65,floor*floorHeight+floorHeight*.55);
       const angle=Math.atan2(-nx,nz),ww=Math.min(1.05,len/(count+1)*.34),wh=Math.min(1.35,floorHeight*.55);windowMatrices.push({x,y,z,angle,w:ww,hh:wh});frameMatrices.push({x,y,z,angle,w:ww+.16,hh:wh+.16});
     }
   }
 }
 const roofColor=t["roof:colour"]||t["roof:color"];
 const roofMat=roofColor?new THREE.MeshStandardMaterial({color:roofColor,roughness:.92}):roofDefault;
 const roof=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(shape)),roofMat);roof.rotation.x=Math.PI/2;roof.position.y=h;scene.add(roof);

 }
 for(const [i,a] of groups){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,mats[i]));}
 if(windowMatrices.length){
   const obj=new THREE.Object3D(),frameGeo=new THREE.BoxGeometry(1,1,.10),frameInst=new THREE.InstancedMesh(frameGeo,frameMat,frameMatrices.length);
   frameMatrices.forEach((v,i)=>{obj.position.set(v.x+Math.sin(v.angle)*.025,v.y,v.z+Math.cos(v.angle)*.025);obj.rotation.y=v.angle;obj.scale.set(v.w,v.hh,1);obj.updateMatrix();frameInst.setMatrixAt(i,obj.matrix);});
   frameInst.instanceMatrix.needsUpdate=true;scene.add(frameInst);
   const geo=new THREE.BoxGeometry(1,1,.075),inst=new THREE.InstancedMesh(geo,glassMat,windowMatrices.length);
   windowMatrices.forEach((v,i)=>{obj.position.set(v.x+Math.sin(v.angle)*.085,v.y,v.z+Math.cos(v.angle)*.085);obj.rotation.y=v.angle;obj.scale.set(v.w,v.hh,1);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);});
   inst.instanceMatrix.needsUpdate=true;scene.add(inst);
 }
}
function roads(ways,nodes){
 const buckets=new Map(),width=t=>({motorway:13,trunk:12,primary:10,secondary:8,tertiary:6.5,residential:5.5,unclassified:4.5,living_street:4.5,service:3.2,track:2.8,cycleway:2.2,footway:1.7,path:1.5,pedestrian:3,steps:1.4}[t]||2.5);
 for(const w of ways){const t=w.tags?.highway;if(!t)continue;const p=w.nodes.map(id=>nodes.get(id)).filter(Boolean).map(n=>project(n.lat,n.lon));if(p.length<2)continue;const a=buckets.get(t)||[],half=width(t)/2;
 for(let i=0;i<p.length-1;i++){const A=p[i],C=p[i+1],dx=C[0]-A[0],dz=C[1]-A[1],len=Math.hypot(dx,dz);if(len<.5)continue;const nx=-dz/len*half,nz=dx/len*half;a.push([A[0]+nx,.02,A[1]+nz],[C[0]+nx,.02,C[1]+nz],[C[0]-nx,.02,C[1]-nz],[A[0]-nx,.02,A[1]-nz]);}buckets.set(t,a);}
 const colors={motorway:0x353a3d,trunk:0x393e41,primary:0x42484b,secondary:0x484e50,tertiary:0x505658,residential:0x555b5d,unclassified:0x5b6263,living_street:0x626968,service:0x666d6a,track:0x887f6c,footway:0xb9b6a8,path:0xaaa18d,cycleway:0xa6a995,pedestrian:0xc2bda9,steps:0xaaa69a};
 for(const [t,quads] of buckets){const v=[];for(const q of quads)v.push(q[0][0],q[0][1],q[0][2],q[1][0],q[1][1],q[1][2],q[2][0],q[2][1],q[2][2],q[0][0],q[0][1],q[0][2],q[2][0],q[2][1],q[2][2],q[3][0],q[3][1],q[3][2]);const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:colors[t]||0x555b5d,roughness:1,side:THREE.DoubleSide})));}
}
function water(ways,nodes){const mat=new THREE.MeshStandardMaterial({color:0x477f98,roughness:.32,metalness:.05,side:THREE.DoubleSide});for(const w of ways){const t=w.tags||{};if(!(t.natural==="water"||t.water||t.landuse==="reservoir")||w.nodes.length<4||w.nodes[0]!==w.nodes.at(-1))continue;const p=w.nodes.slice(0,-1).map(id=>nodes.get(id)).filter(Boolean).map(n=>project(n.lat,n.lon));if(p.length<3)continue;const mesh=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(p.map(v=>new THREE.Vector2(v[0],v[1])))),mat);mesh.rotation.x=Math.PI/2;mesh.position.y=.08;scene.add(mesh);}}
function markers(elements){const seen=new Set();for(const e of elements){if(e.type!=="node"||!e.tags?.name)continue;const t=e.tags;if(!(t.amenity||t.shop||t.leisure||t.tourism||t.historic))continue;const p=project(e.lat,e.lon),key=t.name+":"+Math.round(p[0]/8)+":"+Math.round(p[1]/8);if(seen.has(key))continue;seen.add(key);const m=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.8,8),new THREE.MeshStandardMaterial({color:0xe8c66a}));m.position.set(p[0],.5,p[1]);scene.add(m);}}
let player;
async function loadCity(){status.textContent="Loading real Maardu map…";const bbox=[B.south,B.west,B.north,B.east].join(","),q=`[out:json][timeout:90];(way["building"](${bbox});way["building:part"](${bbox});way["highway"](${bbox});way["natural"="water"](${bbox});way["water"](${bbox});way["landuse"="reservoir"](${bbox});node["amenity"](${bbox});node["shop"](${bbox});node["leisure"](${bbox});node["tourism"](${bbox}););out body;>;out skel qt;`;
 let data,last;for(const url of ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]){try{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(q)});if(!r.ok)throw Error("Overpass HTTP "+r.status);data=await r.json();break;}catch(e){last=e;}}
 if(!data)throw last||Error("Map data unavailable");const nodes=new Map();for(const e of data.elements)if(e.type==="node")nodes.set(e.id,e);const ways=data.elements.filter(e=>e.type==="way"),bc=ways.filter(w=>w.tags?.building||w.tags?.["building:part"]).length,rc=ways.filter(w=>w.tags?.highway).length;
 roads(ways,nodes);buildings(ways,nodes);water(ways,nodes);markers(data.elements);player=new PlayerController({scene,camera,controls,collisionBoxes:collisions,status});detail.textContent=`Maardu · ${bc} buildings · ${rc} road segments · walking + jump`;status.textContent="City loaded · explore on foot";}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);}addEventListener("resize",resize);
let last=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;player?.update(dt);controls.update();renderer.render(scene,camera);}requestAnimationFrame(animate);
loadCity().catch(e=>{status.textContent="Map data could not be loaded";errorBox.textContent="Не удалось получить геометрию OSM: "+e.message+". Проверь интернет и обнови страницу.";});