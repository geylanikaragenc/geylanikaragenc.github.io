/* A progressive enhancement: real nav links and the existing Settings button remain. */
(() => {
  const nav=document.querySelector('.helm-nav'),bar=document.getElementById('bar');
  if(!nav||!bar)return;
  const ends=[...nav.querySelectorAll('[data-helm-end]')],pref=matchMedia('(prefers-reduced-motion: reduce)');
  const forced=matchMedia('(forced-colors: active)'),base=[225,315,45,135],dest={about:'hakkimda',tablet:'tablet',phone:'cp-screen',settings:'site-settings'};
  if(ends.length!==4)return;
  let angle=0,seq=0,internal=false,illuminated=null,pulseFrame=0,rotationFrame=0,arrivalFrame=0,release=0,returnTimer=0,beamEndAt=0,ownHash=null;
  const ease=t=>1-Math.pow(1-t,3),clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const n=(tag,attrs)=>{
    const out=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value]of Object.entries(attrs||{}))out.setAttribute(key,value);
    return out;
  };
  const projector=n('svg',{class:'helm-projector','aria-hidden':'true',focusable:'false',hidden:''});
  const fan=n('path',{class:'helm-fan'}),rays=n('path',{class:'helm-rays'}),spot=n('ellipse',{class:'helm-spot'});
  projector.append(fan,rays,spot);document.body.append(projector);
  const isQuiet=()=>pref.matches||forced.matches;
  function orient(value){
    angle=value;
    nav.style.setProperty('--helm-turn',angle+'deg');
    const radius=(nav.clientWidth<200?81:92),yr=31;
    ends.forEach((end,i)=>{
      const r=(base[i]+angle)*Math.PI/180;
      end.style.setProperty('--helm-x',Math.round(Math.cos(r)*radius*10)/10+'px');
      end.style.setProperty('--helm-y',Math.round(Math.sin(r)*yr*10)/10+'px');
    });
  }
  orient(0);
  function clear(){
    cancelAnimationFrame(rotationFrame);cancelAnimationFrame(pulseFrame);cancelAnimationFrame(arrivalFrame);clearTimeout(release);clearTimeout(returnTimer);beamEndAt=0;
    projector.setAttribute('hidden','');
    illuminated?.classList.remove('helm-arrival');illuminated=null;
  }
  function project(end,destination,id,untilArrival=false){
    const started=performance.now();
    projector.removeAttribute('hidden');
    function beam(now){
      if(id!==seq||isQuiet()){projector.setAttribute('hidden','');return;}
      const endAt=untilArrival?beamEndAt:started+910;
      const stage=clamp((now-started)/480,0,1),start=end.getBoundingClientRect();
      const rect=destination.getBoundingClientRect();
      const ox=start.left+start.width*.5,oy=start.bottom;
      const wx=document.documentElement.clientWidth,hy=innerHeight;
      const previewX=clamp(rect.width?rect.left+rect.width*.5:wx*(wx<650?.52:.6),18,wx-18);
      const previewY=clamp(rect.height?rect.top+Math.min(rect.height*.22,145):hy*.56,oy+24,hy-16);
      const spread=clamp(wx*.12,16,96);
      const width=spread*(.40+.60*ease(stage));
      const mx=previewX+(ox-previewX)*.08,my=previewY;
      projector.style.opacity=String(clamp(Math.min(stage*4,endAt?(endAt-now)/270:1),0,1));
      fan.setAttribute('d',`M${ox} ${oy}L${mx-width} ${my}Q${mx} ${my+13} ${mx+width} ${my}Z`);
      rays.setAttribute('d',`M${ox} ${oy}L${mx-width*.74} ${my} M${ox} ${oy}L${mx} ${my} M${ox} ${oy}L${mx+width*.74} ${my}`);
      spot.setAttribute('cx',mx);spot.setAttribute('cy',my);spot.setAttribute('rx',width);spot.setAttribute('ry',9);
      if(!endAt||now<endAt)pulseFrame=requestAnimationFrame(beam);else projector.setAttribute('hidden','');
    }
    pulseFrame=requestAnimationFrame(beam);
  }
  function mark(target){
    illuminated?.classList.remove('helm-arrival');
    illuminated=target;target.classList.add('helm-arrival');
    release=setTimeout(()=>{target.classList.remove('helm-arrival');if(illuminated===target)illuminated=null;},850);
  }
  function routeKey(){
    const h=location.hash.slice(1);
    if(h==='hakkimda')return 'about';
    if(h==='cp-screen'||h==='iletisim')return 'phone';
    if(/^(?:tablet|araclar|yetenekler|projeler|egitim|blog|oyunlar)(?:\/|$)|^yazi-|^utility-|^(?:basarim|ayarlar|codlab-lite)$/.test(h))return 'tablet';
    return '';
  }
  function setCurrent(){
    const current=routeKey(),settings=document.getElementById(dest.settings)?.open;
    ends.forEach(end=>{
      if(end.dataset.helmEnd===current)end.setAttribute('aria-current','location');
      else end.removeAttribute('aria-current');
      end.toggleAttribute('data-helm-selected',end.dataset.helmEnd===(settings?'settings':current));
    });
  }
  function syncLocation(){
    if(ownHash===location.hash){ownHash=null;setCurrent();return;}
    ownHash=null;++seq;clear();delete nav.dataset.helmReturning;orient(0);setCurrent();
  }
  function returnHome(id){
    const from=((angle+180)%360+360)%360-180,t0=performance.now();
    if(isQuiet()||Math.abs(from)<.001){orient(0);return;}
    nav.dataset.helmReturning='';
    const step=now=>{
      if(id!==seq){delete nav.dataset.helmReturning;return;}
      const p=clamp((now-t0)/510,0,1);
      if(p===1||isQuiet()){orient(0);delete nav.dataset.helmReturning;return;}
      orient(from*(1-ease(p)));rotationFrame=requestAnimationFrame(step);
    };
    rotationFrame=requestAnimationFrame(step);
  }
  function waitForArrival(destination,top,id){
    const started=performance.now();
    let stable=0;
    const watch=now=>{
      if(id!==seq)return;
      if(isQuiet()){projector.setAttribute('hidden','');orient(0);return;}
      const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
      const close=Math.abs(window.scrollY-Math.min(max,top))<=8||
        Math.abs(destination.getBoundingClientRect().top-bar.offsetHeight-10)<=12;
      stable=close?stable+1:0;
      if(stable>=2||now-started>1200){
        mark(destination);
        beamEndAt=now+270;
        returnTimer=setTimeout(()=>returnHome(id),275);
      }else arrivalFrame=requestAnimationFrame(watch);
    };
    arrivalFrame=requestAnimationFrame(watch);
  }
  function follow(end,key,destination,id){
    if(key==='settings'){
      const launch=()=>{
        if(seq!==id)return;
        internal=true;
        try{end.click();}finally{internal=false;}
        if(destination.open)mark(destination);
      };
      if(isQuiet())requestAnimationFrame(launch);
      else {project(end,destination,id);release=setTimeout(launch,430);}
      return;
    }
    const hash=end.getAttribute('href');
    if(location.hash!==hash){ownHash=hash;location.hash=hash;}
    const stop=()=>{
      if(seq!==id)return;
      const top=Math.max(0,window.scrollY+destination.getBoundingClientRect().top-bar.offsetHeight-10);
      window.scrollTo({top,behavior:isQuiet()?'instant':'smooth'});
      if(!destination.hasAttribute('tabindex'))destination.setAttribute('tabindex','-1');
      destination.focus({preventScroll:true});
      if(isQuiet())orient(0);else waitForArrival(destination,top,id);
    };
    requestAnimationFrame(stop);
    setCurrent();
    if(!isQuiet())project(end,destination,id,true);
  }
  nav.addEventListener('click',event=>{
    const end=event.target.closest('[data-helm-end]');
    if(!end||internal||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const key=end.dataset.helmEnd,destination=document.getElementById(dest[key]),index=ends.indexOf(end);
    if(!destination||index<0)return;
    event.preventDefault();event.stopImmediatePropagation();
    clear();delete nav.dataset.helmReturning;const id=++seq;
    const target=((135-base[index])%360+360)%360;
    let delta=((target-angle)%360+360)%360;
    if(delta<.001)delta=360;
    const start=angle,t0=performance.now();
    ends.forEach(item=>item.toggleAttribute('data-helm-selected',item===end));
    if(isQuiet()){orient(target);follow(end,key,destination,id);return;}
    function rotate(now){
      if(id!==seq)return;
      const progress=clamp((now-t0)/490,0,1);
      if(isQuiet()||progress===1){orient(target);follow(end,key,destination,id);return;}
      orient(start+delta*ease(progress));
      rotationFrame=requestAnimationFrame(rotate);
    }
    rotationFrame=requestAnimationFrame(rotate);
  },true);
  window.addEventListener('resize',()=>orient(angle),{passive:true});
  window.addEventListener('hashchange',syncLocation);
  window.addEventListener('pageshow',event=>{if(event.persisted)syncLocation();});
  document.getElementById(dest.settings)?.addEventListener('close',syncLocation);
  setCurrent();
  const syncLang=()=>nav.setAttribute('aria-label',document.documentElement.lang.startsWith('en')?'Sections':'Bölümler');
  syncLang();new MutationObserver(syncLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
