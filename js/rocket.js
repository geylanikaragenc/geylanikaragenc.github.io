/* Decorative Moon flight. The moving link is separate from the pointer-transparent scene. */
(() => {
  const link=document.getElementById('top-rocket'), scene=document.getElementById('rocket-scene'), top=document.getElementById('top');
  if (!link || !scene || !top) return;
  const moon=scene.querySelector('.rocket-moon'),ship=scene.querySelector('.rocket-flight'),flame=scene.querySelector('.rocket-fire'),nav=document.getElementById('bar');
  if (!moon || !ship || !flame) return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x)), ease=t=>t*t*(3-2*t), mix=(a,b,t)=>a+(b-a)*t;
  const M=49/128,  BASE=25, homeShip=.64, cornerShip=.88, landingShip=1.35;
  let frame=0, ambientFrame=0, active=false, phase='', latest=null;
  const jump=y=>window.scrollTo({top:y,behavior:'instant'});
  const cue=id=>document.dispatchEvent(new CustomEvent('gk:audio-cue',{detail:{id}}));
  const position=()=>window.scrollY;
  function label(){link.setAttribute('aria-label',document.documentElement.lang.startsWith('en')?'Fly back to the top':'Roketle başa dön');}
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function setPhase(value){if(phase!==value){scene.dataset.phase=value;link.dataset.rocketPhase=value;phase=value;}}
  function focusTop(){if(!top.hasAttribute('tabindex'))top.setAttribute('tabindex','-1');top.focus({preventScroll:true});}
  function geometry() {
    const w=scene.clientWidth,h=scene.clientHeight;
    const cs=getComputedStyle(link);
    const safe=name=>Number.parseFloat(cs.getPropertyValue(name))||0;
    const left=safe('--rocket-safe-left'),right=safe('--rocket-safe-right'),bottom=safe('--rocket-safe-bottom'),upper=safe('--rocket-safe-top');
    const small=Math.max(58,Math.min(86,Math.min(w,h)*.103));
    const big=Math.max(h<390?108:143,Math.min(244,Math.min(w,h)*.43));
    const nx=Math.max(12,left+8)+small*.5;
    const navFloor=Math.max(nav?.getBoundingClientRect().bottom||0,upper);
    const ny=navFloor+Math.max(11,upper+4)+small*M+(27+BASE)*homeShip;
    return {w,h,small,big,nx,ny,navFloor,cx:w*.5,cy:h*.5,fx:w-Math.max(15,right+8)-25,fy:h-Math.max(15,bottom+8)-25};
  }
  function placeMoon(x,y,size,opacity) {
    moon.style.opacity=String(opacity);
    moon.style.transform='translate3d('+(x-64)+'px,'+(y-64)+'px,0) scale('+(size/128)+')';
  }
  function placeShip(x,y,size,angle,burn,depth,elapsed) {
    latest={x,y,size,angle};
    ship.dataset.depth=depth;
    ship.style.transform='translate3d('+(x-32)+'px,'+(y-32)+'px,0) rotate('+angle+'deg) scale('+size+')';
    flame.style.opacity=String(burn);
    flame.style.transform='scaleY('+(.53+burn*(.66+.14*Math.sin(elapsed*.095)))+')';
    link.style.transform='translate3d('+(x-25)+'px,'+(y-25)+'px,0)';
  }
  function ambient(){
    ambientFrame=0;
    if(active)return;
    const g=geometry(), area=document.scrollingElement||document.documentElement;
    const progress=clamp(position()/Math.max(1,area.scrollHeight-area.clientHeight));
    const t=motion.matches?(progress>.007?1:0):progress;
    const landedY=g.ny-g.small*M-BASE*homeShip+1;
    const luneAlpha=Math.pow(1-t,1.55)*.90;
    setPhase(t===0?'home':t>=.996?'poised':'drift');
    placeMoon(g.nx,g.ny,g.small*(1-.84*t),t>=.996?0:luneAlpha);
    placeShip(mix(g.nx,g.fx,t),mix(landedY,g.fy,t),mix(homeShip,cornerShip,t),14*Math.sin(t*Math.PI),0,'front',0);
  }
  function queueAmbient(){if(!active&&!ambientFrame)ambientFrame=requestAnimationFrame(ambient);}
  function end(goTop, keyboard) {
    cancelAnimationFrame(frame); frame=0; active=false;
    link.removeAttribute('data-flight');
    if(goTop)jump(0);
    ambient();
    if(goTop&&keyboard)focusTop();
  }
  window.addEventListener('scroll',queueAmbient,{passive:true});
  window.addEventListener('resize',queueAmbient,{passive:true});
  if(nav&&window.ResizeObserver)new ResizeObserver(queueAmbient).observe(nav);
  if(motion.addEventListener)motion.addEventListener('change',()=>active?end(true,document.activeElement===link):queueAmbient());
  ['wheel','touchmove'].forEach(type=>window.addEventListener(type,()=>{if(active)end(false,false);},{passive:true}));
  window.addEventListener('keydown',e=>{
    const interrupt=['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '];
    if(active&&interrupt.includes(e.key))end(false,false);
  });

  /*
    Projected orbit. The back layer passes through the disk in projection:
    the Moon is drawn over the ship and its flame, with clear entry and exit.
    A second diagonal in front makes the depth change visible.
  */
  const route=[
    [0,-1.54,.42,63,1.02,'front'],
    [.105,-.60,.05,65,1.34,'front'],
    [.22,.63,-.57,58,1.54,'front'],
    [.335,1.54,-.39,109,1.09,'back'],
    [.43,.85,.10,-120,.79,'back'],
    [.53,-.27,.37,-104,.69,'back'],
    [.645,-1.55,.14,-63,.84,'front'],
    [.755,-.76,-.08,58,1.16,'front'],
    [.86,.47,-.58,57,1.43,'front'],
    [.93,.98,-1.12,-21,1.30,'front'],
    [1,.25,-1.77,-12,1.25,'front']
  ];
  const interpolate=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  function sample(t){
    let i=0;while(i<route.length-2&&t>=route[i+1][0])i++;
    const a=route[Math.max(0,i-1)],b=route[i],c=route[i+1],d=route[Math.min(route.length-1,i+2)];
    const q=clamp((t-b[0])/(c[0]-b[0]));
    const angle=((c[3]-b[3]+540)%360)-180;
    return {dx:interpolate(a[1],b[1],c[1],d[1],q),dy:interpolate(a[2],b[2],c[2],d[2],q),angle:b[3]+angle*ease(q),size:mix(b[4],c[4],ease(q)),depth:q>=1?c[5]:b[5]};
  }

  link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(active)return;
    const keyboard=e.detail===0;
    if(motion.matches){end(true,keyboard);return;}
    ambient();
    const from=latest, initial=position(), start=performance.now();
    const g=geometry(), arcRadius=g.big*M;
    const seat=g.cy-arcRadius-BASE*landingShip+1;
    const approachX=g.cx+.25*arcRadius, approachY=g.cy-1.77*arcRadius;
    const ignite=255, launch=785, orbit=2550, touch=3100, hold=3570, done=4480;
    const progress=clamp(initial/Math.max(1,(document.scrollingElement||document.documentElement).scrollHeight-g.h));
    const startMoon=g.small*(1-.84*progress),startAlpha=Math.pow(1-progress,1.55)*.90;
    active=true;link.dataset.flight='';setPhase('ignite');cue('launch');
    let sounded=false;
    function step(now) {
      if(!active)return;
      const t=now-start;
      if(t<=orbit)jump(initial*(1-ease(clamp((t-120)/(orbit-120)))));
      else if(position()!==0)jump(0);
      if(t<ignite){
        const u=ease(clamp(t/ignite));
        placeMoon(g.nx,g.ny,startMoon,startAlpha*(1-u));
        placeShip(from.x,from.y-13*u,mix(from.size,1.03,u),mix(from.angle,-15,u),mix(.5,1,u),'front',t);
      } else if(t<launch){
        setPhase('launch');
        const u=ease(clamp((t-ignite)/(launch-ignite)));
        const first=route[0];
        const radius=g.big*M*.54;
        const ex=g.cx+first[1]*radius,ey=g.cy+first[2]*radius;
        placeMoon(g.cx,g.cy,mix(.19,.54,u)*g.big,ease(clamp((u-.08)/.92))*.76);
        placeShip(mix(from.x,ex,u)+Math.sin(u*Math.PI)*Math.min(g.w*.16,80),mix(from.y-13,ey,u)-Math.sin(u*Math.PI)*Math.min(g.h*.16,96),mix(1.03,first[4],u),mix(-15,first[3],u),1,'front',t);
      } else if(t<orbit){
        setPhase('orbit');
        const u=clamp((t-launch)/(orbit-launch)), state=sample(u);
        const size=g.big*mix(.54,1,ease(u)), radius=size*M;
        placeMoon(g.cx,g.cy,size,mix(.76,1,ease(clamp(u/.28))));
        placeShip(g.cx+state.dx*radius,g.cy+state.dy*radius,state.size,state.angle,.90,state.depth,t);
      } else if(t<touch) {
        setPhase('landing');
        const u=ease(clamp((t-orbit)/(touch-orbit)));
        placeMoon(g.cx,g.cy,g.big,1);
        placeShip(mix(approachX,g.cx,u),mix(approachY,seat,u),mix(1.25,landingShip,u),mix(-12,0,u),(.9*(1-u)),'front',t);
      } else if(t<hold){
        setPhase('landed');
        placeMoon(g.cx,g.cy,g.big,1);
        placeShip(g.cx,seat,landingShip,0,0,'front',t);
      } else {
        setPhase('return');
        const u=ease(clamp((t-hold)/(done-hold)));
        const xx=mix(g.cx,g.nx,u),yy=mix(g.cy,g.ny,u),size=mix(g.big,g.small,u),ss=mix(landingShip,homeShip,u);
        placeMoon(xx,yy,size,mix(1,.90,u));
        placeShip(xx,yy-size*M-BASE*ss+1,ss,0,0,'front',t);
      }
      if(t>=touch&&!sounded){sounded=true;cue('land');}
      if(t<done)frame=requestAnimationFrame(step);else end(true,keyboard);
    }
    frame=requestAnimationFrame(step);
  });
  scene.hidden=false;
  link.dataset.rocketReady='';
  ambient();
})();
