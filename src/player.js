import * as THREE from "three";

export class PlayerController {
  constructor({scene,camera,controls,collisionBoxes,status}) {
    Object.assign(this,{scene,camera,controls,collisionBoxes,status});
    this.position=new THREE.Vector3(0,0,0); this.velocityY=0; this.grounded=true;
    this.radius=.48; this.speed=5.2; this.keys=new Set(); this.touch=new Set(); this.jumpQueued=false;
    this.group=new THREE.Group();
    const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.88});
    const jacket=mat(0x315d69), skin=mat(0xd5a783), pants=mat(0x26323b), shoes=mat(0x171b1e);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.31,.52,4,8),jacket); torso.position.y=1.05; this.group.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),skin); head.position.y=1.62; this.group.add(head);
    this.legs=[];
    for(const x of [-.16,.16]){
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.42,3,6),pants);
      leg.position.set(x,.43,0); this.group.add(leg); this.legs.push(leg);
      const shoe=new THREE.Mesh(new THREE.BoxGeometry(.2,.11,.32),shoes);
      shoe.position.set(x,.12,-.055); this.group.add(shoe);
    }
    for(const x of [-.39,.39]){
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.42,3,6),jacket);
      arm.position.set(x,1.08,0); arm.rotation.z=x<0?-.12:.12; this.group.add(arm);
    }
    scene.add(this.group); this.bindInput();
    camera.position.set(0,7,12); controls.target.set(0,1.05,0);
    controls.minDistance=4; controls.maxDistance=22; controls.maxPolarAngle=Math.PI*.48; controls.enablePan=false;
  }
  bindInput(){
    addEventListener("keydown",e=>{
      const k=e.key.toLowerCase();
      if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," "].includes(k)) e.preventDefault();
      this.keys.add(k); if(k===" ") this.jumpQueued=true;
    },{passive:false});
    addEventListener("keyup",e=>this.keys.delete(e.key.toLowerCase()));
    addEventListener("blur",()=>{this.keys.clear();this.touch.clear();});
    document.querySelectorAll("[data-move]").forEach(b=>{
      const dir=b.dataset.move;
      const down=e=>{e.preventDefault();this.touch.add(dir);b.setPointerCapture?.(e.pointerId);};
      const up=e=>{e.preventDefault();this.touch.delete(dir);};
      b.addEventListener("pointerdown",down); b.addEventListener("pointerup",up);
      b.addEventListener("pointercancel",up); b.addEventListener("lostpointercapture",up);
    });
    document.querySelector("#jump")?.addEventListener("pointerdown",e=>{e.preventDefault();this.jumpQueued=true;});
  }
  down(...keys){return keys.some(k=>this.keys.has(k)||this.touch.has(k));}
  blocked(x,z){
    const r=this.radius+.12;
    return this.collisionBoxes.some(b=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ);
  }
  update(dt){
    const f=Number(this.down("forward","w","arrowup"))-Number(this.down("back","s","arrowdown"));
    const s=Number(this.down("right","d","arrowright"))-Number(this.down("left","a","arrowleft"));
    const forward=new THREE.Vector3(); this.camera.getWorldDirection(forward); forward.y=0; forward.normalize();
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize().negate();
    const move=forward.multiplyScalar(f).add(right.multiplyScalar(s)); const moving=move.lengthSq()>.001;
    if(moving) move.normalize();
    const dx=moving?move.x*this.speed*dt:0, dz=moving?move.z*this.speed*dt:0;
    if(!this.blocked(this.position.x+dx,this.position.z)) this.position.x+=dx;
    if(!this.blocked(this.position.x,this.position.z+dz)) this.position.z+=dz;
    if(this.jumpQueued&&this.grounded){this.velocityY=7.6;this.grounded=false;}
    this.jumpQueued=false; this.velocityY-=21*dt; this.position.y+=this.velocityY*dt;
    if(this.position.y<=0){this.position.y=0;this.velocityY=0;this.grounded=true;}
    this.group.position.copy(this.position);
    if(moving){
      this.group.rotation.y=Math.atan2(move.x,move.z)+Math.PI;
      const gait=Math.sin(performance.now()*.012)*.22;
      this.legs[0].rotation.x=gait; this.legs[1].rotation.x=-gait;
    }else{this.legs[0].rotation.x*=.7;this.legs[1].rotation.x*=.7;}
    this.controls.target.set(this.position.x,this.position.y+1.05,this.position.z);
    this.status.textContent=!this.grounded?"Jumping":moving?"Walking · WASD / touch pad":"Explore Maardu · WASD / touch pad";
  }
}