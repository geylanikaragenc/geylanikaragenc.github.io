/* A decorative lunar journey for the in-page return-to-top link. */
(() => {
  const link=document.getElementById('top-rocket'), scene=document.getElementById('rocket-scene');
  const top=document.getElementById('top');
  if (!link || !scene || !top) return;
  const bar=document.getElementById('bar'), status=document.getElementById('rocket-message');
  const moon=scene.querySelector('.rocket-moon'), ship=scene.querySelector('.rocket-flight'), flame=scene.querySelector('.rocket-fire');
  const astronaut=scene.querySelector('.rocket-astronaut'), flag=scene.querySelector('.rocket-flag'), flagText=flag.querySelector('text');
  const cabin=scene.querySelector('.rocket-cabin-light');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'), root=document.documentElement;
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n)), mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t), between=(x,a,b)=>ease(clamp((x-a)/(b-a)));
  const RATIO=49/128, BASE=25, HIT=44;
  let frame=0, queued=0, timeline=0, focused=false, phase='', latest, lastProgress=0;
  const reduced=()=>motion.matches||root.classList.contains('az');
  const english=()=>root.lang.toLowerCase().startsWith('en');
  const phrase=()=>english()?'Back at the top':'Başa döndün';
  const jump=y=>window.scrollTo({top:y,behavior:'instant'});
  const cue=id=>document.dispatchEvent(new CustomEvent('gk:audio-cue',{detail:{id}}));
  function localize(){
    link.setAttribute('aria-label',english()?'Fly back to the top':'Roketle başa dön');
    flagText.textContent=phrase();
  }
  localize();
  function modeChanged(){
    localize();
    if(timeline&&reduced())finish(true);
    else queue();
  }
  new MutationObserver(modeChanged).observe(root,{attributes:true,attributeFilter:['lang','class']});
  motion.addEventListener?.('change',modeChanged);
  function setPhase(value){
    if(phase===value)return;
    phase=value;scene.dataset.phase=value;link.dataset.rocketPhase=value;
  }
  function geometry(){
    const w=scene.clientWidth,h=scene.clientHeight;
    const header=bar?.getBoundingClientRect()||{bottom:0};
    const safeLeft=Number.parseFloat(getComputedStyle(link).getPropertyValue('--rocket-safe-left'))||0;
    const narrow=w<640,home=narrow?.60:.67;
    const small=narrow?53:62;
    const dx=Math.min(w-HIT/2-2,safeLeft+(narrow?35:42));
    const moonX=dx,moonY=Math.max(0,header.bottom)+(narrow?59:68);
    const dy=moonY-small*RATIO-BASE*home+3;
    const cap=Math.min(w*.72,h*.54,410), cy=clamp(h*.51,header.bottom+cap*.27,h-cap*.40);
    const size=Math.max(.46,cap/410*1.38);
    const flagScale=clamp(cap/410*.884,.70,1.08);
    return {w,h,dx,dy,moonX,moonY,small,cap,cy,cx:w*.5,size,flagScale,home,fx:Math.max(Number.parseFloat(getComputedStyle(link).getPropertyValue('--rocket-safe-left'))||0,3)+HIT/2,fy:h-Math.max(Number.parseFloat(getComputedStyle(link).getPropertyValue('--rocket-safe-bottom'))||0,8)-HIT/2};
  }
  function progress(){
    const page=document.scrollingElement||root;
    return clamp(scrollY/Math.max(1,page.scrollHeight-page.clientHeight));
  }
  function point(node,x,y,s,w,h,angle=0,facing=1){
    node.style.transform='translate3d('+(x-w/2)+'px,'+(y-h/2)+'px,0) rotate('+angle+'deg) scale('+(s*facing)+','+s+')';
  }
  function paintMoon(x,y,size,alpha){point(moon,x,y,size/128,128,128);moon.style.opacity=alpha;}
  function paintShip(x,y,scale,angle,burn,depth,time,hit=false){
    latest={x,y,scale,angle};
    point(ship,x,y,scale,64,64,angle);
    ship.dataset.depth=depth;
    flame.style.opacity=burn;
    flame.style.transform='scaleY('+(.57+burn*(.65+.15*Math.sin(time*.09)))+')';
    if(hit)link.style.transform='translate3d('+(x-HIT/2)+'px,'+(y-HIT/2)+'px,0)';
  }
  function charactersHidden(){astronaut.style.opacity=flag.style.opacity=cabin.style.opacity=0;astronaut.dataset.walk='false';}
  function park(){
    queued=0;
    if(timeline)return;
    const g=geometry(), p=progress();
    lastProgress=p;
    const t=reduced()?(p>.003?1:0):ease(p);
    setPhase(p<.002?'home':p>.996?'poised':'drift');
    paintMoon(g.moonX,g.moonY,g.small*(1-.55*t),.95*Math.pow(1-t,1.6));
    paintShip(mix(g.dx,g.fx,t),mix(g.dy-2,g.fy,t),mix(g.home,.62,t),8*Math.sin(t*Math.PI),0,'front',0,true);
    charactersHidden();
  }
  function queue(){if(!timeline&&!queued)queued=requestAnimationFrame(park);}
  function focusTop(){if(!top.hasAttribute('tabindex'))top.setAttribute('tabindex','-1');top.focus({preventScroll:true});}
  function finish(goTop,announce=true){
    cancelAnimationFrame(frame);frame=0;timeline=0;
    link.removeAttribute('data-flight');
    if(goTop)jump(0);
    park();
    if(goTop&&announce&&status)status.textContent=phrase();
    if(goTop&&focused)focusTop();
    focused=false;
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  if(window.ResizeObserver&&bar)new ResizeObserver(queue).observe(bar);
  for(const type of ['wheel','touchmove'])window.addEventListener(type,()=>{if(timeline)finish(false,false);},{passive:true});
  window.addEventListener('keydown',e=>{
    if(timeline&&e.key==='Escape'){e.preventDefault();finish(true);}
    else if(timeline&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))finish(false,false);
  });

  // Motion is simply illustrated coordinates; signs alone choose the in-front/back stack.
  const arc=[
    [0,-1.52,.57,53,1.10,'front'],[.16,-.70,.16,63,1.22,'front'],
    [.35,.98,-.34,77,1.20,'front'],[.49,1.55,-.04,136,.99,'back'],
    [.61,.76,.27,-111,.82,'back'],[.72,-.76,.07,-87,.78,'back'],
    [.83,-1.37,-.41,-30,.92,'front'],[.92,-.78,-1.03,32,1.02,'front'],
    [1,.14,-1.51,13,1,'front']
  ];
  const cubic=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  function arcAt(t){
    let i=0;while(i<arc.length-2&&t>=arc[i+1][0])i++;
    const a=arc[Math.max(0,i-1)],b=arc[i],c=arc[i+1],d=arc[Math.min(arc.length-1,i+2)],u=clamp((t-b[0])/(c[0]-b[0]));
    return {x:cubic(a[1],b[1],c[1],d[1],u),y:cubic(a[2],b[2],c[2],d[2],u),tilt:b[3]+(((c[3]-b[3]+540)%360)-180)*ease(u),s:mix(b[4],c[4],ease(u)),depth:b[5]};
  }
  function paintCrew(g,t,r,seat,stages){
    const {touch,flagOn,flagDone,reboard,boardDone}=stages;
    const u=between(t,touch,flagOn), back=between(t,reboard,boardDone);
    const feetX=mix(g.cx+r*.09,g.cx+r*.36,u*(1-back)), offset=feetX-g.cx;
    const ground=g.cy-Math.sqrt(Math.max(0,r*r-offset*offset));
    const feetY=mix(seat+g.size*20,ground,u*(1-back));
    const crewScale=clamp(g.size*.56,.37,.80);
    astronaut.style.opacity=(u>0&&back<1)?Math.min(1,u*5,(1-back)*5):0;
    astronaut.dataset.walk=String((u>.15&&u<.98)||(back>.05&&back<.92));
    point(astronaut,feetX,feetY-crewScale*35,crewScale,54,74,back>0?3:-3,back>0?-1:1);
    const rise=between(t,flagOn,flagDone);
    paintFlag(g.cx,g.cy,r,g.flagScale,rise,rise);
    cabin.style.opacity=.80*Math.max(Math.sin(Math.PI*u),Math.sin(Math.PI*back));
    point(cabin,g.cx+g.size*16,seat+g.size*10,g.size,10,10);
  }
  function paintFlag(cx,cy,r,scale,rise,alpha){
    const dx=r*.45,gy=cy-Math.sqrt(r*r-dx*dx);
    flag.style.opacity=alpha;
    flag.style.setProperty('--rocket-cloth',String(Math.max(.01,rise)));
    point(flag,cx+dx+scale*64,gy-scale*40+((1-rise)*12),scale,152,82,-2);
  }
  link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(timeline){finish(true);return;}
    focused=e.detail===0;
    if(status)status.textContent='';
    if(reduced()){finish(true);return;}
    cancelAnimationFrame(queued);park();
    const before=latest, scrollStart=scrollY, oldProgress=lastProgress;
    const start=performance.now();timeline=start||1;
    link.dataset.flight='';setPhase('ignite');cue('launch');
    const stages={ignite:265,launch:870,orbit:2500,touch:2990,flagOn:3580,flagDone:3990,reboard:4510,boardDone:5010,returnFlight:5770,done:6230};
    const {ignite,launch,orbit,touch,boardDone,returnFlight,done}=stages;
    let spoken=false,landed=false,g=geometry();
    function advance(now){
      if(!timeline)return;
      if(g.w!==scene.clientWidth||g.h!==scene.clientHeight)g=geometry();
      const t=now-start,r=g.cap*RATIO,seat=g.cy-r-BASE*g.size+2;
      const moonFromX=g.w*.89,moonFromY=g.h*.85;
      if(t<=touch&&scrollStart>0)jump(scrollStart*(1-between(t,125,touch)));
      if(t<ignite){
        const u=between(t,0,ignite);
        paintMoon(g.moonX,g.moonY,g.small,(1-u)*.95*Math.pow(1-ease(oldProgress),1.6));
        paintShip(before.x,before.y-10*u,before.scale,-8*u,mix(.4,1,u),'front',t);
      }else if(t<launch){
        setPhase('launch');
        const u=between(t,ignite,launch),m=g.cap*mix(.10,.58,u),rx=moonFromX+(g.cx-moonFromX)*u*.65,ry=moonFromY+(g.cy-moonFromY)*u*.64;
        paintMoon(rx,ry,m,clamp(u*1.25));
        paintShip(mix(before.x,rx+arc[0][1]*m*RATIO,u),mix(before.y-10,ry+arc[0][2]*m*RATIO,u)-Math.sin(Math.PI*u)*g.h*.06,mix(before.scale,g.size*.58*arc[0][4],u),mix(-8,arc[0][3],u),1,'front',t);
      }else if(t<orbit){
        setPhase('orbit');
        const u=clamp((t-launch)/(orbit-launch)), a=arcAt(u), growth=ease(u);
        const m=g.cap*mix(.58,1,growth), cx=mix(mix(moonFromX,g.cx,.65),g.cx,growth),cy=mix(mix(moonFromY,g.cy,.64),g.cy,growth);
        const rr=m*RATIO,scale=g.size*(m/g.cap)*a.s;
        const rad=a.tilt*Math.PI/180;
        const margin=Math.max(32,45*Math.abs(Math.sin(rad))+25*Math.abs(Math.cos(rad)))*scale+4;
        const x=clamp(cx+a.x*rr,margin,g.w-margin);
        paintMoon(cx,cy,m,1);paintShip(x,cy+a.y*rr,scale,a.tilt,.87,a.depth,t);
      }else if(t<touch){
        setPhase('landing');
        const u=between(t,orbit,touch),a=arc[arc.length-1];
        paintMoon(g.cx,g.cy,g.cap,1);paintShip(mix(g.cx+a[1]*r,g.cx,u),mix(g.cy+a[2]*r,seat,u),g.size,mix(a[3],0,u),.84*(1-u),'front',t);
      }else if(t<boardDone){
        setPhase(t<stages.flagOn?'disembark':t<stages.flagDone?'plant':t<stages.reboard?'flagged':'reboard');
        if(!landed){landed=true;cue('land');}
        if(!spoken&&t>=stages.flagDone){spoken=true;if(status)status.textContent=phrase();}
        paintMoon(g.cx,g.cy,g.cap,1);paintShip(g.cx,seat,g.size,0,0,'front',t);paintCrew(g,t,r,seat,stages);
      }else if(t<returnFlight){
        setPhase('return');
        const u=between(t,boardDone,returnFlight);
        astronaut.style.opacity=cabin.style.opacity=0;
        const cx=mix(g.cx,g.moonX,u),cy=mix(g.cy,g.moonY,u),size=mix(g.cap,g.small,u);
        paintMoon(cx,cy,size,mix(1,.95,u));
        paintFlag(cx,cy,size*RATIO,g.flagScale*size/g.cap,1,1-clamp(u*2.5));
        paintShip(mix(g.cx,g.dx,u),mix(seat,g.dy-18,u)-Math.sin(Math.PI*u)*Math.min(74,g.h*.12),mix(g.size,g.home,u),-39*Math.sin(Math.PI*u),.78*Math.sin(Math.PI*u),'front',t);
      }else{
        setPhase('docking');
        const u=between(t,returnFlight,done);
        paintMoon(g.moonX,g.moonY,g.small,.95);paintShip(g.dx,mix(g.dy-18,g.dy-2,u),g.home,0,0,'front',t);charactersHidden();
      }
      if(t<done)frame=requestAnimationFrame(advance);else finish(true,!spoken);
    }
    frame=requestAnimationFrame(advance);
  });
  scene.hidden=false;
  link.dataset.rocketReady='';
  park();
})();
