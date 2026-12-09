/* 3D 사원증 (예전 웹 포폴에서 가져와 v3 색에 맞춤)
   화면 위에서 끈으로 매달린 카드. 끌어서 던지면 흔들리고, 세게 흔들면 뒤집혀 뒷면이 보인다. 짧게 누르면 이력서가 열린다.
   끈은 작은 점들을 막대로 이은 줄(Verlet 방식)로 계산하고, 카드는 끈 끝 점(A)과 카드 아래 점(B) 두 점으로 계산한다.
   WebGL이 안 되면 평면 사진 카드(.badge-flat)가 그대로 보인다 */
(async function(){
  const stage=document.getElementById('badge'),cv=document.getElementById('badgeGl');
  if(!stage||!cv)return;
  const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  const D=window.PORTFOLIO;
  const ACC='#7B4DFF';
  let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){return}
  try{
  R.toneMapping=THREE.NoToneMapping;R.setClearColor(0,0);
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const VIEW=4.7,FOV=30;                        /* 화면 높이에 길이 4.7이 보이게 고정 */
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(FOV,1,.1,60);
  cam.position.set(0,0,VIEW/2/Math.tan(FOV*Math.PI/360));

  /* 비치는 조명: 밝은 무채색 돔 + 조명판 3개 */
  S.environment=(function(){const es=new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(30,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,
      vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 p;void main(){float h=normalize(p).y*.5+.5;gl_FragColor=vec4(mix(vec3(.46,.45,.54),vec3(.97,.97,.98),smoothstep(.2,.9,h)),1.);}'})));
    const panel=(w,h,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c,c,c*1.03),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
    panel(16,7,-9,11,13,1.9);panel(8,14,15,2,5,1.3);panel(22,4,0,-13,8,.55);
    const pm=new THREE.PMREMGenerator(R),t=pm.fromScene(es,.03).texture;pm.dispose();return t})();

  /* 카드 크기 (가로 : 세로 = 0.64, 실제 사원증 비율) */
  const CW=1.6,CH=2.5,CD=.035,BEV=.012,TOP=CH/2+.2,BOT=-CH/2;   /* TOP: 카드 중심에서 끈이 걸리는 고리 끝까지 */
  const AB=TOP-BOT,CEN=TOP/AB;                                    /* A~B 거리, A에서 카드 중심까지의 비율 */

  /* 카드 앞뒷면 그림 */
  const tw=1024,th=1600;
  const mk=()=>{const c=document.createElement('canvas');c.width=tw;c.height=th;return c};
  const cF=mk(),cB=mk();
  const tex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();return t};
  const tF=tex(cF),tB=tex(cB);
  const photo=new Image(),src=D.profile.photo;
  function rr(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
  function slot(x,dark){rr(x,tw/2-96,52,192,30,15);x.fillStyle=dark?'rgba(0,0,0,.6)':'#C9C8D1';x.fill()}
  function sp(x,v){if('letterSpacing' in x)x.letterSpacing=v}
  const DF='"Wanted Sans Variable", Pretendard, sans-serif',KF=DF;
  const gh=D.contact.github.replace('https://','');
  function drawFront(){const x=cF.getContext('2d');
    x.fillStyle='#FFFFFF';x.fillRect(0,0,tw,th);
    slot(x);
    x.textBaseline='middle';x.textAlign='left';x.fillStyle='#0F0F0F';x.font='600 44px '+DF;x.fillText('Portfolio',64,156);
    x.textAlign='right';x.fillStyle='#6A6A72';x.font='500 40px '+DF;x.fillText('2026',960,156);
    /* 사진: 얼굴과 어깨가 들어오게 위쪽을 잘라 씀. 흰 배경은 곱하기로 카드의 옅은 보라 바탕에 녹인다 */
    const PX=64,PY=232,PW=896,PH=860;
    x.save();rr(x,PX,PY,PW,PH,44);x.clip();x.fillStyle='#E9E4FB';x.fillRect(PX,PY,PW,PH);
    if(photo.complete&&photo.naturalWidth){const iw=photo.naturalWidth,sh=iw*PH/PW;x.globalCompositeOperation='multiply';x.drawImage(photo,0,iw*.06,iw,sh,PX,PY,PW,PH)}
    x.restore();
    x.textAlign='left';x.textBaseline='alphabetic';
    x.fillStyle='#0F0F0F';x.font='600 108px '+DF;sp(x,'-4px');x.fillText(D.name,60,1222);sp(x,'0px');
    x.fillStyle='#4C4C54';x.font='500 46px '+KF;x.fillText(D.nameKo,64,1294);
    x.textAlign='right';x.fillStyle=ACC;x.font='600 46px '+DF;x.fillText('Product Engineer',960,1294);
    x.fillStyle='#E4E3E9';x.fillRect(64,1340,896,2);
    x.textAlign='left';x.fillStyle='#3A3A42';x.font='500 42px '+DF;x.fillText(D.contact.email,64,1406);x.fillText(gh,64,1466);
    x.fillStyle=ACC;x.fillRect(0,1516,tw,84);
    tF.needsUpdate=true}
  function drawBack(){const x=cB.getContext('2d');
    x.fillStyle='#17161C';x.fillRect(0,0,tw,th);
    slot(x,true);
    x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle='#FFFFFF';x.font='600 92px '+DF;sp(x,'-2px');x.fillText(D.name,tw/2,780);sp(x,'0px');
    x.fillStyle='#B9A6FF';x.font='500 40px '+DF;x.fillText(D.role,tw/2,860);
    x.fillStyle='rgba(255,255,255,.72)';x.font='500 34px '+DF;x.fillText(D.contact.email,tw/2,1300);x.fillText(gh,tw/2,1356);
    x.fillStyle=ACC;x.fillRect(0,1516,tw,84);
    tB.needsUpdate=true}
  const redraw=()=>{drawFront();drawBack()};redraw();
  photo.onload=()=>{drawFront();if(!raf)draw()};
  photo.src=(window.LOCAL_IMG||{})[src]||src;
  if(document.fonts){Promise.all(['600 100px "Wanted Sans Variable"','500 40px "Wanted Sans Variable"'].map(f=>document.fonts.load(f,'Kyungmin 전경민 0123'))).then(redraw,redraw)}

  /* 카드 모양: 모서리가 둥근 얇은 판 + 앞뒤 그림판 + 금속 클립 */
  function shape(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
  const shp=shape(CW,CH,.13);
  const bodyG=new THREE.ExtrudeGeometry(shp,{depth:CD,bevelEnabled:true,bevelThickness:BEV,bevelSize:BEV,bevelSegments:3,curveSegments:12});bodyG.translate(0,0,-CD/2);
  const faceG=new THREE.ShapeGeometry(shp,12);{const uv=faceG.attributes.uv,p=faceG.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/CW+.5,p.getY(i)/CH+.5)}
  const card=new THREE.Group();S.add(card);
  const edgeM=new THREE.MeshPhysicalMaterial({color:0xE9E9EB,roughness:.28,clearcoat:1,clearcoatRoughness:.15,envMapIntensity:1});
  const body=new THREE.Mesh(bodyG,edgeM);card.add(body);
  const fM=new THREE.MeshPhysicalMaterial({map:tF,emissive:0xFFFFFF,emissiveMap:tF,emissiveIntensity:.62,roughness:.5,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:.45});
  const bM=new THREE.MeshPhysicalMaterial({map:tB,emissive:0xFFFFFF,emissiveMap:tB,emissiveIntensity:.5,roughness:.45,clearcoat:.7,clearcoatRoughness:.2,envMapIntensity:.5});
  const front=new THREE.Mesh(faceG,fM);front.position.z=CD/2+BEV+.002;card.add(front);
  const back=new THREE.Mesh(faceG,bM);back.rotation.y=Math.PI;back.position.z=-(CD/2+BEV+.002);card.add(back);
  const metal=new THREE.MeshStandardMaterial({color:0xD8D8DE,metalness:1,roughness:.26,envMapIntensity:1.15});
  const clampM=new THREE.Mesh(new THREE.BoxGeometry(.34,.17,.075),metal);clampM.position.y=CH/2-.035;card.add(clampM);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.075,.017,10,28),metal);ring.position.y=CH/2+.115;card.add(ring);
  const hit=[body,front,back,clampM];

  /* 카드 그림자: 뒤쪽 벽에 비치는 흐린 보랏빛 */
  const shadow=(function(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(123,77,255,.30)');g.addColorStop(.55,'rgba(123,77,255,.10)');g.addColorStop(1,'rgba(123,77,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(CW*1.9,CH*1.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.position.z=-1.6;S.add(m);return m})();

  /* 끈: 보라 줄에 이름이 반복해서 찍힌 얇은 띠 */
  const BW=.17,N=14,L=.165;
  const bandT=(function(){const c=document.createElement('canvas');c.width=1024;c.height=64;const t=new THREE.CanvasTexture(c);
    const draw=()=>{const x=c.getContext('2d');x.fillStyle=ACC;x.fillRect(0,0,1024,64);
      x.fillStyle='rgba(255,255,255,.18)';x.fillRect(0,4,1024,2);x.fillRect(0,58,1024,2);
      x.fillStyle='#FFFFFF';x.font='600 28px '+DF;x.textBaseline='middle';sp(x,'3px');x.fillText('KYUNGMIN JEON  ·  AI-NATIVE PRODUCT ENGINEER  ·',24,33);t.needsUpdate=true};
    draw();if(document.fonts)document.fonts.ready.then(draw);
    t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=R.capabilities.getMaxAnisotropy();return t})();
  const TILE=BW*16,SEG=72;
  const bandG=new THREE.BufferGeometry(),bp=new Float32Array((SEG+1)*2*3),buv=new Float32Array((SEG+1)*2*2),bi=[];
  for(let i=0;i<SEG;i++){const a=i*2;bi.push(a,a+1,a+2,a+1,a+3,a+2)}
  bandG.setIndex(bi);bandG.setAttribute('position',new THREE.BufferAttribute(bp,3));bandG.setAttribute('uv',new THREE.BufferAttribute(buv,2));
  const band=new THREE.Mesh(bandG,new THREE.MeshStandardMaterial({map:bandT,emissive:0xFFFFFF,emissiveMap:bandT,emissiveIntensity:.35,roughness:.55,side:THREE.DoubleSide,envMapIntensity:1.05}));band.frustumCulled=false;S.add(band);

  /* 물리 상태: rope[0]은 고정점, rope[N-1]이 카드 고리(A), B는 카드 아래 */
  const V=THREE.Vector3,anchor=new V(0,VIEW/2+.45,0);
  const rope=[anchor],prev=[anchor.clone()];for(let i=1;i<N;i++){rope.push(new V(0,anchor.y-i*L,0));prev.push(rope[i].clone())}
  const B=new V(0,rope[N-1].y-AB,0),Bp=B.clone();
  let spin=0,spinV=0,drag=null,time=0;
  const G=-38,DT=1/120;
  function rest(){for(let i=1;i<N;i++){rope[i].set(0,anchor.y-i*L,0);prev[i].copy(rope[i])}B.set(0,rope[N-1].y-AB,0);Bp.copy(B);spin=spinV=0}
  /* 처음 보일 때: 끈이 접힌 채 위쪽에 있던 카드가 아래로 떨어져, 끈이 팽팽해지는 순간 튕기며 살짝 흔들림 */
  function drop(){for(let i=1;i<N;i++){rope[i].set(anchor.x+Math.sin(i*1.7)*L*.35,anchor.y-i*L*.12,0);prev[i].copy(rope[i])}
    const A=rope[N-1];B.set(A.x+.05,A.y-AB,0);Bp.set(B.x-.012,B.y,0);spinV=2.4}

  const tmp=new V(),up=new V(0,1,0);
  function solve(a,b,len,wa,wb){tmp.subVectors(b,a);const d=tmp.length()||1e-6,k=(d-len)/d/(wa+wb);if(wa)a.addScaledVector(tmp,k*wa);if(wb)b.addScaledVector(tmp,-k*wb)}
  function step(){time+=DT;
    const A=rope[N-1];
    /* 움직이기: 이전 위치와의 차이를 속도로 씀 (공기 저항으로 조금씩 줄어듦) */
    for(let i=1;i<N;i++){if(drag&&i===N-1)continue;const p=rope[i],q=prev[i],vx=(p.x-q.x)*.992,vy=(p.y-q.y)*.992;q.copy(p);p.x+=vx;p.y+=vy+G*DT*DT;p.z=0}
    if(!drag){const vx=(B.x-Bp.x)*.992,vy=(B.y-Bp.y)*.992;Bp.copy(B);
      const wind=still?0:(Math.sin(time*.7)*.9+Math.sin(time*1.9+1)*.35);B.x+=vx+wind*DT*DT;B.y+=vy+G*DT*DT}
    else{/* 잡고 있을 때: 카드 중심을 마우스 위치로, 카드는 끈 쪽을 향해 서서히 기울어짐 */
      tmp.subVectors(rope[N-3],drag.t).normalize();up.lerp(tmp,.08).normalize();
      const nA=drag.t.clone().addScaledVector(up,AB*CEN),nB=drag.t.clone().addScaledVector(up,-AB*(1-CEN));
      prev[N-1].copy(A);A.copy(nA);Bp.copy(B);B.copy(nB)}
    for(let it=0;it<12;it++){
      for(let i=0;i<N-1;i++)solve(rope[i],rope[i+1],L,i===0?0:1,(drag&&i+1===N-1)?0:1);
      if(!drag)solve(rope[N-1],B,AB,1,.6)}
    /* 카드 뒤집힘: 옆으로 빠르게 움직이면 돌고, 스프링이 앞면으로 되돌림 */
    const vx=(B.x-Bp.x)/DT,target=Math.round(spin/(2*Math.PI))*2*Math.PI;
    spinV+=(-(spin-target)*9-spinV*1.6+vx*.55)*DT;spin+=spinV*DT}

  const ax=new V(),side=new V(),nrm=new V(),cur=new THREE.CatmullRomCurve3(rope,false,'centripetal');
  function draw(){const A=rope[N-1];
    up.subVectors(A,B).normalize();
    const c=new V().copy(A).addScaledVector(up,-AB*CEN);
    card.position.copy(c);card.rotation.set(0,spin,Math.atan2(-up.x,up.y),'ZYX');
    shadow.position.set(c.x+.28,c.y-.34,-1.6);shadow.rotation.z=card.rotation.z;shadow.scale.x=.55+.45*Math.abs(Math.cos(spin));
    /* 끈 띠: 곡선을 따라 폭 BW의 띠를 만들고, 카드에 가까울수록 카드 회전만큼 꼬임 */
    cur.needsUpdate=true;const pp=cur.getSpacedPoints(SEG);let dist=0;
    for(let i=0;i<=SEG;i++){const p=pp[i],t=i/SEG;
      if(i<SEG)ax.subVectors(pp[i+1],p);else ax.subVectors(p,pp[i-1]);ax.normalize();
      side.crossVectors(ax,new V(0,0,1)).normalize();nrm.crossVectors(side,ax);
      const twist=spin*t*t*t,cs=Math.cos(twist),sn=Math.sin(twist);
      const sx=side.x*cs+nrm.x*sn,sy=side.y*cs+nrm.y*sn,sz=side.z*cs+nrm.z*sn;
      if(i)dist+=p.distanceTo(pp[i-1]);
      const o=i*6;bp[o]=p.x+sx*BW/2;bp[o+1]=p.y+sy*BW/2;bp[o+2]=p.z+sz*BW/2;bp[o+3]=p.x-sx*BW/2;bp[o+4]=p.y-sy*BW/2;bp[o+5]=p.z-sz*BW/2;
      const u=i*4;buv[u]=buv[u+2]=dist/TILE;buv[u+1]=0;buv[u+3]=1}
    bandG.attributes.position.needsUpdate=true;bandG.attributes.uv.needsUpdate=true;bandG.computeVertexNormals();
    R.render(S,cam)}

  /* 잡기: 카드를 누르면 끌 수 있고, 놓으면 그때 속도로 날아감 */
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new V(0,0,1),0);
  function cast(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam)}
  function toWorld(e,out){cast(e);return ray.ray.intersectPlane(plane,out)}
  const reach=(N-1)*L+AB*CEN;
  function aim(e){const p=toWorld(e,new V());if(!p)return;p.add(drag.off);tmp.subVectors(p,anchor);if(tmp.length()>reach*1.02)p.copy(anchor).addScaledVector(tmp.normalize(),reach*1.02);drag.t.copy(p)}
  cv.addEventListener('pointerdown',e=>{cast(e);
    if(!ray.intersectObjects(hit,false)[0])return;const p=toWorld(e,new V());if(!p)return;
    e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}drag={t:card.position.clone(),off:card.position.clone().sub(p),x:e.clientX,y:e.clientY,at:performance.now(),moved:false};up.subVectors(rope[N-1],B).normalize();cv.style.cursor='grabbing';wake()});
  cv.addEventListener('pointermove',e=>{if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;aim(e);return}
    cast(e);cv.style.cursor=ray.intersectObjects(hit,false)[0]?'grab':''});
  /* 끌지 않고 짧게 누르면 클릭으로 보고 이력서를 새 탭에 연다 */
  const letGo=ev=>{if(!drag)return;const click=!drag.moved&&performance.now()-drag.at<400&&ev.type==='pointerup';drag=null;if(click){const u=D.resumeUrl||'';if(u.startsWith('#')){const el=document.querySelector(u);el&&el.scrollIntoView({behavior:'smooth',block:'start'})}else open(u,'_blank','noopener')};cv.style.cursor='grab'};
  cv.addEventListener('pointerup',letGo);cv.addEventListener('pointercancel',letGo);

  /* 화면 맞춤 */
  let vis=false,raf=0,last=0,acc=0,started=false;
  function layout(){const w=Math.max(1,cv.clientWidth),h=Math.max(1,cv.clientHeight);
    R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    const k=Math.max(.7,Math.min(1,(w/h)/.62)),tn=Math.tan(FOV*Math.PI/360);cam.position.z=VIEW/2/tn/k;
    /* 끈 고정점은 항상 화면 위 끝 바로 바깥 */
    anchor.y=VIEW/2/k+.45;if(!started)rest();if(!raf)draw()}

  /* 그리기 반복: 보일 때만 */
  function loop(ts){raf=0;if(!vis)return;let dt=Math.min(.05,(ts-last)/1000||0);last=ts;acc+=dt;let n=0;while(acc>=DT&&n<8){step();acc-=DT;n++}if(n===8)acc=0;draw();raf=requestAnimationFrame(loop)}
  function wake(){if(vis&&!raf&&!still){last=performance.now();raf=requestAnimationFrame(loop)}}
  stage.classList.add('gl');
  rest();if(still){for(let i=0;i<600;i++)step()}
  new ResizeObserver(layout).observe(stage);layout();
  new IntersectionObserver(es=>{vis=es[es.length-1].isIntersecting;
    if(vis&&!started&&!still){started=true;drop()}
    if(vis)wake();else if(still)draw()},{threshold:.2}).observe(stage);
  }catch(err){stage.classList.remove('gl');console.error(err)}
})().catch(err=>console.error(err));
