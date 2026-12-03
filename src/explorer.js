import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPAWN, THERMALS } from './atlas.js';

const ORANGE = '#e67336', SUN = '#f19c56', RED = '#af4b2d', CANVAS = '#e7d9ad';
const CREAM = '#f6e8c8', DARK = '#293f43', RUBBER = '#293438', LEATHER = '#84523a';
const COPPER = '#cb8d4c', TEAL = '#6ce3d0';
const sin = Math.sin, cos = Math.cos;

export function createExplorerModel({ghost = false} = {}) {
  const group = new THREE.Group();
  const bone = (parent,x=0,y=0,z=0) => {
    const g = new THREE.Group();
    g.position.set(x,y,z); parent.add(g);
    return g;
  };
  const matte = new THREE.MeshStandardMaterial({
    vertexColors:true, flatShading:true, roughness:.77, metalness:.12,
    transparent:ghost, opacity:ghost ? .38 : 1, depthWrite:!ghost,
  });
  const glass = new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.18, metalness:.32, transparent:ghost,
    opacity:ghost ? .4 : 1, depthWrite:!ghost,
  });
  const buckets = new Map();
  const compose = new THREE.Matrix4(), rotation = new THREE.Quaternion();
  const add = (parent,geo,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,material=matte) => {
    rotation.setFromEuler(new THREE.Euler(rx,ry,rz));
    compose.compose(new THREE.Vector3(x,y,z),rotation,new THREE.Vector3(sx,sy,sz));
    geo.applyMatrix4(compose);
    if (geo.index) { const original=geo; geo=original.toNonIndexed(); original.dispose(); }
    const tint = new THREE.Color(color);
    if (ghost) tint.lerp(new THREE.Color('#81fff2'),.78);
    const values = new Float32Array(geo.attributes.position.count*3);
    for (let i=0;i<values.length;i+=3) { values[i]=tint.r; values[i+1]=tint.g; values[i+2]=tint.b; }
    geo.setAttribute('color',new THREE.BufferAttribute(values,3));
    if (!buckets.has(parent)) buckets.set(parent,new Map());
    const materials=buckets.get(parent);
    if (!materials.has(material)) materials.set(material,[]);
    materials.get(material).push(geo);
  };
  const box = (parent,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat) =>
    add(parent,new THREE.BoxGeometry(1,1,1),c,x,y,z,w,h,d,rx,ry,rz,mat);
  const orb = (parent,c,x,y,z,w,h,d,mat) =>
    add(parent,new THREE.SphereGeometry(1,14,8),c,x,y,z,w,h,d,0,0,0,mat);
  const tube = (parent,c,x,y,z,rt,rb,height,rx=0,ry=0,rz=0) =>
    add(parent,new THREE.CylinderGeometry(rt,rb,height,12),c,x,y,z,1,1,1,rx,ry,rz);

  const body=bone(group), head=bone(body,0,1.52,0), legs=[], arms=[];
  // Boots, articulated knees and the suit's contrasting pressure seals.
  for (const side of [-1,1]) {
    const hip=bone(body,side*.139,.716,0);
    const knee=bone(hip,0,-.31,0);
    orb(hip,RED,0,-.055,0,.135,.113,.132);
    tube(hip,ORANGE,0,-.162,0,.122,.096,.26);
    box(hip,LEATHER,side*.106,-.14,.012,.038,.11,.13);
    orb(knee,DARK,0,0,0,.105,.112,.11);
    box(knee,CANVAS,0,.012,-.074,.156,.099,.075,-.18);
    tube(knee,ORANGE,0,-.136,.004,.098,.085,.193);
    tube(knee,SUN,0,-.202,.004,.097,.093,.052);
    tube(knee,RUBBER,0,-.249,.004,.09,.092,.056);
    orb(knee,LEATHER,0,-.301,-.032,.112,.085,.173);
    box(knee,RUBBER,0,-.355,-.043,.21,.042,.305);
    box(knee,CANVAS,0,-.285,-.157,.159,.041,.077,-.21);
    legs.push({side,hip,knee});
  }
  orb(body,RED,0,.734,0,.247,.145,.17);
  orb(body,ORANGE,0,1.046,-.005,.287,.316,.214);
  tube(body,DARK,0,.838,0,.259,.247,.074);
  box(body,COPPER,0,.838,-.203,.08,.06,.036);
  box(body,LEATHER,-.197,.833,-.102,.099,.1,.106);
  box(body,LEATHER,.197,.833,-.102,.1,.107,.104);
  box(body,CANVAS,0,1.175,-.159,.349,.139,.079,-.13);
  for (const side of [-1,1]) {
    box(body,CANVAS,side*.176,1.044,-.161,.049,.327,.047,-.09,0,side*-.14);
    box(body,COPPER,side*.171,1.125,-.199,.063,.044,.023);
    const shoulder=bone(body,side*.268,1.194,.008);
    const elbow=bone(shoulder,side*.031,-.227,0);
    orb(shoulder,SUN,0,0,0,.125,.13,.13);
    tube(shoulder,ORANGE,side*.018,-.127,0,.094,.083,.187);
    box(shoulder,CREAM,side*.09,-.083,0,.024,.074,.091,0,0,side*-.15);
    box(shoulder,'#478e89',side*.106,-.082,0,.008,.034,.047);
    orb(elbow,DARK,0,0,0,.079,.078,.077);
    tube(elbow,ORANGE,0,-.104,-.012,.079,.066,.149,-.11);
    tube(elbow,CANVAS,0,-.172,-.02,.073,.073,.047);
    orb(elbow,RUBBER,0,-.227,-.031,.074,.085,.085);
    orb(elbow,LEATHER,-side*.051,-.218,-.064,.035,.05,.04);
    arms.push({side,shoulder,elbow});
  }
  box(body,DARK,-.038,1.102,-.216,.129,.094,.036);
  box(body,TEAL,-.050,1.119,-.238,.072,.016,.01);
  box(body,COPPER,-.052,1.088,-.238,.054,.009,.01);
  tube(body,DARK,0,1.303,.004,.178,.201,.088);
  tube(body,COPPER,0,1.322,.004,.187,.183,.025);
  // Ceramic helmet with a smoked-glass face and a stepped rear service hatch.
  orb(head,CREAM,0,.012,.011,.312,.265,.283);
  orb(head,LEATHER,0,-.002,-.081,.285,.19,.222);
  orb(head,'#25474d',0,.005,-.099,.278,.172,.218,glass);
  box(head,'#77b9b4',-.116,.062,-.286,.093,.014,.014,-.16,-.36,-.12,glass);
  box(head,'#9bd7ca',-.052,.070,-.303,.033,.011,.011,-.08,-.16,-.08,glass);
  box(head,'#608887',.125,-.033,-.283,.076,.009,.014,0,.40,.12,glass);
  box(head,COPPER,0,.25,.011,.053,.016,.115);
  box(head,CANVAS,0,.10,.261,.125,.14,.028,-.32);
  box(head,COPPER,0,.079,.278,.075,.026,.018,-.32);
  tube(head,CANVAS,0,-.148,.014,.254,.221,.05);
  for (const side of [-1,1]) {
    tube(head,LEATHER,side*.279,-.011,.021,.084,.084,.043,0,0,Math.PI/2);
    tube(head,CANVAS,side*.304,-.011,.021,.066,.066,.022,0,0,Math.PI/2);
    tube(head,COPPER,side*.32,-.011,.021,.035,.035,.012,0,0,Math.PI/2);
  }
  tube(head,DARK,-.25,.135,.061,.012,.019,.151,0,0,.13);
  orb(head,TEAL,-.263,.209,.061,.016,.022,.015);
  // The rear reads at gameplay distance: twin oxygen cells and a bright pack.
  box(body,LEATHER,0,1.013,.176,.372,.454,.193,-.035);
  box(body,CANVAS,0,1.02,.265,.305,.342,.102);
  box(body,DARK,0,1.025,.323,.19,.132,.023);
  box(body,TEAL,0,1.047,.337,.113,.015,.011);
  box(body,COPPER,0,1.004,.337,.08,.017,.011);
  box(body,SUN,0,.839,.282,.274,.061,.082);
  for (const side of [-1,1]) {
    tube(body,'#609894',side*.195,1.021,.209,.059,.059,.282);
    tube(body,COPPER,side*.195,1.16,.209,.05,.061,.043);
    tube(body,LEATHER,side*.195,.902,.209,.063,.057,.053);
  }
  const scarf=bone(body,.102,1.289,.153);
  box(scarf,'#cc6237',.046,-.017,.08,.109,.047,.209,-.22,-.31,-.2);
  box(scarf,SUN,.099,-.061,.202,.083,.03,.162,.43,-.43,-.19);

  // Flexible delta sails fold into the pack. Each half has its own slatted
  // canopy, leading edge and three radial ribs, all sharing the same hinge.
  const sails=[
    new THREE.MeshStandardMaterial({color:'#49cbbc',emissive:'#0b6259',emissiveIntensity:.32,
      roughness:.4,metalness:.14,transparent:true,opacity:ghost ? .22 : .69,side:THREE.DoubleSide,depthWrite:false}),
    new THREE.MeshStandardMaterial({color:'#b2f4d9',emissive:'#248f82',emissiveIntensity:.34,
      roughness:.38,transparent:true,opacity:ghost ? .25 : .79,side:THREE.DoubleSide,depthWrite:false}),
  ];
  const rigging = new THREE.MeshStandardMaterial({color:'#89e9d2',emissive:'#13685c',
    emissiveIntensity:.55,metalness:.38,roughness:.34,transparent:ghost,opacity:ghost?.4:1});
  const wings=[];
  for (const side of [-1,1]) {
    const wing=bone(body,side*.135,1.095,.279);
    const points = [
      [.0,.03,.0],[.87,.19,-.065],[1.91,.205,.12],[1.42,.045,.53],
      [1.16,-.025,.63],[.96,.02,.51],[.66,-.09,.78],[.27,-.14,.63],
    ].map(([x,y,z])=>new THREE.Vector3(side*x,y,z));
    for (const [material,indices] of [[sails[0],[0,1,5, 1,2,3, 1,3,5, 0,5,6, 0,6,7]],
                                     [sails[1],[3,4,5]]]) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(indices.flatMap(i=>points[i].toArray()),3));
      geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,material); mesh.renderOrder=1; wing.add(mesh);
    }
    const rods=[];
    for (const [from,to,rad] of [[0,1,.028],[1,2,.02],[0,3,.012],[0,5,.014],[0,6,.012],[0,7,.014]]) {
      const a=points[from], b=points[to], diff=b.clone().sub(a);
      const g=new THREE.CylinderGeometry(rad*.65,rad,diff.length(),5);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),diff.normalize()));
      const mid=a.clone().lerp(b,.5); g.translate(mid.x,mid.y,mid.z); rods.push(g);
    }
    wing.add(new THREE.Mesh(mergeGeometries(rods),rigging));
    rods.forEach(g=>g.dispose()); wings.push({side,wing});
  }
  for (const [parent,materials] of buckets) for (const [material,pieces] of materials) {
    const mesh=new THREE.Mesh(mergeGeometries(pieces),material);
    mesh.castShadow=!ghost; mesh.receiveShadow=!ghost; parent.add(mesh);
    pieces.forEach(g=>g.dispose());
  }
  let phase=0,time=0,spread=0,lastArchive=null;
  function animate(dt,{state='idle',speed=0,yaw,archive=false,flying=false}={}) {
    const flight=flying || state==='fly' || state==='flying';
    const inAir=flight || state==='jump' || state==='jumping';
    const running=state==='run' || state==='running';
    const moving=running || state==='walk' || state==='walking';
    const blend=1-Math.exp(-dt*13);
    spread+=((flight?1:0)-spread)*blend;
    time+=dt; phase+=dt*(moving ? Math.min(15,5.5+speed*.94) : 2.3);
    if (Number.isFinite(yaw)) group.rotation.y=-yaw;
    body.position.y=moving ? Math.abs(sin(phase))*(running?.053:.031) : .007*(1+sin(time*2.1));
    body.rotation.x=THREE.MathUtils.lerp(body.rotation.x,flight?-.43:running?-.105:inAir?-.065:0,blend);
    body.rotation.z=moving ? .025*cos(phase) : flight ? .024*sin(time*2.6) : 0;
    head.rotation.x=flight?.34:running?.08:.024*sin(time*1.8);
    head.rotation.y=moving || inAir ? .035*cos(phase) : .13*sin(time*.62);
    scarf.rotation.x=-.14-.21*spread+.12*sin(time*(flight?13:5));
    for (const {side,hip,knee} of legs) {
      const swing=side*sin(phase);
      const front=flight?-.59+side*.10:inAir?side*.32: moving?swing*(running?.84:.52):0;
      const bend=flight?-.32:inAir?-.61:moving?-.12-Math.max(0,-swing)*(running?.90:.53):-.06;
      hip.rotation.x+= (front-hip.rotation.x)*blend;
      knee.rotation.x+= (bend-knee.rotation.x)*blend;
    }
    for (const {side,shoulder,elbow} of arms) {
      const swing=-side*sin(phase);
      const out=flight?.94:inAir?.47:.085;
      shoulder.rotation.z+=(side*out-shoulder.rotation.z)*blend;
      const fore=flight?-.18:inAir?.22:moving?swing*(running?.77:.38):.055*sin(time*1.4);
      shoulder.rotation.x+=(fore-shoulder.rotation.x)*blend;
      elbow.rotation.x+=((running?.99:flight?.22:.33)-elbow.rotation.x)*blend;
    }
    for (const {side,wing} of wings) {
      wing.scale.setScalar(.25+spread*.75);
      wing.rotation.y=-side*1.18*(1-spread);
      wing.rotation.z=side*(-1.15*(1-spread)+spread*.065*sin(time*3.6));
    }
    if (lastArchive !== archive) {
      sails[0].color.set(archive ? '#e7a2d6' : '#49cbbc');
      sails[0].emissive.set(archive ? '#8e4c75' : '#0b6259');
      sails[1].color.set(archive ? '#ffe298' : '#b2f4d9');
      rigging.color.set(archive ? '#ffd378' : '#89e9d2');
      rigging.emissive.set(archive ? '#a05b25' : '#13685c');
      lastArchive=archive;
    }
  }
  animate(0);
  return {group,animate};
}

function angleTowards(angle, target, rate, dt) {
  return angle+Math.atan2(sin(target-angle),cos(target-angle))*(1-Math.exp(-rate*dt));
}

export class Explorer {
  constructor(physics,start=SPAWN) {
    this.physics=physics;
    const avatar=createExplorerModel();
    this.model=avatar.group; this.animate=avatar.animate;
    this.position=new THREE.Vector3(); this.velocity=new THREE.Vector3();
    this.yaw=0; this.maxEnergy=100; this.energy=100; this.state='idle';
    this.safe=[...SPAWN]; this.speed=0; this.inThermal=false;
    this.respawned=false;
    this.setPosition(start);
  }

  setPosition([x,y,z]) {
    this.position.set(x,y,z);
    this.velocity.set(0,0,0); this.flying=false; this.launchTime=0;
    this.grounded=Math.abs(y-this.physics.support(x,y,z)) < .0001;
    this.jumps=this.grounded?0:1;
    if (this.grounded) this.safe=[x,y,z];
    this.model.position.copy(this.position);
  }

  update(dt,input={},progress={}) {
    if (!Number.isFinite(dt) || dt<=0) return;
    const duration=Math.min(dt,.2), count=Math.ceil(duration/(1/40)), h=duration/count;
    const max=progress.mirrorSolved?140:100;
    this.energy=Math.min(max,this.energy+Math.max(0,max-this.maxEnergy));
    this.maxEnergy=max; this.respawned=false;
    const doubleJump=(progress.grains?.length||0)>=3;
    for (let i=0;i<count;i++) this.step(h,input,doubleJump,i===0);
    const p=this.position;
    this.speed=Math.hypot(this.velocity.x,this.velocity.z);
    this.state=this.flying?'fly':!this.grounded?'jump':this.speed>6.2?'run':this.speed>.23?'walk':'idle';
    this.model.position.copy(p);
    this.animate(duration,{state:this.state,speed:this.speed,yaw:this.yaw,archive:!!progress.archive});
  }

  step(dt,input,doubleJump,actions) {
    const p=this.position, v=this.velocity;
    const yaw=input.cameraYaw || 0, forward=input.forward || 0, right=input.right || 0;
    const mag=Math.hypot(forward,right), strength=Math.min(1,mag);
    const heading=yaw+Math.atan2(right,forward);
    this.inThermal=THERMALS.some(([x,y,z])=> p.y>y-1.6 && p.y<y+26 && (p.x-x)**2+(p.z-z)**2<4.4**2);
    if (actions && input.wing) {
      if (this.flying) { this.flying=false; this.launchTime=0; }
      else if (this.energy>=8) {
        this.flying=true;
        this.launchTime=this.grounded?.53:0;
        if (this.grounded) v.y=8.2;
        this.grounded=false; this.jumps=Math.max(1,this.jumps);
        this.energy-=3;
      }
    }
    if (!this.flying && actions && input.jump &&
        (this.grounded || (doubleJump && this.jumps<2))) {
      v.y=this.grounded?8.9:8.5;
      this.jumps=this.grounded?1:2; this.grounded=false;
    }
    if (this.flying) {
      if (strength>.06) this.yaw=angleTowards(this.yaw,heading,5.3,dt);
      const dive=!!input.dive, lift=!!input.lift;
      const speed=dive?16.2:lift?9:11.7;
      const accel=1-Math.exp(-dt*6);
      v.x+=(sin(this.yaw)*speed-v.x)*accel;
      v.z+=(-cos(this.yaw)*speed-v.z)*accel;
      this.launchTime=Math.max(0,this.launchTime-dt);
      const climb=this.launchTime>0?7.4:dive?-7.7:lift?6.5:-.8;
      const vertical=this.inThermal&&!dive?Math.max(6.2,climb):climb;
      v.y+=(vertical-v.y)*(1-Math.exp(-dt*4.5));
      this.energy=THREE.MathUtils.clamp(this.energy+dt*(this.inThermal?18:lift?-6:dive?-2:-3),0,this.maxEnergy);
      if (!this.energy) { this.flying=false; this.launchTime=0; }
    } else {
      const speed=(input.sprint?9.2:5.2)*strength;
      if (strength>.04) this.yaw=angleTowards(this.yaw,heading,13,dt);
      const accel=1-Math.exp(-dt*(this.grounded?20:6.5));
      v.x+=(sin(heading)*speed-v.x)*accel;
      v.z+=(-cos(heading)*speed-v.z)*accel;
      if (this.inThermal && !this.grounded) v.y+=(4.7-v.y)*(1-Math.exp(-dt*2.5));
      else v.y=Math.max(-32,v.y-20*dt);
      if (this.grounded || this.inThermal) this.energy=Math.min(this.maxEnergy,this.energy+dt*(this.inThermal?20:10));
    }
    const hit=this.physics.move(p,v.x*dt,v.y*dt,v.z*dt);
    if (hit.ceiling) { v.y=Math.min(0,v.y); this.launchTime=0; }
    if (hit.grounded && v.y<=0) {
      v.y=0; this.flying=false; this.jumps=0; this.grounded=true;
      this.safe=[p.x,p.y,p.z];
    } else {
      this.grounded=false; this.jumps=Math.max(this.jumps,1);
    }
    if (p.y < -22 || Math.abs(p.x)>105 || p.z < -108 || p.z>95) {
      const [x,y,z]=this.safe;
      const valid=Math.abs(x)<104.7 && z>-107.7 && z<94.7 && y>=-21;
      this.setPosition(valid?this.safe:SPAWN);
      this.energy=this.maxEnergy; this.respawned=true;
    }
  }
}
