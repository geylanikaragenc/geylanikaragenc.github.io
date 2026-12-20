/* Tablet supports native fullscreen. Phone stays portrait in a modal over the site. */
(() => {
  'use strict';
  const device = (frameSelector, prefix, names) => {
  const frame=document.querySelector(frameSelector), shell=document.querySelector('#'+prefix+'-fullscreen-shell'), control=document.querySelector('#'+prefix+'-expand');
  const mode='data-'+prefix+'-fullscreen', freeze=prefix==='tb'?'gk-tablet-fullscreen':'gk-cp-fullscreen';
  if(!frame||!shell||!control)return;
  const anchor=document.createComment(prefix+' placement');frame.before(anchor);
  let fallback=false, pending=false, beforeScroll=0;
  const native=()=>document.fullscreenElement===frame;
  const active=()=>native()||fallback;
  const english=()=>frame.lang.startsWith('en');
  function paint(){
    const on=active(), [open,close,title]=names[english()?'en':'tr'], label=on?close:open;
    frame.toggleAttribute(mode,on);
    control.setAttribute('aria-pressed',String(on));control.setAttribute('aria-label',label);control.title=label;
    shell.setAttribute('aria-label',title);
  }
  function refocus(){control.focus({preventScroll:true});}
  function restore(){
    if(!fallback&&!shell.contains(frame))return;
    fallback=false;anchor.after(frame);
    if(prefix==='cp')frame.style.removeProperty('--cp-expanded-width');
    if(shell.open)shell.close();
    document.documentElement.classList.remove(freeze);
    window.scrollTo({top:beforeScroll,behavior:'instant'});
    paint();refocus();
  }
  async function toggle(){
    if(pending)return;
    if(native()){try{await document.exitFullscreen();}catch{}return;}
    if(fallback){restore();return;}
    if(document.fullscreenElement||document.querySelector('dialog[id$="-fullscreen-shell"][open]'))return;
    pending=true;beforeScroll=window.scrollY;
    try{
      if(prefix==='tb'&&frame.requestFullscreen&&document.fullscreenEnabled){
        try{await frame.requestFullscreen();if(native()){if(prefix==='tb')window.Achv?.unlock('wide_screen');paint();refocus();return;}}catch{}
      }
      if(typeof shell.showModal!=='function')return;
      if(prefix==='cp')frame.style.setProperty('--cp-expanded-width',frame.getBoundingClientRect().width+'px');
      fallback=true;shell.append(frame);
      try{shell.showModal();}catch{restore();return;}
      document.documentElement.classList.add(freeze);
      if(prefix==='tb')window.Achv?.unlock('wide_screen');
    paint();refocus();
    }finally{pending=false;}
  }
  control.addEventListener('click',toggle);
  document.addEventListener('fullscreenchange',()=>{const was=frame.hasAttribute(mode);paint();if(was&&!active())refocus();});
  if(prefix==='cp')shell.addEventListener('click',event=>{if(event.target===shell)restore();});
  shell.addEventListener('cancel',event=>{event.preventDefault();restore();});
  shell.addEventListener('close',restore);
  document.addEventListener('keydown',event=>{
    const nested=event.target.closest?.('dialog[open],#cp-games:not([hidden]):not([inert])');
    if(event.key==='Escape'&&active()&&(!nested||nested===shell)&&!frame.querySelector('.device-recents:not([hidden])')){
      event.preventDefault();event.stopPropagation();toggle();
    }
  },true);
  new MutationObserver(paint).observe(frame,{attributes:true,attributeFilter:['lang']});
  paint();
  };
  device('#tablet-dev','tb',{
    tr:['Tableti tam ekran aç','Tablet tam ekrandan çık','Tam ekran tablet'],
    en:['Open tablet fullscreen','Exit tablet fullscreen','Fullscreen tablet']
  });
  device('#iletisim .cphone','cp',{
    tr:['Telefonu tam ekran aç','Telefon tam ekrandan çık','Tam ekran telefon'],
    en:['Open phone fullscreen','Exit phone fullscreen','Fullscreen phone']
  });
})();
