/* The orbiting languages and the horizontal background use separate layers. */
(() => {
  'use strict';
  const atom=document.querySelector('[data-gk-atom]');
  if(!atom)return;
  const NS='http://www.w3.org/2000/svg';
  const used=new Set((window.SKILLS||[]).flatMap(cat=>cat.items.filter(item=>item.s==='used').map(item=>item.n.tr)));
  const languages=['Python','JavaScript','TypeScript','C','SQL','HTML','CSS']
    .filter(name=>used.has(name)||(['HTML','CSS'].includes(name)&&used.has('HTML + CSS')));
  if(!languages.length)return;
  const vocab=[
    ['IDS/IPS','IDS/IPS'],['Ağ güvenliği','Network security'],['Log analizi','Log analysis'],
    ['Güvenlik duvarı','Firewall'],['Paket analizi','Packet analysis'],['Kriptografi','Cryptography'],
    ['Oltalama tespiti','Phishing detection'],['Kimlik doğrulama','Authentication'],
    ['Wireshark','Wireshark'],['DNS','DNS'],['VPN','VPN'],['TLS','TLS'],['SOC','SOC'],['Erişim kontrolü','Access control']
  ];
  const orbits=[[-30,157,66,11000],[30,157,66,-14000],[88,138,84,17500]];
  const terms=[];const chips=[];const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve='IntersectionObserver'in window;
  const interval=1000/30;
  let frame=0,last=null,nextFrame=0,clock=0,inView=!canObserve,artWidth=atom.clientWidth;
  function node(name, attrs={}) {
    const n=document.createElementNS(NS,name);
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
    return n;
  }
  function pill(parent,label,unit,height){
    const group=node('g'),box=node('rect',{y:-height/2,height}),text=node('text',{x:0,y:height*.21});
    group.append(box,text);parent.append(group);
    const update=value=>{
      const width=Math.min(184,18+value.length*unit);
      box.setAttribute('x',-width/2);box.setAttribute('width',width);text.textContent=value;
      return width;
    };
    return {group,update,w:update(label)};
  }
  const langLayer=atom.querySelector('.gk-atom-languages'), termLayer=atom.querySelector('.gk-security-flow');
  languages.forEach((name,i)=>chips.push({...pill(langLayer,name,8.4,22),i,orbit:orbits[i%orbits.length]}));
  const usedTerms=new Set();
  const random=(a,b)=>a+Math.random()*(b-a);
  const lang=()=>document.documentElement.lang.startsWith('en')?1:0;
  function shuffle(t) {
    if(t.word!==undefined)usedTerms.delete(t.word);
    const available=vocab.map((_,i)=>i).filter(i=>!usedTerms.has(i)&&i!==t.word);
    t.word=available[Math.floor(Math.random()*available.length)];usedTerms.add(t.word);
    t.label.textContent=vocab[t.word][lang()];
    t.speed=random(17000,27500);
  }
  for(let i=0;i<7;i++){
    const label=document.createElement('span');
    label.className='gk-security-word';
    label.style.top=(8+i*14)+'%';
    termLayer.append(label);
    const t={label,phase:[.43,.78,.16,.51,.30,.66,.84][i]};
    shuffle(t);terms.push(t);
  }
  function transform(n,x,y){n.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');}
  function draw(dt) {
    const visible=[];
    for(const c of chips) {
      const [tilt,a,b,period]=c.orbit, rot=tilt*Math.PI/180;
      const t=Math.PI*2*(clock/period+c.i*.377+.03),x=a*Math.cos(t),y=b*Math.sin(t);
      const cx=210+x*Math.cos(rot)-y*Math.sin(rot),cy=190+x*Math.sin(rot)+y*Math.cos(rot);
      transform(c.group,cx,cy);
      const overlap=visible.some(o=>Math.abs(o.x-cx)<(o.w+c.w)/2+5&&Math.abs(o.y-cy)<25);
      const core=Math.abs(cx-210)<46+c.w/2 && Math.abs(cy-190)<30;
      c.group.classList.toggle('near-label',overlap||core);
      if(!overlap&&!core)visible.push({x:cx,y:cy,w:c.w});
    }
    for(const t of terms) {
      t.phase+=dt/t.speed;
      if(t.phase>=1){t.phase%=1;shuffle(t);}
      const x=artWidth+10-t.phase*(artWidth+200);
      t.label.style.transform='translate3d('+x.toFixed(2)+'px,0,0)';
      t.label.style.opacity=(.48*Math.min(1,t.phase*8,(1-t.phase)*8)).toFixed(2);
    }
  }
  function tick(now) {
    // Slow decorative motion doesn't need a DOM/style write on every display refresh.
    if(last===null||now+1>=nextFrame){
      const dt=last===null?0:Math.min(80,now-last);
      nextFrame=last===null||now-nextFrame>interval?now+interval:nextFrame+interval;
      last=now;clock+=dt;draw(dt);
    }
    frame=requestAnimationFrame(tick);
  }
  function update() {
    const active=inView&&!document.hidden&&!motion.matches&&!document.documentElement.classList.contains('az');
    if(active&&!frame){last=null;nextFrame=0;frame=requestAnimationFrame(tick);}
    else if(!active&&frame){cancelAnimationFrame(frame);frame=0;last=null;}
  }
  if(canObserve){
    new IntersectionObserver(([e])=>{inView=e.isIntersecting&&e.intersectionRatio>=.03;update();},{threshold:.03}).observe(atom);
    const about=document.getElementById('hakkimda');
    if(about){
      about.setAttribute('data-gk-art-paused','');
      new IntersectionObserver(([e])=>about.toggleAttribute('data-gk-art-paused',!e.isIntersecting),{threshold:0}).observe(about);
    }
  }
  if('ResizeObserver'in window)new ResizeObserver(()=>{artWidth=atom.clientWidth;draw(0);}).observe(atom);
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',update);
  new MutationObserver(()=>{terms.forEach(t=>{t.label.textContent=vocab[t.word][lang()];});draw(0);update();})
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang','class']});
  draw(0);update();
})();
