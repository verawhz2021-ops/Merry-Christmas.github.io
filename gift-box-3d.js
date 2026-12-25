import * as T from './assets/vendor/three.module.js';
import {paperSheet} from './assets/papercraft/paperkit-2d.js';

export function makePaperBox(paper,w,h,d,color,trim){
  const root=new T.Group();
  const hinge=new T.Group();
  hinge.position.set(0,h,-d/2);
  root.add(hinge);
  const material=(color,bumpScale)=>new T.MeshStandardMaterial({
    color,roughness:1,map:paper.map,bumpMap:paper.map,bumpScale
  });
  const wrap=material(color,.033);
  const edge=material(trim,.022);
  const liner=material('#c39566',.024);
  const board=Math.min(w,d)*.065;
  const cap=h*.23;
  function plate(parent,width,height,depth,finish,x,y,z){
    const mesh=new T.Mesh(new T.BoxGeometry(width,height,depth),finish);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
  }
  plate(root,w,board,d,liner,0,board/2,0);
  for(const side of [-1,1]){
    plate(root,w,h,board,wrap,0,h/2,side*(d-board)/2);
    plate(root,board,h,d-2*board,wrap,side*(w-board)/2,h/2,0);
  }
  plate(hinge,w*1.055,cap,d*1.055,wrap,0,cap/2,d/2);
  for(const side of [-1,1]){
    plate(hinge,w*1.057,cap*.25,board*.4,edge,0,cap*.18,d/2+side*d*.528);
    plate(hinge,board*.4,cap*.25,d*1.055,edge,side*w*.528,cap*.18,d/2);
  }
  const setOpen=amount=>{hinge.rotation.x=-amount*1.92;};
  return {root,setOpen};
}

const giftColors={
  santa:['#a03249','#f1c980'],
  massage:['#e4b979','#a12e4f'],
  photos:['#347766','#f1d49c'],
  coffee:['#bd3946','#f6dbab'],
};

function outline(path,width,depth,radius){
  const x=width/2,y=depth/2,r=radius;
  path.moveTo(-x+r,-y);
  path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
  path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);
  path.lineTo(-x+r,y);path.quadraticCurveTo(-x,y,-x,y-r);
  path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);
  return path;
}

function addStock(parent,width,depth,height,y,materials,wall=0){
  const shape=outline(new T.Shape(),width,depth,.026);
  if(wall)shape.holes.push(outline(new T.Path(),width-2*wall,depth-2*wall,.018));
  const geometry=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:4});
  geometry.rotateX(-Math.PI/2);
  const mesh=new T.Mesh(geometry,materials);
  mesh.position.y=y;
  mesh.receiveShadow=true;
  parent.add(mesh);
}

function addRibbonStrip(parent,material,width,height,depth,x,y,z){
  const strip=new T.Mesh(new T.BoxGeometry(width,height,depth),material);
  strip.position.set(x,y,z);
  strip.receiveShadow=true;
  parent.add(strip);
}

function addBow(lid,material,knotMaterial,y){
  const bow=new T.Group();
  bow.position.set(0,y,0);
  bow.rotation.y=.16;
  lid.add(bow);
  for(const side of [-1,1]){
    const loop=new T.CatmullRomCurve3([
      [0,.036,0],[.19,.026,-.013],[.365,.058,-.018],
      [.369,.134,-.01],[.255,.193,.012],[.108,.139,.015],[0,.062,0]
    ].map(([x,y,z])=>new T.Vector3(x*side,y,z)));
    const positions=[],indices=[];
    const segments=32;
    for(let i=0;i<=segments;i++){
      const t=i/segments;
      const {x,y,z}=loop.getPoint(t);
      const halfWidth=.041+.045*Math.sin(Math.PI*t);
      const twist=.22*Math.sin(2*Math.PI*t);
      positions.push(x,y-twist*halfWidth,z-halfWidth,x,y+twist*halfWidth,z+halfWidth);
      if(i<segments){
        const a=i*2;
        indices.push(a,a+2,a+1,a+1,a+2,a+3);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    bow.add(new T.Mesh(geometry,material));

    const tail=new T.BufferGeometry();
    tail.setAttribute('position',new T.Float32BufferAttribute([
      .005*side,.028,0, .085*side,.043,-.02,
      .095*side,.021,.143, .202*side,.033,.112,
      .207*side,.014,.334, .219*side,.016,.257, .304*side,.022,.286,
    ],3));
    tail.setIndex([0,2,1,1,2,3,2,4,5,2,5,3,3,5,6]);
    tail.computeVertexNormals();
    bow.add(new T.Mesh(tail,material));
  }
  const knot=new T.Mesh(new T.SphereGeometry(1,24,12),knotMaterial);
  knot.position.y=.062;
  knot.scale.set(.083,.054,.097);
  knot.rotation.y=-.23;
  bow.add(knot);
  for(const part of bow.children){
    part.castShadow=true;
    part.receiveShadow=true;
  }
}

function makeWrappedBox(){
  const sheet=paperSheet({color:'#fafafa',size:512,fibres:.22,mottle:0,grain:.018,tooth:.02,inclusions:0});
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const paper=new T.MeshLambertMaterial({map});
  const liner=new T.MeshLambertMaterial({color:'#f4e0c5',map});
  const seam=new T.MeshLambertMaterial({map});
  const ribbon=new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide});
  const knot=ribbon.clone();
  const root=new T.Group();
  const hinge=new T.Group();
  const lid=new T.Group();
  const width=1.24,depth=1.16,height=.69,cap=.103,wall=.035;
  const lidWidth=width+.065,lidDepth=depth+.065,band=.159;
  hinge.position.set(0,height+.007,-depth/2);
  lid.position.z=depth/2;
  root.add(hinge);
  hinge.add(lid);

  addStock(root,width,depth,height,0,[liner,paper],wall);
  addStock(root,width-wall,depth-wall,wall,.004,liner);
  addStock(lid,lidWidth-.006,lidDepth-.006,.017,0,seam);
  addStock(lid,lidWidth,lidDepth,cap-.017,.017,paper);
  addStock(lid,width-2*wall,depth-2*wall,.01,-.006,liner);

  // Each band follows the faces of the box. The lid and its wrap lift together.
  for(const side of [-1,1]){
    addRibbonStrip(root,ribbon,band,height,.005,0,height/2,side*depth/2);
    addRibbonStrip(root,ribbon,.005,height,band,side*width/2,height/2,0);
    addRibbonStrip(lid,ribbon,band,cap,.006,0,cap/2,side*lidDepth/2);
    addRibbonStrip(lid,ribbon,.006,cap,band,side*lidWidth/2,cap/2,0);
  }
  addRibbonStrip(lid,ribbon,band,.006,lidDepth+.006,0,cap,0);
  addRibbonStrip(lid,ribbon,lidWidth+.006,.006,band,0,cap+.002,0);
  addBow(lid,ribbon,knot,cap+.006);

  return {
    root,
    setColors(name){
      const [wrapColor,ribbonColor]=giftColors[name]??giftColors.santa;
      paper.color.set(wrapColor);
      seam.color.copy(paper.color).multiplyScalar(.66);
      ribbon.color.set(ribbonColor);
      knot.color.copy(ribbon.color).lerp(new T.Color('#fff3df'),.08);
    },
    setOpen(amount){hinge.rotation.x=-amount*1.92;},
  };
}

export function makeGiftPreview(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  camera.position.set(2.25,2.38,4.3);
  camera.lookAt(0,.40,0);
  const key=new T.DirectionalLight('#fff5e8',2.35);
  key.position.set(-2.8,5,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.4,right:1.4,top:1.7,bottom:-1.4,near:3,far:9});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.009;
  key.shadow.intensity=.45;
  key.shadow.radius=3;
  const fill=new T.DirectionalLight('#e3edff',.71);
  fill.position.set(4,2,2);
  scene.add(key,fill,new T.HemisphereLight('#fff9ed','#a99bae',1.45));
  const box=makeWrappedBox();
  scene.add(box.root);
  let frame=0;
  function draw(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const aspect=width/height;
    const halfWidth=1.14*1.18;
    const halfHeight=halfWidth/aspect;
    const liftSpace=halfHeight*(50/126);
    camera.left=-halfWidth;camera.right=halfWidth;
    camera.top=halfHeight+liftSpace;camera.bottom=-halfHeight+liftSpace;
    camera.updateProjectionMatrix();
    const ratio=renderer.getPixelRatio();
    if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setSize(width,height,false);
    renderer.render(scene,camera);
  }
  new ResizeObserver(draw).observe(canvas);
  function stop(){cancelAnimationFrame(frame);frame=0;}
  return {
    reset(name){
      stop();
      box.setColors(name);
      box.setOpen(0);draw();
    },
    open(still){
      stop();
      if(still){box.setOpen(1);draw();return;}
      const start=performance.now();
      function tick(now){
        const p=Math.min(1,(now-start)/530);
        box.setOpen(1-(1-p)**3);
        draw();
        frame=p<1?requestAnimationFrame(tick):0;
      }
      frame=requestAnimationFrame(tick);
    },
    stop,
  };
}
