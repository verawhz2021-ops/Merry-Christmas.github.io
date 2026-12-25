import {RGBELoader} from './assets/vendor/RGBELoader.js';
import * as T from './assets/vendor/three.module.js';
import {buildPaperVillage} from './paper-village.js?v=10';
import {paperSheet} from './assets/papercraft/paperkit-2d.js';
import {enableSoftShadows,PAPER_LIGHT} from './assets/papercraft/paperkit-3d.js?v=town-shadows-2';

export function makeTown(canvas) {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36,1,.1,80);
  const stock=paperSheet({size:512,color:'#e5e5e5',fibres:.34,mottle:.026,grain:.023,tooth:.035,inclusions:0});
  const texture = new T.CanvasTexture(stock);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(1.8,1.8);
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  texture.colorSpace = T.SRGBColorSpace;

  const material = (color, paper = true) => new T.MeshStandardMaterial({color, roughness:.97, bumpMap:paper ? texture : null,bumpScale:.002, map:paper ? texture : null, side:T.DoubleSide});
  const white=material(0xfff2e1), snow=material(0xe8e9eb), red=material(0x8c3832);
  const water=material(0x8eaebf,false);
  const village=buildPaperVillage(renderer);
  new RGBELoader().load('assets/winter-light.hdr',hdr=>{
    const pmrem=new T.PMREMGenerator(renderer);
    scene.environment=pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();pmrem.dispose();draw();
  });
  const poolCanvas=document.createElement('canvas');poolCanvas.width=poolCanvas.height=96;
  const poolCtx=poolCanvas.getContext('2d');
  const gradient=poolCtx.createRadialGradient(48,48,0,48,48,47);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.42,'#ffffffaa');gradient.addColorStop(1,'#ffffff00');
  poolCtx.fillStyle=gradient;poolCtx.fillRect(0,0,96,96);
  const contact = new T.MeshBasicMaterial({map:new T.CanvasTexture(poolCanvas),color:0xffbf76,transparent:true,opacity:0,depthWrite:false});
  const light = new T.DirectionalLight(0xffecd9,2.8); light.position.set(-5.5,8,5.35); light.castShadow=true;
  Object.assign(light.shadow.camera,{left:-9.6,right:9.6,top:9.6,bottom:-9.6,near:.2,far:28});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(2048,2048);
  light.shadow.bias=-.00027;
  light.shadow.normalBias=.012;
  light.shadow.intensity=.55;
  if(enableSoftShadows(light,{softness:.33,minPenumbra:.020,maxPenumbra:.7,sheet:.050,blockerSamples:12,filterSamples:24})){
    renderer.shadowMap.type=T.BasicShadowMap;
  }
  const skylight=new T.HemisphereLight(0xeaf0ff,0x8994ad,.48);scene.add(light,skylight);
  const fill = new T.DirectionalLight(0xe1e9f6,.32);fill.position.set(6,5,-4);scene.add(fill);
  const stage = new T.Group();scene.add(stage);
  const roll = [];
  const groundShadows=[];
  function mesh(parent, geometry, mat, x=0,y=0,z=0) {
    const object = new T.Mesh(geometry,mat);
    object.position.set(x,y,z);object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;
  }
  function box(parent,w,h,d,mat,x=0,y=0,z=0) {
    return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function shape(points) {
    const s = new T.Shape();
    points.forEach(([x,y],i)=>i ? s.lineTo(x,y) : s.moveTo(x,y));
    s.closePath();return s;
  }
  function cut(parent, points, thickness, mat,x=0,y=0,z=0) {
    return mesh(parent,new T.ExtrudeGeometry(shape(points),{steps:1,depth:thickness,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:1}),mat,x,y,z);
  }
  box(stage,10.35,.12,7.58,red,0,-.075,.29);
  box(stage,10.20,.085,7.43,white,0,-.004,.27);
  const lid=new T.Group();lid.position.set(0,.08,-3.41);stage.add(lid);
  box(lid,10.35,.1,7.47,red,0,.02,3.72);
  const frontTexture=new T.TextureLoader().load('assets/card-front.webp',()=>draw());
  frontTexture.colorSpace=T.SRGBColorSpace;
  frontTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const outside=new T.MeshBasicMaterial({map:frontTexture,toneMapped:false});
  // BoxGeometry assigns its third material to the upward-facing outer face.
  box(lid,10.35,.075,7.47,[white,white,outside,white,white,white],0,.084,3.72);
  box(lid,10.13,.065,7.28,white,0,-.054,3.71);

  const backdrop = new T.Group();
  backdrop.position.set(0,-.102,.09);backdrop.rotation.x=Math.PI/2;lid.add(backdrop);
  const hills=[
    [[-5,0],[-5,1.42],[-3.9,1.72],[-2.65,3.3],[-1.6,2.14],[-.3,1.71],
      [1.45,3.06],[2.58,2.05],[4.0,2.84],[5,1.82],[5,0]],
    [[-5,0],[-5,1.07],[-3.85,1.48],[-2.8,1.87],[-1.42,1.15],[-.37,1.74],
      [1.36,1.16],[2.9,2.15],[4.1,1.37],[5,1.70],[5,0]]
  ];
  hills.forEach((outline,i)=>{
    const piece=village.card(outline,p=>{
      p.fill(i?'#b1becb':'#d4dce0');
      p.layer(outline.slice(1,-1).concat(outline.slice(1,-1).reverse().map(([x,y])=>[x,y-.16])),'#e5e8e6');
    });
    piece.position.set(0,.02,.082+i*.060);backdrop.add(piece);
  });
  const moon=village.card(Array.from({length:54},(_,i)=>{
    const a=i/54*Math.PI*2;return [.43*Math.cos(a),.43*Math.sin(a)];
  }),p=>{
    p.fill('#f5e5bb');
    p.layer(g=>{g.beginPath();g.arc(-.07,.08,.33,0,Math.PI*2);g.fill();},'#f8edcf');
    p.glow(g=>g.fillRect(-.44,-.44,.88,.88));
  },{contact:null,glow:0,glowColor:'#ffda91'});
  moon.position.set(2.7,5.25,.10);backdrop.add(moon);
  // Keep the halo parallel to the paper so it cannot cut through the moon or back page as the viewer orbits.
  const moonHalo=new T.Mesh(new T.PlaneGeometry(2.1,2.1),new T.MeshBasicMaterial({map:contact.map,color:0xffcb76,
    opacity:0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  moonHalo.position.set(2.7,5.25,.067);backdrop.add(moonHalo);
  const nightStars=[];
  for(const [x,y,r] of [[-3.5,4.65,.10],[-2.78,5.45,.14],[-1.02,4.96,.11],[.62,5.72,.12],[3.73,4.59,.10]]){
    const marks=village.card([[0,r],[r*.29,r*.27],[r,0],[r*.29,-r*.27],[0,-r],[-r*.29,-r*.27],[-r,0],[-r*.29,r*.27]],p=>{
      p.fill('#dfb16e');
      p.glow(g=>g.fillRect(-r,-r,2*r,2*r));
    },{contact:null,glow:0,glowColor:'#ffce79'});
    marks.position.set(x,y,.11);backdrop.add(marks);
    nightStars.push(marks);
  }

  function terrain(points,mat,y) {
    const object=mesh(stage,new T.ShapeGeometry(shape(points)),mat,0,y,0);
    object.rotation.x=-Math.PI/2;return object;
  }
  const banks=new T.Group(); stage.add(banks);
  const land={layers:0,rise:1,river:false,center:-1.95,width:1,bend:.36};
  const terraces=[{end:2.4,depth:.14},{end:.3,depth:.32},{end:-1.46,depth:.36}];
  function edge(z,x){return z+.16*Math.sin(x*1.5)+.08*Math.cos(2.3*x);}
  function streamX(z){return land.center+land.bend*Math.sin(z*1.9-.4);}
  function streamWidth(z){return (.34+.12*Math.cos(z*1.3))*land.width;}
  function groundHeight(x,z){
    if(land.river&&Math.abs(x-streamX(z))<streamWidth(z))return 0;
    return terraces.slice(0,land.layers).reduce((h,l)=>h+(z<=edge(l.end,x)?l.depth*land.rise:0),0);
  }
  let riverMesh;
  let plaza;
  function rebuildLand(){
    if(plaza){stage.remove(plaza);plaza.geometry.dispose();}
    const trail=new T.CatmullRomCurve3([
      [-2.32,-1.37],[-2.09,-.60],[-2.36,.32],[-2.19,1.37],[-1.30,2.03],
      [.17,2.18],[1.56,1.94],[2.29,1.32],[2.56,.55],[2.76,.29]
    ].map(([x,z])=>new T.Vector3(x,0,z)));
    const edges=[[],[]];
    for(let i=0;i<=100;i++){
      const t=i/100,center=trail.getPointAt(t),direction=trail.getTangentAt(t);
      const width=(.245+.065*Math.sin(t*5)+.027*Math.sin(t*29))*
        (.62+.38*Math.min(1,t*19,(1-t)*22));
      edges.forEach((side,j)=>{
        const offset=width*(j?1:-1);
        side.push([center.x+direction.z*offset,-center.z+direction.x*offset]);
      });
    }
    plaza=mesh(stage,new T.ShapeGeometry(shape(edges[0].concat(edges[1].reverse()))),plazaPaper,0,.049,0);
    plaza.rotation.x=-Math.PI/2;
    plaza.castShadow=false;
    plaza.visible=!land.layers&&!land.river;
    for(const piece of [...banks.children]){banks.remove(piece);piece.geometry.dispose();}
    if(riverMesh){stage.remove(riverMesh);riverMesh.geometry.dispose();riverMesh=null;}
    if(land.river){
      const outline=[];
      for(const side of [-1,1])for(let i=0;i<=60;i++){
        const z=-3.34+(side<0?i:60-i)*.094;
        outline.push([streamX(z)+side*(streamWidth(z)+.07),-z]);
      }
      riverMesh=terrain(outline,water,.047);
    }
    let bottom=.045;
    for(const layer of terraces.slice(0,land.layers)){
      const depth=layer.depth*land.rise;
      for(const side of land.river?[-1,1]:[1]){
        const pts=[];
        for(let i=0;i<=48;i++){
          const z=-3.35+(edge(layer.end,.3)+3.35)*i/48;
          pts.push([land.river?streamX(z)+side*streamWidth(z):-5.01,-z]);
        }
        const inner=pts.at(-1)[0];
        for(let i=1;i<=50;i++){
          const x=inner+(side*5.01-inner)*i/50;
          pts.push([x,-edge(layer.end,x)]);
        }
        pts.push([side*5.01,3.35]);
        cut(banks,pts,depth,snow,0,bottom,0).rotation.x=-Math.PI/2;
      }
      bottom+=depth;
    }
  }
  const plazaPaper=material(0xe2d8ca);
  rebuildLand();
  const inscription=document.createElement('canvas');
  inscription.width=2048;inscription.height=320;
  const inkMap=new T.CanvasTexture(inscription);
  inkMap.colorSpace=T.SRGBColorSpace;
  inkMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const textMesh=mesh(stage,new T.PlaneGeometry(8.55,1.28),new T.MeshBasicMaterial({
    map:inkMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }),0,.042,3.25);
  textMesh.rotation.x=-Math.PI/2;textMesh.castShadow=false;
  void document.fonts.load('185px Pinyon').then(()=>{
    const brush=inscription.getContext('2d');
    brush.font='185px Pinyon, Georgia, serif';brush.textAlign='center';
    brush.fillStyle='#76322d';brush.fillText('I left a light on for you.',1024,210,1880);
    inkMap.needsUpdate=true;draw();
  });
  const row=[
    ['雪松',-4.40,-2.50,()=>village.fir(2.75,1.28),.18],
    ['高雪松',4.34,-2.52,()=>village.fir(2.95,1.45),.20],
    ['山脊雪松',-1.54,-2.61,()=>village.fir(2.51,1.23),.19],
    ['小雪松',1.47,-2.64,()=>village.fir(2.29,1.15),.24],
    ['路边雪松',4.52,.14,()=>village.fir(1.97,1.18),.37],
    ['雪堆',-3.89,1.98,()=>village.drift(1.68,.44,'#f5eee3'),.52],
    ['雪丘',3.84,2.03,()=>village.drift(1.35,.36,'#f6ece1'),.53],
    ['街角雪松',-4.30,2.07,()=>village.fir(.99,.66),.35],
    ['远处雪丘',2.33,-2.59,()=>village.drift(2.22,.94,'#e2e9e8'),.17],
    ['浆果红面包店',-3.23,.44,()=>village.house('#a85856','#854047',1.63,1.21,.98,.60),.27,-.34],
    ['松绿小邮局',3.27,.29,()=>village.house('#759488','#436963',1.62,1.19,1.08,.63),.31,.39],
    ['金色街灯',3.66,1.36,village.lamp,.46],
    ['奶油色镇公所',-2.61,-1.28,()=>village.house('#d5ac7d','#aa7c63',1.51,1.24,1.77,.94),.22,.54],
    ['木栅栏',3.47,.79,village.fence,.51,-.19],
    ['小路街灯',-3.64,1.38,village.lamp,.45],
    ['广场圣诞树',0,.47,()=>village.christmasTree(contact.map),.28,-.04],
    ['屋旁栅栏',-3.02,-1.67,village.fence,.32],
    ['后街红砖屋',3.15,-1.57,()=>village.house('#a75e53','#aa7764',1.42,1.16,1.84,.70),.22,-.53],
    ['蓝灰小屋',-3.73,-1.79,()=>village.house('#8ba3aa','#5b7383',.94,.81,.81,.42),.21,-.12],
    ['金色礼盒',-1.38,1.18,()=>village.present(.49,.42,.39,'#dbb77b','#963d40'),.48,-.11],
    ['松绿礼盒',2.02,-.67,()=>village.present(.43,.36,.35,'#47675a','#dabb82'),.51,.21],
    ['红色礼盒',3.25,2.21,()=>village.present(.32,.27,.26,'#a74648','#edd6a1'),.54,-.24],
    ['广场右侧小雪松',4.28,2.04,()=>village.fir(.92,.62),.47],
  ];
  function foldedPiece(factory,start){
    const child=factory();
    const crease=village.crease(child);
    // Wait for the cover to clear the footprint before the pieces stand up.
    // The same sequence runs backwards when the cover is lowered.
    const liftStart=.56+(start-.18)*.23;
    return {group:crease.group,crease,child,factory,start,liftStart,end:liftStart+.25};
  }
  row.forEach(([,x,z,factory,start,yaw],i)=>{
    const piece=foldedPiece(factory,start);
    piece.group.position.set(x,.080+groundHeight(x,z),z);
    piece.group.rotation.y=yaw??(i%2 ? -.10 : .12);
    stage.add(piece.group);roll.push(piece);
  });

  const walkers=[
    village.figure('#ad5356','#dcb77e','#783e4b'),
    village.figure('#527975','#d5b287','#3f5d6c'),
  ];
  for(const {root} of walkers){
    stage.add(root);root.visible=false;root.scale.setScalar(1.15);
    softCast(root,.56,.31,.28);
  }
  function walk(seconds,still){
    const time=seconds%14;
    const approach=T.MathUtils.smoothstep(time,.6,4.6);
    const retreat=T.MathUtils.smoothstep(time,8.4,12.7);
    const together=approach-retreat;
    const motion=time<6
      ?T.MathUtils.smoothstep(time,.6,1.4)*(1-T.MathUtils.smoothstep(time,3.7,4.6))
      :T.MathUtils.smoothstep(time,8.4,9.25)*(1-T.MathUtils.smoothstep(time,11.85,12.7));
    const turnAway=T.MathUtils.smoothstep(time,7.9,8.7)*(1-T.MathUtils.smoothstep(time,12.35,13.3));
    const talk=T.MathUtils.smoothstep(time,4.5,5.25)*(1-T.MathUtils.smoothstep(time,7.35,8.15));
    for(const [i,{root,legs,body}] of walkers.entries()){
      const direction=i?-1:1;
      // Each person stays on their own side of the space in front of the tree.
      const x=-direction*T.MathUtils.lerp(1.65,.53,together);
      const z=2.19+(i?.12:0)+.075*Math.sin(together*Math.PI);
      const step=still?0:Math.sin(seconds*8.8+i*1.7)*motion;
      root.position.set(x,.073+groundHeight(x,z)+Math.abs(step)*.018,z);
      root.rotation.y=direction*(.87-1.76*turnAway+.16*talk);
      root.rotation.z=step*.032;
      body.rotation.z=-direction*talk*(.13+.055*Math.max(0,Math.sin(seconds*4.1+i*Math.PI)));
      legs.forEach((leg,index)=>{leg.rotation.x=step*(index?.47:-.47);leg.rotation.z=step*(index?.12:-.12);});
    }
  }

  const groups=new Map();
  const lampPatches=new Map();
  const giftContents={'item-19':'photos','item-20':'hotpot','item-21':'coffee'};
  const giftGlows=[];
  function softCast(root,length,width,opacity){
    const shadowMaterial=new T.MeshBasicMaterial({
      map:contact.map,color:0x4d5b74,transparent:true,opacity,
      depthWrite:false,toneMapped:false,
    });
    const shadow=new T.Mesh(new T.PlaneGeometry(width,length),shadowMaterial);
    const direction=Math.atan2(.72,-.70);
    shadow.geometry.rotateX(-Math.PI/2);
    shadow.rotation.y=direction;
    shadow.position.set(.14,0,-.12);
    shadow.castShadow=false;
    shadow.receiveShadow=false;
    shadow.renderOrder=1;
    root.add(shadow);
    groundShadows.push({root,shadow});
  }
  function addGroundShadow(root,id){
    const tall=[0,1,2,3,4,7,15,22].includes(id);
    const building=[9,10,12,17,18].includes(id);
    const lamppost=id===11||id===14;
    if(!tall&&!building&&!lamppost)return;
    const bounds=new T.Box3().setFromObject(root.children[0]);
    const height=Math.max(.4,bounds.getSize(new T.Vector3()).y);
    if(tall)softCast(root,height*.78,.44,.32);
    else if(building)softCast(root,.92,1.02,.22);
    else softCast(root,.57,.38,.21);
  }
  function warmPatch(root){
    const marker=new T.Object3D();marker.position.set(0,.81,0);root.add(marker);
    const shade=contact.clone();
    const floor=mesh(root,new T.PlaneGeometry(1.28,.94),shade,0,.005,.15);
    floor.rotation.x=-Math.PI/2;floor.castShadow=false;floor.receiveShadow=false;
    return {marker,shade};
  }
  function register(piece,id,source,label,radius=0){
    const root=new T.Group();
    root.position.copy(piece.group.position);
    root.rotation.y=piece.group.rotation.y;
    piece.group.rotation.y=0;
    piece.group.position.set(0,0,0);
    stage.add(root);root.add(piece.group);
    root.userData.layoutId=id;
    addGroundShadow(root,Number(id.replace('item-','')));
    const entry={root,piece,id,source,label,radius};
    groups.set(id,entry);return entry;
  }
  roll.forEach((piece,i)=>{
    const id='item-'+i;
    const entry=register(piece,id,id,row[i][0]);
    if(i===11||i===14)lampPatches.set(entry,warmPatch(entry.root));
    if(giftContents[id]){
      const glimmer=new T.Sprite(new T.SpriteMaterial({map:contact.map,color:0xffcc7e,
        opacity:.16,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
      glimmer.position.set(0,.31,.12);glimmer.scale.setScalar(.58);
      piece.child.add(glimmer);giftGlows.push(glimmer);
    }
  });
  function lampTarget(){
    for(const [entry,patch] of lampPatches){
      if(entry.root.visible)return patch.marker;
    }
    return null;
  }
  const ray=new T.Raycaster();
  let orbitX=0, orbitY=0;
  let progress=0;
  
  const anchor=new T.Vector3();
  const framingPoints=[];
  const facing=new T.Vector3(),screenRight=new T.Vector3(),screenUp=new T.Vector3(),relative=new T.Vector3();
  for(const x of [-5.22,5.22])for(const z of [-3.52,4.12]){
    framingPoints.push(new T.Vector3(x,-.15,z));
  }
  function fitDistance(distance,target,yaw,elevation,width,height){
    const visibleWidth=Math.min(width,innerWidth);
    const visibleHeight=Math.min(height,innerHeight);
    const vertical=Math.tan(T.MathUtils.degToRad(camera.fov/2))/camera.zoom;
    const xSlope=vertical*camera.aspect*visibleWidth/width*.91;
    const ySlope=vertical*visibleHeight/height*.92;
    facing.set(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation));
    screenRight.set(Math.cos(yaw),0,-Math.sin(yaw));
    screenUp.crossVectors(facing,screenRight);
    lid.updateMatrixWorld(true);
    for(const x of [-5.22,5.22]){
      lid.localToWorld(relative.set(x,.115,7.49));
      distance=fitPoint(distance,relative.sub(target),xSlope,ySlope);
    }
    for(const point of framingPoints){
      distance=fitPoint(distance,relative.copy(point).sub(target),xSlope,ySlope);
    }
    return distance;
  }
  function fitPoint(distance,point,xSlope,ySlope){
    return Math.max(distance,point.dot(facing)+Math.max(
      Math.abs(point.dot(screenRight))/xSlope,Math.abs(point.dot(screenUp))/ySlope
    ));
  }
  function range(start,end){return T.MathUtils.smoothstep(progress,start,end)}
  function draw(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    for(const {root,shadow} of groundShadows){
      shadow.position.y=.055+groundHeight(root.position.x,root.position.z)-root.position.y;
    }
    camera.aspect=width/height;
    const frameWidth=canvas.parentElement.clientWidth;
    const frameHeight=canvas.parentElement.clientHeight;
    camera.zoom=frameHeight/height;
    const blend=range(0,1);
    const closedWidth=Math.min(frameWidth*.94,Math.min(innerWidth,innerHeight*4/3)*.562);
    const unitsPerPixel=10.35/closedWidth;
    const closedDistance=frameHeight*unitsPerPixel/(2*Math.tan(Math.PI/10));
    const target=new T.Vector3(0,T.MathUtils.lerp(.202,2.52,blend),
      T.MathUtils.lerp(.31-frameHeight*.055*unitsPerPixel,.1,blend));
    const yaw=(.105+orbitX)*blend;
    const elevation=T.MathUtils.lerp(Math.PI/2-.001,.48+orbitY,blend);
    const baseDistance=T.MathUtils.lerp(closedDistance,19.8,blend);
    const fit=fitDistance(baseDistance,target,yaw,elevation,width,height);
    const distance=T.MathUtils.lerp(baseDistance,fit,range(0,.35));
    camera.position.set(Math.sin(yaw)*Math.cos(elevation)*distance,
      target.y+Math.sin(elevation)*distance,target.z+Math.cos(yaw)*Math.cos(elevation)*distance);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    if(canvas.width!==Math.round(width*renderer.getPixelRatio())||canvas.height!==Math.round(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);
    renderer.render(scene,camera);
    lampTarget()?.getWorldPosition(anchor);anchor.project(camera);
    const messagePosition=new T.Vector3(0,.047,3.26).project(camera);
    return [50+50*anchor.x*width/frameWidth,50-50*anchor.y*height/frameHeight,46.6-50*messagePosition.y*height/frameHeight];
  }
  const sled=new T.Group();stage.add(sled);sled.visible=false;
  const leader=village.reindeer();
  const team=[leader,leader.clone(),village.santa()];
  sled.add(...team);
  team.forEach((member,i)=>{
    member.scale.setScalar(i===team.length-1?1.02:.76);
    member.traverse(node=>{node.castShadow=false;});
  });
  const santa=team.at(-1);
  // A tiny paper parcel rides with Santa and acts as the visual invitation.
  const parcel=new T.Group();parcel.position.set(.05,.38,.21);santa.add(parcel);
  const parcelPaper=material(0xa13b35),parcelRibbon=material(0xf4dca8);
  parcelPaper.emissive.setHex(0x7c211c);parcelPaper.emissiveIntensity=.28;
  parcelRibbon.emissive.setHex(0xe9c180);parcelRibbon.emissiveIntensity=.30;
  box(parcel,.27,.22,.25,parcelPaper,0,.11,0);
  box(parcel,.048,.226,.258,parcelRibbon,0,.11,0);
  box(parcel,.276,.047,.258,parcelRibbon,0,.11,0);
  for(const side of [-1,1]){
    const loop=mesh(parcel,new T.TorusGeometry(.063,.018,6,12),parcelRibbon,side*.052,.245,0);
    loop.rotation.x=-Math.PI/2;loop.rotation.z=side*.3;
  }
  const parcelGlow=new T.Sprite(new T.SpriteMaterial({map:contact.map,color:0xffbc68,transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  parcelGlow.position.set(0,.12,0);parcelGlow.scale.set(.82,.82,1);parcel.add(parcelGlow);
  const parcelLight=new T.PointLight(0xffbd72,.68,1.2,2);parcelLight.position.set(0,.20,.10);parcel.add(parcelLight);
  let santaHighlighted=false;
  function updateParcelGlow(seconds){
    const pulse=Math.sin(seconds*4.7);
    parcelGlow.material.opacity=(santaHighlighted ? .72 : .43)+.11*pulse;
    parcelLight.intensity=(santaHighlighted?1.10:.64)+.13*pulse;
    parcel.rotation.z=.055*Math.sin(seconds*2.8);
  }
  const leather=new T.MeshStandardMaterial({color:0xa16e42,roughness:.85});
  const lines=[];
  for(let i=0;i<team.length-1;i++)for(const side of [-1,1]){
    const line=new T.Mesh(new T.BufferGeometry(),leather);sled.add(line);
    lines.push({line,i,side});
  }
  const route=new T.CatmullRomCurve3([
    [0,5.28,.20],[2.8,5.04,.38],[4.58,4.65,-.12],[5.0,4.69,-1.55],
    [3.66,5.14,-2.47],[.08,5.44,-2.45],[-3.31,5.02,-2.25],
    [-4.98,4.45,-.64],[-4.1,4.69,.25],[-1.97,5.17,.32]
  ].map(v=>new T.Vector3(...v)),true);
  const routeLength=route.getLength();
  const count=168,flakes=new Float32Array(count*3),seeds=new Float32Array(count*3);
  for(let i=0;i<count;i++){seeds[i*3]=(Math.random()-.5)*11;seeds[i*3+1]=Math.random()*7;seeds[i*3+2]=Math.random()*8.4-3.4;}
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(flakes,3));
  const flakeCanvas=document.createElement('canvas');flakeCanvas.width=flakeCanvas.height=32;
  const brush=flakeCanvas.getContext('2d');const snowBrush=brush.createRadialGradient(16,16,2,16,16,15);snowBrush.addColorStop(0,'#fff');snowBrush.addColorStop(.62,'#ffffffee');snowBrush.addColorStop(1,'#ffffff00');brush.fillStyle=snowBrush;brush.fillRect(0,0,32,32);
  const snowfall=new T.Points(geometry,new T.PointsMaterial({size:.081,map:new T.CanvasTexture(flakeCanvas),color:0xf3f7ff,toneMapped:false,transparent:true,opacity:.92,depthWrite:false}));
  snowfall.frustumCulled=false;snowfall.visible=false;stage.add(snowfall);
  function updateSnow(seconds){
    for(let i=0;i<count;i++){const k=i*3;
      flakes[k]=seeds[k]+.17*Math.sin(seconds*.7+i);
      flakes[k+1]=7-((seeds[k+1]+seconds*(.48+i%7*.065))%7);
      flakes[k+2]=seeds[k+2];
    }
    geometry.attributes.position.needsUpdate=true;
  }
  let flightFrame;
  let nightLevel=0;
  let walkStartedAt;
  let sceneActive=false;
  let reportSanta;
  function animateOrnaments(seconds){
    for(const {piece,root} of groups.values()){
      if(root.visible)piece.child.userData.updateOrnaments?.(seconds,nightLevel);
    }
    giftGlows.forEach((sprite,i)=>{sprite.material.opacity=.14+nightLevel*.15+.10*Math.sin(seconds*2+i*2);});
  }
  function santaBounds(){
    if(!sled.visible)return null;
    const bounds=new T.Box3().setFromObject(santa);
    if(bounds.isEmpty())return null;
    const width=canvas.clientWidth,height=canvas.clientHeight,points=[];
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      const p=new T.Vector3(x,y,z).project(camera);
      if(p.z>-1&&p.z<1)points.push([(p.x+1)*width/2,(1-p.y)*height/2]);
    }
    if(!points.length)return null;
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const centerX=(Math.min(...xs)+Math.max(...xs))/2,centerY=(Math.min(...ys)+Math.max(...ys))/2;
    const w=Math.max(68,Math.max(...xs)-Math.min(...xs)+30),h=Math.max(68,Math.max(...ys)-Math.min(...ys)+30);
    if(centerX<-w/2||centerX>width+w/2||centerY<-h/2||centerY>height+h/2)return null;
    return {x:centerX-w/2,y:centerY-h/2,width:w,height:h};
  }
  function fly(active,still=false,onSantaFrame){
    cancelAnimationFrame(flightFrame);flightFrame=undefined;
    sceneActive=active;
    reportSanta=onSantaFrame;
    walkStartedAt=undefined;
    sled.visible=sceneActive&&nightLevel>=.58;
    snowfall.visible=active;
    for(const {root} of walkers)root.visible=active;
    if(!active){santaHighlighted=false;onSantaFrame?.(null);draw();return;}
    const start=performance.now();
    function frame(now){
      const t=still ? .09 : (Math.max(0,now-start)/17500+.09)%1;
      updateSnow(still?0:(now-start)/1000);
      const seconds=still?0:Math.max(0,now-start)/1000;
      updateParcelGlow(seconds);
      if(nightLevel<.58)walkStartedAt=undefined;
      else walkStartedAt??=now;
      const standing=still||walkStartedAt===undefined;
      walk(standing?0:(now-walkStartedAt)/1000,standing);
      animateOrnaments(seconds);
      team.forEach((member,i)=>{
        const u=(t+1-i*1.06/routeLength)%1,tangent=route.getTangentAt(u);
        const phase=seconds*3.15-i*.72;
        member.position.copy(route.getPointAt(u));
        member.position.y+=(member===santa?.085:.13)*Math.sin(phase);
        member.rotation.order='YXZ';
        member.rotation.y=Math.atan2(tangent.x,tangent.z);
        member.rotation.x=-Math.asin(tangent.y)-.065*Math.cos(phase);
        member.rotation.z=.045*Math.sin(phase*.75);
        member.updateMatrixWorld(true);
      });
      for(const {line,i,side} of lines){
        const a=team[i].localToWorld(new T.Vector3(side*.086,.60,-.18));
        const b=team[i+1].localToWorld(new T.Vector3(side*.11,.51,.38));
        const middle=a.clone().lerp(b,.5);middle.y-=.095+.025*Math.cos(seconds*3.15-i);
        const geometry=new T.TubeGeometry(new T.QuadraticBezierCurve3(a,middle,b),9,.010,5,false);
        line.geometry.dispose();line.geometry=geometry;
      }
      draw();
      onSantaFrame?.(santaBounds());
      if(!still)flightFrame=requestAnimationFrame(frame);
    }
    frame(start);
  }
  return {
    fly,
    hasLamp:()=>!!lampTarget(),
    highlightSanta(active){santaHighlighted=active;updateParcelGlow(performance.now()/1000);draw();},
    hitSanta(x,y){
      const hit=santaBounds();if(!hit)return false;
      const r=canvas.getBoundingClientRect();
      return x>=r.left+hit.x&&x<=r.left+hit.x+hit.width&&y>=r.top+hit.y&&y<=r.top+hit.y+hit.height;
    },
    hitWindow(x,y){
      const r=canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);
      const roots=[...groups.values()].filter(e=>e.root.visible).map(e=>e.root);
      const piece=ray.intersectObjects(roots,true)[0]?.object;
      return !!piece?.material?.[0]?.emissiveMap;
    },
    hitGift(x,y){
      const r=canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);
      const roots=[...groups.values()].filter(e=>e.root.visible&&e.piece.group.visible).map(e=>e.root);
      let node=ray.intersectObjects(roots,true).find(hit=>hit.object.isMesh)?.object;
      while(node&&!node.userData.layoutId)node=node.parent;
      return giftContents[node?.userData.layoutId];
    },
    orbit(dx,dy){orbitX=T.MathUtils.clamp(orbitX+dx,-.42,.42);orbitY=T.MathUtils.clamp(orbitY+dy,-.12,.22);},
    resetOrbit(){orbitX=0;orbitY=0;},
    set(p,glow){
      nightLevel=glow;
      moon.userData.setGlow(glow*.95);
      moonHalo.material.opacity=glow*.42;
      for(const marks of nightStars){
        marks.userData.setGlow(glow*1.15);
      }
      progress=p;banks.scale.y=Math.max(.005,range(.1,.65));
      lid.rotation.x=-T.MathUtils.degToRad(101)*p;
      sled.visible=sceneActive&&nightLevel>=.58;
      for(const {piece:{group,crease,liftStart,end},source} of groups.values()){
        const t=range(liftStart,end);
        const appeared=giftContents[source] ? T.MathUtils.smoothstep(glow,.58,.91) : 1;
        group.visible=t*appeared>.001;
        // The long tree slides into the page as it folds, keeping its tip inside the front edge.
        group.position.z=source==='item-15'?-1.18*(1-t)**2:0;
        crease.reset(t*appeared);
      }
      light.position.set(-5.5-.3*glow,8+.5*glow,5.35-1.95*glow);
      light.color.setHex(0xffecd9).lerp(new T.Color(0xbfcde9),glow);
      skylight.color.setHex(0xeaf0ff).lerp(new T.Color(0x869bc9),glow);
      skylight.groundColor.setHex(0x97755d).lerp(new T.Color(0x303e60),glow);
      fill.color.setHex(0xdcecff).lerp(new T.Color(0x93a7cc),glow);
      light.intensity=3.0-1.16*glow;skylight.intensity=.48-.18*glow;
      light.shadow.intensity=.55-.08*glow;
      fill.intensity=.32-.10*glow;scene.environmentIntensity=.11-.07*glow;
      PAPER_LIGHT.leak.value.setHex(0x929bb0).lerp(new T.Color(0x526488),glow);
      for(const {piece,root} of groups.values()){
        if(!root.visible)continue;
        piece.group.traverse(node=>node.userData.setGlow?.(.13+glow*1.75));
      }
      for(const {shade} of lampPatches.values())shade.opacity=glow*.39;
      if(!flightFrame)animateOrnaments(0);
      const markers=draw();
      reportSanta?.(santaBounds());
      return markers;
    },
    draw
  };
}






