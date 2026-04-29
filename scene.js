// ═══ CORE SETUP ═══
const isMob='ontouchstart'in window||navigator.maxTouchPoints>0;
const W=()=>innerWidth,H=()=>innerHeight;
const lo=isMob;

const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:!lo});
renderer.setSize(W(),H());renderer.setPixelRatio(Math.min(devicePixelRatio,lo?1.5:2));
renderer.setClearColor(0x030008);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;

const scene=new THREE.Scene();
// NO fog - let everything be visible
const camera=new THREE.PerspectiveCamera(72,W()/H(),.1,2000);camera.position.set(0,3,40);

// ── POST-PROCESSING ──
let useComposer=true,composer,bloom;
try{
  composer=new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene,camera));
  bloom=new THREE.UnrealBloomPass(new THREE.Vector2(W(),H()),lo?.6:.8,.4,.6);
  composer.addPass(bloom);
}catch(e){useComposer=false;console.warn('Bloom unavailable, using direct render')}

// ── LIGHTS ──
scene.add(new THREE.AmbientLight(0x180830,.8));
const cL1=new THREE.PointLight(0xff3399,3,100);scene.add(cL1);
const cL2=new THREE.PointLight(0x9933ff,2,80);scene.add(cL2);
const rimL=new THREE.PointLight(0xff66bb,1.5,100);rimL.position.set(-25,12,-25);scene.add(rimL);

// ── TEXTURES ──
function radT(s,r,g,b){const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');const gr=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,`rgba(${r},${g},${b},1)`);gr.addColorStop(.3,`rgba(${r},${g},${b},.6)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=gr;x.fillRect(0,0,s,s);return new THREE.CanvasTexture(c)}
const starTex=radT(32,255,255,255),pinkTex=radT(64,255,140,215),warmTex=radT(64,255,200,240),goldTex=radT(32,255,215,0);

// ── STARFIELD (3 layers) ──
function mkStars(n,rMin,rMax,sz){
  const p=new Float32Array(n*3),c=new Float32Array(n*3);
  for(let i=0;i<n;i++){const th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1),r=rMin+Math.random()*(rMax-rMin);p[i*3]=r*Math.sin(ph)*Math.cos(th);p[i*3+1]=r*Math.sin(ph)*Math.sin(th);p[i*3+2]=r*Math.cos(ph);const t=Math.random();c[i*3]=t<.35?.95:t<.65?1:.8;c[i*3+1]=t<.35?.5:t<.65?.7:.3;c[i*3+2]=t<.35?.95:t<.65?.9:1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
  return new THREE.Points(g,new THREE.PointsMaterial({size:sz,map:starTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}))
}
const stFar=mkStars(lo?600:1200,80,250,.25);scene.add(stFar);
const stMid=mkStars(lo?400:800,30,80,.35);scene.add(stMid);
const stNear=mkStars(lo?150:300,10,30,.5);scene.add(stNear);

// ── NEBULAE ──
function mkNeb(x,y,z,s,clr,op){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');const gr=ctx.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,clr);gr.addColorStop(.35,clr.replace(/[\d.]+\)$/,'.3)'));gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);const m=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,opacity:op,depthWrite:false});const sp=new THREE.Sprite(m);sp.position.set(x,y,z);sp.scale.setScalar(s);return sp}
const nebs=[];
[[-25,8,-30,50,'rgba(140,30,220,1)',.12],[20,-12,-40,55,'rgba(220,40,140,1)',.1],[0,15,-50,65,'rgba(100,15,200,1)',.09],[-20,-20,25,45,'rgba(200,50,180,1)',.1],[35,5,15,50,'rgba(120,20,220,1)',.08],[0,0,-8,35,'rgba(255,70,170,1)',.09],[-12,25,-20,40,'rgba(160,30,240,1)',.08],[30,-15,-30,50,'rgba(220,70,200,1)',.07],[0,0,30,40,'rgba(190,35,210,1)',.09],[-30,-8,40,45,'rgba(230,55,170,1)',.07]].forEach(n=>{const s=mkNeb(...n);scene.add(s);nebs.push(s)});

// Big background glow visible from everywhere
const bgGlow=mkNeb(0,0,0,60,'rgba(80,15,120,1)',.06);scene.add(bgGlow);

// ── AMBIENT PARTICLES ──
const AN=lo?40:80,aP=new Float32Array(AN*3),aV=[];
for(let i=0;i<AN;i++){aP[i*3]=(Math.random()-.5)*20;aP[i*3+1]=(Math.random()-.5)*20;aP[i*3+2]=(Math.random()-.5)*20;aV.push({vx:(Math.random()-.5)*.01,vy:(Math.random()-.5)*.01,vz:(Math.random()-.5)*.01})}
const aGeo=new THREE.BufferGeometry();aGeo.setAttribute('position',new THREE.BufferAttribute(aP,3));
const ambPts=new THREE.Points(aGeo,new THREE.PointsMaterial({size:.1,map:warmTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5}));scene.add(ambPts);

// ── TEXT TEXTURES (BIG) ──
const MSGS=['Te amo','Te amo infinitamente','Eres mi universo','Mi vida eres tú','Siempre tú','Contigo todo','Mi lugar eres tú'];
function mkTT(txt){const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.clearRect(0,0,1024,128);x.font='italic 64px "Palatino Linotype","Book Antiqua",serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(255,100,240,.95)';x.shadowBlur=30;x.fillStyle='rgba(255,225,248,.95)';x.fillText(txt,512,64);x.shadowBlur=15;x.fillText(txt,512,64);return new THREE.CanvasTexture(c)}
const tTexs=MSGS.map(mkTT);

// ── SHOOTING STARS ──
const SN=lo?50:80;
class SStar{
  constructor(close){
    this.close=close;this.pos=new THREE.Vector3();this.vel=new THREE.Vector3();this.life=0;this.maxLife=0;
    const N=lo?12:20;this.tN=N;this.tA=new Float32Array(N*3);
    const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(this.tA,3));this.tG=tg;
    this.tM=new THREE.PointsMaterial({size:.35,map:pinkTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6});
    this.trail=new THREE.Points(tg,this.tM);scene.add(this.trail);
    const hm=new THREE.SpriteMaterial({map:warmTex,transparent:true,blending:THREE.AdditiveBlending,opacity:0});
    this.head=new THREE.Sprite(hm);this.head.scale.setScalar(close?2.5:1.5);scene.add(this.head);
    const tm=new THREE.SpriteMaterial({map:tTexs[Math.floor(Math.random()*tTexs.length)],transparent:true,blending:THREE.AdditiveBlending,opacity:0});
    this.txt=new THREE.Sprite(tm);scene.add(this.txt);
    this.reset()
  }
  reset(){
    if(this.close){
      const side=new THREE.Vector3((Math.random()-.5)*25,(Math.random()-.5)*15,camera.position.z-(15+Math.random()*30));
      this.pos.copy(side);this.vel.set((Math.random()-.5)*.25,(Math.random()-.5)*.12,.15+Math.random()*.25);
    }else{
      const a1=Math.random()*Math.PI*2,a2=Math.acos(2*Math.random()-1),R=30+Math.random()*60;
      this.pos.set(R*Math.sin(a2)*Math.cos(a1),R*Math.sin(a2)*Math.sin(a1),R*Math.cos(a2));
      const spd=.1+Math.random()*.4;const toC=this.pos.clone().negate().normalize();
      const rnd=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
      this.vel.copy(rnd).lerp(toC,Math.random()*.5).normalize().multiplyScalar(spd);
    }
    this.life=0;this.maxLife=60+Math.random()*(this.close?100:200);
    for(let i=0;i<this.tN*3;i++)this.tA[i]=this.pos.getComponent(i%3);
    this.head.material.opacity=0;this.txt.material.opacity=0;
    this.txt.material.map=tTexs[Math.floor(Math.random()*tTexs.length)];this.txt.material.needsUpdate=true;
  }
  update(slow,camPos){
    const s=slow?.1:1;this.life+=s;
    if(this.life>=this.maxLife){this.reset();return}
    const fade=this.life<10?this.life/10:this.life>this.maxLife-15?Math.max(0,(this.maxLife-this.life)/15):1;
    this.pos.addScaledVector(this.vel,s);
    for(let i=this.tN-1;i>0;i--){this.tA[i*3]=this.tA[(i-1)*3];this.tA[i*3+1]=this.tA[(i-1)*3+1];this.tA[i*3+2]=this.tA[(i-1)*3+2]}
    this.tA[0]=this.pos.x;this.tA[1]=this.pos.y;this.tA[2]=this.pos.z;
    this.tG.attributes.position.needsUpdate=true;
    this.head.position.copy(this.pos);this.head.material.opacity=fade*.9;
    this.head.scale.setScalar(this.close?2+fade:1+fade*.8);
    const d=this.pos.distanceTo(camPos);
    const tScale=Math.max(4,Math.min(this.close?20:16,90/Math.max(d,1)));
    this.txt.scale.set(tScale,tScale*.125,1);
    this.txt.position.copy(this.pos).addScaledVector(this.vel,-5);
    this.txt.material.opacity=fade*(d<8?.85:d<20?.65:.45);
    this.tM.opacity=fade*.5;
  }
}
const sStars=[];for(let i=0;i<SN;i++)sStars.push(new SStar(i<(lo?6:12)));

// ── HEART GALAXY CORE (detailed) ──
function hPt(t,sc){return{x:16*Math.pow(Math.sin(t),3)*sc,y:(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*sc}}
const CN=lo?2500:5000,cPos=new Float32Array(CN*3),cCol=new Float32Array(CN*3),cBase=[];
for(let i=0;i<CN;i++){
  const t=Math.random()*Math.PI*2,h=hPt(t,.14);
  // 70% on the heart outline (tight), 30% fill inside
  const onEdge=Math.random()<.7;
  const sp=onEdge?(.85+Math.random()*.15):(.1+Math.random()*.75);
  const jitter=onEdge?.2:.6;
  const px=h.x*sp+(Math.random()-.5)*jitter;
  const py=h.y*sp+(Math.random()-.5)*jitter;
  const pz=(Math.random()-.5)*(onEdge?.4:1.2);
  cPos[i*3]=px;cPos[i*3+1]=py;cPos[i*3+2]=pz;
  cBase.push({x:px,y:py,z:pz,t,edge:onEdge});
  // Edge particles brighter pink, fill particles deeper purple
  if(onEdge){cCol[i*3]=1;cCol[i*3+1]=.25;cCol[i*3+2]=.55}
  else{const r=Math.random();cCol[i*3]=r<.5?.7:.5;cCol[i*3+1]=r<.5?.1:.05;cCol[i*3+2]=r<.5?.9:.7}
}
const cGeo=new THREE.BufferGeometry();cGeo.setAttribute('position',new THREE.BufferAttribute(cPos,3));cGeo.setAttribute('color',new THREE.BufferAttribute(cCol,3));
const corePts=new THREE.Points(cGeo,new THREE.PointsMaterial({size:.1,vertexColors:true,map:pinkTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.75}));scene.add(corePts);

// Subtle glow - NOT a flashbang
const cg1=mkNeb(0,0,0,10,'rgba(255,60,150,1)',.1);scene.add(cg1);
const cg2=mkNeb(0,0,0,20,'rgba(150,30,200,1)',.06);scene.add(cg2);
const cg3=mkNeb(0,0,0,6,'rgba(255,180,220,1)',.08);scene.add(cg3);

const rings=[];
for(let i=0;i<5;i++){const rg=new THREE.TorusGeometry(3+i*1.5,.05,8,64);const rm=new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(.85-.02*i,.8,.65),transparent:true,opacity:.08,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false});const ring=new THREE.Mesh(rg,rm);ring.userData={base:3+i*1.5,sp:.005+i*.002,ph:i*1.2};scene.add(ring);rings.push(ring)}

// Engagement ring + diamond
const erMat=new THREE.MeshPhongMaterial({color:0xffd700,emissive:0xbb8800,emissiveIntensity:.5,shininess:200,specular:0xffffff,transparent:true,opacity:0});
const engRing=new THREE.Mesh(new THREE.TorusGeometry(1.6,.12,20,80),erMat);engRing.rotation.x=Math.PI/2.2;scene.add(engRing);
const dMat=new THREE.MeshPhongMaterial({color:0xffffff,emissive:0xffaadd,emissiveIntensity:.5,shininess:300,specular:0xffffff,transparent:true,opacity:0});
const diamond=new THREE.Mesh(new THREE.OctahedronGeometry(.3,2),dMat);diamond.position.set(0,1.7,0);scene.add(diamond);

// Final ring particles
const FN=500,fP=new Float32Array(FN*3),fT=new Float32Array(FN*3);
for(let i=0;i<FN;i++){const a=i/FN*Math.PI*2;fP[i*3]=(Math.random()-.5)*40;fP[i*3+1]=(Math.random()-.5)*40;fP[i*3+2]=(Math.random()-.5)*40;fT[i*3]=Math.cos(a)*1.6;fT[i*3+1]=Math.sin(a)*1.6;fT[i*3+2]=0}
const fGeo=new THREE.BufferGeometry();fGeo.setAttribute('position',new THREE.BufferAttribute(fP,3));
const finalPts=new THREE.Points(fGeo,new THREE.PointsMaterial({size:.1,map:goldTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));scene.add(finalPts);

// ═══ RENDER FUNCTION ═══
function doRender(){if(useComposer)composer.render();else renderer.render(scene,camera)}
