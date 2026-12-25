export function makeScreenSnow(canvas, reducedMotion) {
  const context=canvas.getContext('2d');
  let flakes=[],width=0,height=0,frame=0,previous=0,active=false;

  function resize(){
    const ratio=Math.min(devicePixelRatio||1,1.6);
    width=innerWidth;height=innerHeight;
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    context.setTransform(ratio,0,0,ratio,0,0);
    const count=reducedMotion.matches?65:Math.min(230,Math.max(100,Math.round(width*height/7500)));
    flakes=Array.from({length:count},()=>({
      x:Math.random()*width,y:Math.random()*height,
      radius:.7+Math.random()*1.75,speed:24+Math.random()*52,
      sway:Math.random()*6.28,alpha:.32+Math.random()*.54
    }));
    draw(0);
  }

  function draw(delta){
    context.clearRect(0,0,width,height);
    context.fillStyle='#fff';
    for(const flake of flakes){
      if(delta){
        flake.y+=flake.speed*delta;
        flake.x+=Math.sin(flake.sway+flake.y*.012)*delta*11;
        if(flake.y>height+4){flake.y=-4;flake.x=Math.random()*width;}
        if(flake.x<0)flake.x=width;
        if(flake.x>width)flake.x=0;
      }
      context.globalAlpha=flake.alpha;
      context.beginPath();context.arc(flake.x,flake.y,flake.radius,0,Math.PI*2);context.fill();
    }
    context.globalAlpha=1;
  }

  function tick(time){
    if(!active)return;
    draw(previous?Math.min(.05,(time-previous)/1000):0);previous=time;
    frame=requestAnimationFrame(tick);
  }
  addEventListener('resize',()=>{if(active)resize();});
  return {
    start(){
      if(active)return;
      active=true;canvas.hidden=false;resize();previous=0;
      if(!reducedMotion.matches)frame=requestAnimationFrame(tick);
    },
    stop(){
      active=false;cancelAnimationFrame(frame);previous=0;
      context.clearRect(0,0,width,height);canvas.hidden=true;
    }
  };
}
