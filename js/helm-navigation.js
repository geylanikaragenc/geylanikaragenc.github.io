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
  const opticalTarget={about:document.querySelector('.ab-q circle[stroke="url(#ab-halka)"]'),
    tablet:document.getElementById('tablet-dev'),phone:document.querySelector('.cphone')};
  const crown=nav.querySelector('.helm-rotor');
  const projector=n('svg',{class:'helm-projector','aria-hidden':'true',focusable:'false',hidden:''});
  const fan=n('path',{class:'helm-fan'}),rays=n('path',{class:'helm-rays'});
  const frame=n('rect',{class:'helm-spot',rx:'18'}),lens=n('ellipse',{class:'helm-spot helm-lens'});
  projector.append(fan,rays,frame,lens);document.body.append(projector);
  const isQuiet=()=>pref.matches||forced.matches;
  function orient(value){
    angle=value;
    nav.style.setProperty('--helm-turn',angle+'deg');
    const compact=nav.clientWidth<150,radius=compact?66:72,yr=compact?36:37;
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
  // The far plane is fixed by the target itself, not by a viewport guess.
  function plane(key){
    const w=document.documentElement.clientWidth,h=innerHeight;
    if(key==='settings'){
      const tw=Math.min(212,w*.27),th=Math.min(210,h*.37);
      return {left:w-tw-12,right:w-12,top:(h-th)/2,bottom:(h+th)/2};
    }
    const node=opticalTarget[key],r=node?.getBoundingClientRect();
    if(!r?.width||!r.height)return null;
    const pad=key==='about'?r.width*15/264:2;
    if(r.bottom+pad<=bar.getBoundingClientRect().bottom||r.top-pad>=h||r.right+pad<=0||r.left-pad>=w)return null;
    return {left:r.left-pad,right:r.right+pad,top:r.top-pad,bottom:r.bottom+pad};
  }
  function silhouette(points){
    const sorted=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    function trace(items){
      const side=[];
      for(const p of items){
        while(side.length>1){
          const a=side.at(-2),b=side.at(-1);
          if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
          side.pop();
        }
        side.push(p);
      }
      return side.slice(0,-1);
    }
    return [...trace(sorted),...trace(sorted.reverse())];
  }
  function project(key,id,untilArrival=false){
    const started=performance.now(),isLens=key==='about';
    projector.dataset.target=key;
    function beam(now){
      if(id!==seq||isQuiet()){projector.setAttribute('hidden','');return;}
      const endAt=untilArrival?beamEndAt:started+860;
      if(endAt&&now>=endAt){projector.setAttribute('hidden','');return;}
      const r=plane(key);
      if(!r){projector.setAttribute('hidden','');pulseFrame=requestAnimationFrame(beam);return;}
      projector.removeAttribute('hidden');
      const source=crown.getBoundingClientRect(),origin=[source.left+source.width/2,source.top+source.height/2];
      const {left:l,right:right,top:t,bottom:b}=r;
      const x=(l+right)/2,y=(t+b)/2,rx=(right-l)/2,ry=(b-t)/2;
      const points=isLens?Array.from({length:32},(_,i)=>[x+rx*Math.cos(i*Math.PI/16),y+ry*Math.sin(i*Math.PI/16)]):
        [[l,t],[right,t],[right,b],[l,b]];
      const boundary=silhouette([origin,...points]);
      const round=point=>point.map(v=>Math.round(v*10)/10).join(' ');
      fan.setAttribute('d','M'+boundary.map(round).join('L')+'Z');
      const strokes=isLens?points.filter((_,i)=>i%8===0):points;
      rays.setAttribute('d',strokes.map(point=>'M'+round(origin)+'L'+round(point)).join(' '));
      for(const [attr,value]of Object.entries({x:l,y:t,width:right-l,height:b-t}))frame.setAttribute(attr,value);
      for(const [attr,value]of Object.entries({cx:x,cy:y,rx,ry}))lens.setAttribute(attr,value);
      projector.style.opacity=String(clamp(Math.min((now-started)/115,endAt?(endAt-now)/220:1),0,1));
      pulseFrame=requestAnimationFrame(beam);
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
  function waitForArrival(destination,top,id,key){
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
        mark(key==='about'?document.querySelector('.ab-lens'):opticalTarget[key]);
        beamEndAt=now+390;
        returnTimer=setTimeout(()=>returnHome(id),395);
      }else arrivalFrame=requestAnimationFrame(watch);
    };
    arrivalFrame=requestAnimationFrame(watch);
  }
  function follow(end,key,destination,id){
    if(key==='settings'){
      const launch=()=>{
        if(seq!==id)return;
        if(!isQuiet())destination.dataset.helmEntry='';
        internal=true;
        try{end.click();}finally{internal=false;}
        if(destination.open)mark(destination);
        else delete destination.dataset.helmEntry;
      };
      if(isQuiet())requestAnimationFrame(launch);
      else {project(key,id);release=setTimeout(launch,430);}
      return;
    }
    const hash=end.getAttribute('href');
    if(location.hash!==hash){ownHash=hash;location.hash=hash;}
    const stop=()=>{
      if(seq!==id)return;
      const top=Math.max(0,window.scrollY+(opticalTarget[key]||destination).getBoundingClientRect().top-bar.offsetHeight-16);
      window.scrollTo({top,behavior:isQuiet()?'instant':'smooth'});
      if(!destination.hasAttribute('tabindex'))destination.setAttribute('tabindex','-1');
      destination.focus({preventScroll:true});
      if(isQuiet())orient(0);else waitForArrival(destination,top,id,key);
    };
    requestAnimationFrame(stop);
    setCurrent();
    if(!isQuiet())project(key,id,true);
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
    if(isQuiet()){orient(0);follow(end,key,destination,id);return;}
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
  document.getElementById(dest.settings)?.addEventListener('close',event=>{delete event.currentTarget.dataset.helmEntry;syncLocation();});
  setCurrent();
  const syncLang=()=>nav.setAttribute('aria-label',document.documentElement.lang.startsWith('en')?'Sections':'Bölümler');
  syncLang();new MutationObserver(syncLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
