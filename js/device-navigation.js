/* Local app-switcher state. A lock keeps history; signing out clears it. */
(() => {
  'use strict';
  const copy={
    tr:{home:'Ana ekran',hint:'Ana ekran. Son uygulamalar için basılı tut veya Shift+Enter’a bas.',title:'Son uygulamalar',empty:'Henüz açılan uygulama yok.',close:'Kapat'},
    en:{home:'Home',hint:'Home. Hold or press Shift+Enter for recent apps.',title:'Recent apps',empty:'No apps opened yet.',close:'Close'}
  };
  function install({screen,button,language,home}) {
    if(!screen||!button)return {remember(){}};
    const list=document.createElement('div'), backdrop=document.createElement('div');
    const dialog=document.createElement('section'), heading=document.createElement('h2'), closeBtn=document.createElement('button');
    const id=button.id+'-recents';
    let entries=[],press=null,timer=0,ignoreClick=false,ignoreTimer=0,startX,startY,didHold=false;
    let locked=()=>!screen.classList.contains('unlocked');
    backdrop.className='device-recents';
    backdrop.id=id;backdrop.hidden=true;
    dialog.className='device-recents-panel';dialog.setAttribute('role','dialog');
    dialog.setAttribute('aria-labelledby',id+'-title'); heading.id=id+'-title';
    closeBtn.type='button';closeBtn.className='device-recents-close';
    list.className='device-recents-list';dialog.append(heading,closeBtn,list);backdrop.append(dialog);
    screen.append(backdrop);
    button.setAttribute('aria-controls',id);button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-keyshortcuts','Shift+Enter');button.setAttribute('aria-haspopup','dialog');
    function words(){return copy[language.lang==='en'?'en':'tr'];}
    function labels(){
      let l=words();button.setAttribute('aria-label',l.home);button.title=l.hint;
      button.disabled=locked();heading.textContent=l.title;closeBtn.textContent=l.close;
      if(!backdrop.hidden)presentation();
    }
    function presentation(){
      if(!entries.length){
        const empty=document.createElement('p');empty.textContent=words().empty;list.replaceChildren(empty);return;
      }
      list.replaceChildren(...entries.map(entry=>{
        const button=document.createElement('button'), icon=document.createElement('span'), title=document.createElement('span');
        button.type='button';button.className='device-recents-app';
        title.textContent=entry.label();
        icon.className='device-recents-icon';icon.setAttribute('aria-hidden','true');
        const glyph=entry.icon?.();
        if(glyph)icon.append(glyph);else icon.textContent=Array.from(title.textContent||'•')[0];
        button.append(icon,title);
        button.addEventListener('click',e=>{
          e.stopPropagation();
          if(locked())return;
          close(false);entry.open();
        });
        return button;
      }));
    }
    function open(){
      if(locked())return;
      presentation();backdrop.hidden=false;
      button.setAttribute('aria-expanded','true');
      closeBtn.focus({preventScroll:true});
    }
    function close(focus=true){
      if(backdrop.hidden)return;
      backdrop.hidden=true;
      button.setAttribute('aria-expanded','false');
      if(focus&&!locked())button.focus({preventScroll:true});
    }
    function cancelPress(){
      clearTimeout(timer);timer=0;press=null;
    }
    function suppress(){
      clearTimeout(ignoreTimer);ignoreClick=true;
      ignoreTimer=setTimeout(()=>{ignoreClick=false;},750);
    }
    button.addEventListener('pointerdown',e=>{
      if(locked()||e.button!==0||!e.isPrimary)return;
      cancelPress();ignoreClick=false;didHold=false;press=e.pointerId;startX=e.clientX;startY=e.clientY;
      timer=setTimeout(()=>{ if(press!==null){didHold=true;suppress();open();} },520);
    });
    button.addEventListener('pointermove',e=>{
      if(e.pointerId===press&&Math.hypot(e.clientX-startX,e.clientY-startY)>12){cancelPress();suppress();}
    });
    ['pointerup','pointerleave','pointercancel','lostpointercapture'].forEach(type=>{
      button.addEventListener(type,()=>{if(didHold)suppress();didHold=false;cancelPress();});
    });
    button.addEventListener('contextmenu',e=>e.preventDefault());
    button.addEventListener('click',e=>{
      cancelPress();
      if(ignoreClick){ignoreClick=false;return;}
      if(locked())return;
      close(false);home();
    });
    button.addEventListener('keydown',e=>{
      if(e.shiftKey&&e.key==='Enter'){e.preventDefault();e.stopPropagation();open();}
    });
    backdrop.addEventListener('click',e=>{if(e.target===backdrop)close();});
    closeBtn.addEventListener('click',()=>close());
    backdrop.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
      if(e.key!=='Tab')return;
      const keys=[...dialog.querySelectorAll('button')], index=keys.indexOf(document.activeElement);
      if(e.shiftKey&&index<=0){e.preventDefault();keys.at(-1)?.focus();}
      if(!e.shiftKey&&index===keys.length-1){e.preventDefault();keys[0]?.focus();}
    });
    new MutationObserver(()=>{if(locked()){cancelPress();close(false);}labels();}).observe(screen,{attributeFilter:['class']});
    new MutationObserver(labels).observe(language,{attributeFilter:['lang']});
    document.addEventListener('gk:device-session',e=>{if(!e.detail){entries=[];close(false);}});
    labels();
    return {remember(entry){
      if(locked()||!entry?.key)return;
      entries=[entry,...entries.filter(item=>item.key!==entry.key)].slice(0,8);
    }};
  }
  window.GKDeviceNavigation={install};
})();
