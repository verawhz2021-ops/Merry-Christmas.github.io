import * as T from './assets/vendor/three.module.js';
import {makePaperBox} from './gift-box-3d.js?v=3';
import {boxFold, crossCard, hinge, makeCard, paperTextures} from './assets/papercraft/paperkit-3d.js?v=town-shadows-2';

const cream = '#fcf2dc';
const spruce = '#264e46';
const wine = '#9b4548';
const brass = '#d8a45d';
const ink = '#46383e';
const rect = (w,h) => [[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const star = (r) => Array.from({length:10},(_,i)=>{
  const a=Math.PI/2+i*Math.PI/5, radius=i%2?r*.43:r;
  return [Math.cos(a)*radius,Math.sin(a)*radius];
});
const strip = (p,x,y,w,h,color) => p.layer(g=>g.fillRect(x,y,w,h),color);
const disc = (p,x,y,r,color) => p.layer(g=>{
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
},color);

export function buildPaperVillage(renderer){
  const paper=paperTextures(renderer,{
    color:'#f8eddb',seed:306,size:256,unitsPerTile:2.02,fibres:.46,mottle:.033,normalStrength:1.58
  });
  let seed=0;
  const options=()=>({
    paper,thickness:.027,edgeWidth:.019,pxPerUnit:105,seed:++seed,
    contact:{amount:.15,height:.17,color:'#445367'}
  });
  const card=(points,paint,opts={})=>makeCard(points,{...options(),paint,back:'mirror',...opts});
  const glaze=(p,x,y,w,h)=>{
    strip(p,x-.035,y-.035,w+.07,h+.07,cream);
    strip(p,x,y,w,h,'#735644');
    const panes=g=>{
      for(const dx of [0,.53])for(const dy of [0,.53]){
        g.fillRect(x+w*(.055+dx),y+h*(.055+dy),w*.36,h*.36);
      }
    };
    p.layer(panes,'#e6bd83');
    p.glow(panes);
  };
  const roof=(color)=>p=>{
    const {x0,y0,w,h}=p.box;
    p.fill(color);
    for(let row=1;row<=4;row++){
      const y=y0+h*row*.16;
      strip(p,x0,y,w,.015,'#b77975');
      for(let col=0;col<7;col++)strip(p,x0+(col+row%2*.5)*w/7,y-.105,.012,.105,'#b77975');
    }
    const y=y0+h*.79;
    p.layer([[x0,y-.11],[x0+w*.18,y-.16],[x0+w*.34,y-.075],[x0+w*.53,y-.15],
      [x0+w*.71,y-.09],[x0+w,y-.15],[x0+w,y0+h],[x0,y0+h]],cream);
  };
  function house(color,roofColor,w=1.45,d=1.03,h=1.12,top=.66){
    const front=p=>{
      p.fill(color);
      strip(p,-w/2,.04,w,.105,'#c0a58d');
      strip(p,-.18,0,.36,h*.52,'#683e43');
      strip(p,-.215,h*.52,.43,.055,cream);
      disc(p,.107,.24,.025,brass);
      const paneW=w*.19;
      glaze(p,-w*.39,h*.30,paneW,h*.32);
      glaze(p,w*.20,h*.30,paneW,h*.32);
      if(h>1.35)glaze(p,-.16,h*.70,.32,.29);
      strip(p,-w/2,h-.09,w,.055,cream);
    };
    const gable=p=>{
      p.fill(color);
      const {x0,w:width}=p.box;
      glaze(p,x0+width*.36,h*.34,width*.27,h*.30);
      p.layer([[x0+.06,h],[x0+width/2,h+top-.08],[x0+width-.06,h],
        [x0+width*.77,h],[x0+width/2,h+top-.22],[x0+width*.23,h]],cream);
    };
    const group=boxFold({w,d,wallH:h,roofH:top,overhang:.10,...options(),
      paints:{front,gable,roof:roof(roofColor)},print:{pxPerUnit:110}});
    const chimney=card([[-.10,0],[.10,0],[.10,.28],[.13,.28],[.13,.35],[-.13,.35],[-.13,.28],[-.10,.28]],p=>{
      p.fill('#a57468');strip(p,-.13,.28,.26,.07,cream);
    });
    chimney.position.x=w*.25;group.userData.ridge.add(chimney);
    return group;
  }

  function fir(h,w,decorated=false){
    const points=[[-.09,0],[.09,0],[.09,h*.17],[w*.5,h*.17],[w*.31,h*.43],
      [w*.41,h*.43],[w*.195,h*.67],[w*.275,h*.67],[0,h],[-w*.275,h*.67],
      [-w*.195,h*.67],[-w*.41,h*.43],[-w*.31,h*.43],[-w*.5,h*.17],[-.09,h*.17]];
    const tree=crossCard(points,{...options(),back:'mirror',paint:p=>{
      p.fill(spruce);
      strip(p,-.09,0,.18,h*.2,'#8c6454');
      for(const [y,span] of [[.25,.45],[.48,.35],[.69,.24]]){
        p.layer([[-w*span,h*y],[-w*span*.5,h*(y+.09)],[0,h*(y+.126)],
          [w*span*.52,h*(y+.079)],[w*span,h*y],[w*span*.73,h*(y-.034)],
          [w*span*.05,h*(y+.046)],[-w*span*.64,h*(y-.025)]],cream);
      }
      if(decorated){
        for(const [x,y,c] of [[-.23,.25,wine],[.22,.34,brass],[-.13,.49,brass],[.15,.55,wine],[-.06,.71,wine]]){
          disc(p,x*w,y*h,.041,c);
        }
      }
    }});
    if(decorated){
      const topper=card(star(.17),p=>p.fill(brass),{contact:null});topper.position.y=h+.045;tree.add(topper);
    }
    return tree;
  }

  function christmasTree(haloMap){
    const heights=[.43,.96,1.48,2.00,2.48,2.92,3.34,3.72];
    const widths=[1.53,1.39,1.19,1.00,.80,.61,.40,.17];
    const skirt=(half,y)=>[[half,y+.03],[half*.88,y-.045],[half*.70,y+.04],
      [half*.51,y-.015],[half*.32,y+.082],[half*.13,y+.022],[0,y+.095]];
    const outline=[[-.16,0],[.16,0],[.16,.48]];
    heights.forEach((y,i)=>outline.push(...skirt(widths[i],y).slice(0,3)));
    outline.push([0,4.12]);
    for(let i=heights.length-1;i>=0;i--)outline.push(...skirt(widths[i],heights[i]).slice(0,3).reverse().map(([x,y])=>[-x,y]));
    outline.push([-.16,.48]);
    const tree=crossCard(outline,{...options(),thickness:.043,pxPerUnit:125,back:'mirror',paint:p=>{
      p.fill('#294c43');
      strip(p,-.17,0,.34,.51,'#835b42');
      for(const x of [-.115,-.035,.067])strip(p,x,.033,.014,.39,'#ae7f56');
      heights.forEach((y,i)=>{
        const w=widths[i];
        const edge=[...skirt(w,y),...skirt(w,y).slice(0,-1).reverse().map(([x,v])=>[-x,v])];
        p.layer([...edge,...edge.slice().reverse().map(([x,v])=>[x*.81,v+.19-i*.013])],i%2?'#eddfbd':'#f6ebd2');
        if(i<6)p.layer([[0,y+.38],[w*.56,y+.21],[w*.25,y+.23],[0,y+.29],[-w*.37,y+.23]],'#426457');
      });
    }});
    const top=card(star(.30),p=>{
      p.fill('#ac783c');p.layer(star(.242),'#efc26c');p.layer(star(.136),'#f8df9c');
    },{contact:null});
    top.position.set(0,4.16,.07);tree.add(top);
    const ornaments=[];
    const sphere=new T.SphereGeometry(.087,12,9);
    const cap=new T.CylinderGeometry(.023,.034,.035,9);
    const capMaterial=new T.MeshStandardMaterial({color:0xd5a35d,roughness:.75});
    const positions=[
      [-.12,3.58],[.29,3.28],[-.36,2.99],[.14,2.72],[.57,2.43],[-.52,2.27],
      [-.79,1.91],[.32,1.85],[.89,1.54],[-.26,1.42],[-1.08,1.17],[.48,1.04],[-.60,.82],[1.12,.72],
    ];
    positions.forEach(([x,y],i)=>{
      const red=[1,3,5,7,10,11].includes(i);
      const color=red?0xd95137:0xffc267;
      const material=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.52,roughness:.52});
      const ball=new T.Mesh(sphere,material);
      const hanger=new T.Mesh(cap,capMaterial);
      const glow=new T.Sprite(new T.SpriteMaterial({map:haloMap,color,opacity:.26,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,toneMapped:false}));
      ball.position.set(x,y,.124);hanger.position.set(x,y+.09,.124);
      glow.position.set(x,y,.222);glow.scale.set(.34,.34,1);
      tree.add(ball,hanger,glow);
      ornaments.push({material,glow});
    });
    tree.userData.updateOrnaments=(seconds,night)=>{
      ornaments.forEach(({material,glow},i)=>{
        const pulse=.5+.5*Math.sin(seconds*1.55+i*1.31);
        material.emissiveIntensity=.43+night*.66+pulse*.27;
        glow.material.opacity=.14+night*.18+pulse*.10;
      });
    };
    return tree;
  }

  function present(w,h,d,color,ribbon){
    return makePaperBox(paper,w,h,d,color,ribbon).root;
  }

  function lamp(){
    return card([[-.13,0],[.13,0],[.13,.075],[.041,.075],[.041,.65],[.135,.69],
      [.135,.91],[.17,.93],[0,1.09],[-.17,.93],[-.135,.91],[-.135,.69],[-.041,.65],[-.041,.075],[-.13,.075]],p=>{
      p.fill('#5a5157');glaze(p,-.092,.72,.184,.18);strip(p,-.13,.91,.26,.041,cream);
    });
  }

  function fence(){
    return card([[-.48,0],[-.37,0],[-.37,.12],[.41,.12],[.41,0],[.52,0],[.52,.43],[.465,.49],
      [.41,.43],[.41,.31],[-.37,.31],[-.37,.43],[-.425,.49],[-.48,.43]],p=>{
      p.fill('#9b7463');strip(p,-.46,.28,.96,.058,cream);
    });
  }

  function drift(w,h,color){
    const points=[[-w/2,0]];
    for(let i=0;i<=24;i++){
      const f=i/24;
      points.push([(f-.5)*w,Math.sin(Math.PI*f)*h*(.75+.21*Math.sin(f*13+.2))]);
    }
    points.push([w/2,0]);
    return card(points,p=>{
      p.fill(color);
      p.layer([[-w*.40,.03],[-w*.19,h*.45],[w*.04,h*.38],[w*.29,h*.21],[w*.43,.025]],'#dfE4e5');
    });
  }

  function figure(coat,scarf,hat){
    const root=new T.Group();
    const leg=(x,color)=>{
      const pivot=new T.Group();pivot.position.set(x,.23,0);root.add(pivot);
      const shoe=card([[-.04,-.254],[.054,-.254],[.054,-.199],[.037,-.178],[.037,0],
        [-.038,0],[-.038,-.179],[-.06,-.20],[-.06,-.235]],p=>{
        p.fill(color);strip(p,-.067,-.246,.13,.079,'#50434d');
      });
      pivot.add(shoe);return pivot;
    };
    const legs=[leg(-.068,'#515667'),leg(.068,'#686473')];
    const body=card([[-.16,.19],[.16,.19],[.175,.33],[.209,.45],[.17,.50],[.12,.47],
      [.097,.56],[.088,.66],[.104,.725],[.07,.781],[-.075,.79],[-.109,.72],[-.094,.63],
      [-.102,.55],[-.14,.50],[-.186,.46],[-.208,.34],[-.151,.30]],p=>{
      p.fill(coat);
      disc(p,0,.642,.101,'#e1b388');
      p.layer([[-.11,.714],[-.079,.783],[.045,.786],[.095,.756],[.109,.713]],hat);
      strip(p,-.107,.694,.215,.049,hat);
      disc(p,-.033,.649,.009,ink);disc(p,.035,.65,.009,ink);
      strip(p,-.116,.505,.231,.050,scarf);strip(p,.046,.363,.057,.168,scarf);
      disc(p,-.027,.425,.011,cream);disc(p,-.027,.346,.011,cream);
      strip(p,-.12,.214,.22,.032,scarf);
    },{thickness:.032,edgeWidth:.014,pxPerUnit:210});
    body.position.z=.023;root.add(body);
    return {root,legs,body};
  }

  function sideView(points,paint,depth=.16){
    const root=new T.Group();
    for(const side of [-1,1]){
      const silhouette=card(points,paint,{contact:null,edgeWidth:.019,thickness:.03});
      // The drawing faces right (+X); the flight path points forward along local +Z.
      silhouette.rotation.y=-Math.PI/2;silhouette.position.x=side*depth;root.add(silhouette);
    }
    return root;
  }
  function santa(){
    const points=[[-.63,.07],[-.50,.12],[-.59,.29],[-.65,.56],[-.39,.48],
      [-.36,.67],[-.27,.73],[-.30,.85],[-.18,1.02],[-.06,1.05],[.078,.98],
      [.112,.86],[.056,.78],[.11,.64],[.16,.46],[.34,.45],[.47,.57],[.57,.57],
      [.56,.37],[.36,.16],[.58,.16],[.65,.23],[.70,.16],[.59,.045],[-.52,.026]];
    return sideView(points,p=>{
      p.fill(wine);
      p.layer([[-.65,.57],[-.38,.40],[.34,.38],[.53,.57],[.46,.25],[.32,.16],[-.50,.17]],'#853138');
      strip(p,-.51,.083,1.07,.051,brass);
      p.layer([[-.59,.47],[-.40,.35],[.35,.32],[.54,.44],[.51,.37],[.34,.26],[-.42,.28],[-.57,.39]],'#ce7757');
      disc(p,-.106,.819,.112,'#ebbe98');disc(p,-.15,.728,.123,cream);
      p.layer([[-.30,.85],[-.20,.99],[-.065,1.05],[.065,.975],[.106,.899],[-.092,.911]],'#b44142');
      strip(p,-.267,.847,.292,.047,cream);disc(p,.067,.954,.044,cream);disc(p,-.07,.808,.014,ink);
      strip(p,-.19,.52,.30,.045,cream);
    },.205);
  }
  function reindeer(){
    const points=[[-.48,.18],[-.35,.35],[-.34,.51],[-.50,.59],[-.31,.61],
      [-.16,.66],[.14,.63],[.21,.74],[.19,.86],[.10,.96],[.08,1.05],[.138,1.05],
      [.172,.965],[.224,.916],[.257,.943],[.257,1.062],[.312,1.062],[.329,.945],
      [.31,.863],[.38,.81],[.51,.77],[.50,.697],[.36,.68],[.308,.52],[.40,.36],
      [.46,.27],[.416,.226],[.318,.288],[.216,.40],[.07,.43],[-.14,.42],[-.209,.29],[-.38,.119]];
    return sideView(points,p=>{
      p.fill('#ac7756');
      p.layer([[-.34,.48],[-.24,.52],[.15,.52],[.31,.66],[.35,.60],[.27,.49],[.16,.43],[-.18,.42]],'#e4bc90');
      strip(p,.197,.62,.12,.052,wine);
      disc(p,.344,.763,.023,ink);disc(p,.477,.746,.032,'#b04f4a');
      for(const x of [-.27,-.16,-.055,.05])disc(p,x,.577,.026,cream);
    },.075);
  }
  return {card,house,fir,christmasTree,present,lamp,fence,drift,figure,santa,reindeer,
    crease:(child)=>hinge(child,{flat:Math.PI/2-.018})};
}
