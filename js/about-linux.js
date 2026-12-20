/* Scripted, browser-local animation. It never executes the displayed commands. */
(() => {
  'use strict';
  const text = {
    tr: {
      desktop:'Ubuntu görünümlü terminal', activities:'Etkinlikler', skip:'Geç', demo:'Sanal açılış animasyonu',
      mount:'[ OK ] Sanal çalışma alanı hazır.', boot:'[ OK ] Tanıtım oturumu başlatıldı.',
      system:'Ubuntu 24.04 LTS · arayüz simülasyonu', ready:'hakkimda.txt açıldı.',
      warningTitle:'Renk körü modu', dismiss:'Tamam', warning:'Bu mod yalnızca renk körü kullanıcılar içindir.'
    },
    en: {
      desktop:'Ubuntu-style terminal', activities:'Activities', skip:'Skip', demo:'Simulated boot sequence',
      mount:'[ OK ] Virtual workspace is ready.', boot:'[ OK ] Demo session started.',
      system:'Ubuntu 24.04 LTS · interface simulation', ready:'hakkimda.txt opened.',
      warningTitle:'Colour vision mode', dismiss:'OK', warning:'This mode is only for users with colour vision deficiency.'
    }
  };
  window.GKAboutLinux={init({t,loc,store}){
    const scene=document.querySelector('#ab-sahne'),q=s=>scene.querySelector(s);
    const app=q('#ab-app'),desk=q('#ab-pencere'), closeBtn=q('#ab-kapat');
    const boot=q('#linux-boot'), profile=q('#linux-profile'), output=q('#linux-transcript');
    const skip=q('#linux-skip'), warning=q('#linux-theme-warning'), ready=q('#linux-ready');
    const dismiss=q('#linux-warning-dismiss'), contrastButton=q('[data-ab-theme=contrast]');
    const swatches=[...desk.querySelectorAll('[data-ab-theme]')];
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const reduced=()=>motion.matches||document.documentElement.classList.contains('az');
    const l=()=>text[document.documentElement.lang.startsWith('en')?'en':'tr'];
    let timer=0,run=0,stage='closed';
    function clock(){q('#ab-saat').textContent=new Date().toLocaleTimeString(loc(),{hour:'2-digit',minute:'2-digit'});}
    function theme(id,remember){
      if(!swatches.some(b=>b.dataset.abTheme===id))id='dark';
      desk.dataset.theme=id;
      swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.abTheme===id)));
      if(remember)store('gk_about_theme',id);
    }
    function translate(){
      q('#ab-baslik').textContent=l().desktop;
      q('.gnome-activities').textContent=l().activities;
      q('#linux-demo').textContent=l().demo;
      skip.textContent=l().skip;
      q('#linux-warning-title').textContent=l().warningTitle;
      q('#linux-warning-copy').textContent=l().warning;
      dismiss.textContent=l().dismiss;
      if(stage==='report')ready.textContent=l().ready;
      clock();
    }
    function clear(){run++;clearTimeout(timer);}
    function showReport(returnFocus=false){
      if(stage==='closed')return;
      clear();stage='report';boot.hidden=true;boot.setAttribute('aria-busy','false');profile.hidden=false;
      ready.textContent=l().ready;
      if(returnFocus)profile.querySelector('[tabindex]').focus({preventScroll:true});
    }
    function play(){
      clear();const version=run;
      stage='boot';profile.hidden=true;boot.hidden=false;boot.setAttribute('aria-busy','true');
      output.replaceChildren();ready.textContent='';
      if(reduced()){showReport();return;}
      const entries=[
        ['cmd','systemctl --user start portfolio-session'],['out',l().boot],
        ['cmd','mount -t tmpfs tmpfs /run/portfolio-demo'],['out',l().mount],
        ['cmd','cat /etc/os-release'],['out',l().system],
        ['cmd','pwd'],['out','/home/geylani'],
        ['cmd','ls'],['out','hakkimda.txt'],
        ['cmd','cat hakkimda.txt']
      ];
      const next=i=>{
        if(version!==run)return;
        if(i===entries.length){timer=setTimeout(()=>showReport(document.activeElement===skip),640);return;}
        const [kind,value]=entries[i],line=document.createElement('span');
        line.className='linux-line linux-'+kind;output.append(line);
        if(kind==='out'){
          line.textContent=value;output.scrollTop=output.scrollHeight;
          timer=setTimeout(()=>next(i+1),150);return;
        }
        let n=0;
        const write=()=>{
          if(version!==run)return;
          n=Math.min(value.length,n+2);
          line.textContent='geylani@ubuntu:~$ '+value.slice(0,n);
          output.scrollTop=output.scrollHeight;
          timer=setTimeout(n<value.length?write:()=>next(i+1),n<value.length?18:140);
        };
        write();
      };
      timer=setTimeout(()=>next(0),410);
    }
    function open(){
      clock();desk.inert=false;scene.classList.add('acik');app.setAttribute('aria-expanded','true');play();
    }
    function close(){
      if(stage==='closed')return;
      clear();stage='closed';app.setAttribute('aria-expanded','false');app.focus({preventScroll:true});
      desk.inert=true;scene.classList.remove('acik');ready.textContent='';
    }
    app.addEventListener('click',()=>stage==='closed'?open():close());
    closeBtn.addEventListener('click',close);
    skip.addEventListener('click',()=>showReport(true));
    scene.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
    swatches.forEach(b=>{
      b.addEventListener('click',()=>{
        theme(b.dataset.abTheme,true);
        if(b===contrastButton&&!warning.open){warning.showModal();dismiss.focus({preventScroll:true});}
      });
      b.addEventListener('pointerenter',()=>{b.title=t('about.'+b.dataset.abTheme);});
    });
    motion.addEventListener?.('change',()=>{if(stage==='boot'&&reduced())showReport(document.activeElement===skip);});
    dismiss.addEventListener('click',()=>warning.close());
    warning.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    warning.addEventListener('close',()=>{if(stage!=='closed')contrastButton.focus({preventScroll:true});});
    desk.inert=true;theme(store('gk_about_theme'),false);translate();
    new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    setInterval(()=>{if(stage!=='closed')clock();},30000);
  }};
})();
