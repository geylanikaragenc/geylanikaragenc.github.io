/* A separate display name for this browser, with no Blog API or sync. */
(() => {
  'use strict';
  const host=document.getElementById('blog-reader-profile'),tablet=document.getElementById('tablet-dev');
  const blog=host?.closest('#blog'),auth=window.GKDeviceAuth;
  if(!blog||!tablet||!auth)return;

  const copy={
    tr:{profile:'Profil', title:'Blog profili', close:'Blog profilini kapat', label:'Kullanıcı adı',
      local:'Sadece bu tarayıcıda saklanır. Site profilini değiştirmez ve başkalarına görünmez.',
      login:'Kullanıcı adını seçmek için giriş yap.', signIn:'Giriş yap', loading:'Yükleniyor…',
      save:'Kaydet', saved:'Kullanıcı adı kaydedildi.', remove:'Kullanıcı adını kaldır', removed:'Kullanıcı adı kaldırıldı.',
      invalid:'2–32 karakter kullan. Bağlantı veya e-posta adresi ekleme.',
      error:'Kullanıcı adına erişilemedi. Bu tarayıcının site verilerini saklamaya izin verdiğini kontrol et.'},
    en:{profile:'Profile',title:'Blog profile',close:'Close Blog profile',label:'Username',
      local:'Saved only in this browser. It does not change your site profile and is not visible to others.',
      login:'Sign in to choose your username.',signIn:'Sign in',loading:'Loading…',
      save:'Save',saved:'Username saved.',remove:'Remove username',removed:'Username removed.',
      invalid:'Use 2–32 characters without links or email addresses.',
      error:'Could not access the username. Make sure this browser allows site storage.'}
  };
  const node=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
  const button=(text,fn)=>{const el=node('button',text);el.type='button';if(fn)el.addEventListener('click',fn);return el;};
  const trigger=button('',()=>{if(!dialog.open)dialog.showModal();close.focus({preventScroll:true});void draw();});
  trigger.className='gkb-profile-open';
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','gkb-profile-dialog');
  trigger.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.3"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/></svg>';
  const triggerText=node('span');trigger.append(triggerText);
  const dialog=node('dialog'),title=node('h2'),header=node('header'),body=node('div'),status=node('p');
  dialog.className='gkb-window';dialog.id='gkb-profile-dialog';title.id='gkb-profile-title';
  dialog.setAttribute('aria-labelledby',title.id);
  header.className='gkb-window-heading';body.className='gkb-board';status.className='gkb-status';status.setAttribute('role','status');
  const close=button('×',()=>dialog.close());close.className='gkb-close';
  header.append(title,close);dialog.append(header,body,status);host.append(trigger,dialog);

  let revision=0;
  function end(){
    revision++;body.replaceChildren();status.textContent='';
    if(dialog.open)dialog.close();
  }
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    revision++;body.replaceChildren();status.textContent='';trigger.setAttribute('aria-expanded','false');
    if(!blog.hidden&&!host.hidden)trigger.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
  async function draw(){
    const t=copy[tablet.lang==='en'?'en':'tr'],epoch=++revision;
    triggerText.textContent=t.profile;trigger.setAttribute('aria-expanded',String(dialog.open));title.textContent=t.title;
    close.setAttribute('aria-label',t.close);
    body.replaceChildren();status.textContent='';
    if(!dialog.open)return;
    if(auth.session()?.kind!=='member'){
      body.append(node('p',t.login),button(t.signIn,()=>{end();auth.openSite();}));return;
    }
    const active=()=>dialog.open&&revision===epoch&&auth.session()?.kind==='member';
    status.textContent=t.loading;
    try{
      const key=await auth.blogLocalKey();
      if(!active())return;
      if(!key)throw Error('account changed');
      const current=localStorage.getItem(key);
      const form=node('form'),label=node('label'),field=node('input'),save=button(t.save),actions=node('div');
      field.required=true;field.minLength=2;field.maxLength=32;field.autocomplete='off';field.spellcheck=false;
      field.value=typeof current==='string'?current.slice(0,32):'';
      label.append(node('span',t.label),field);save.type='submit';actions.className='gkb-profile-actions';
      const remove=button(t.remove,()=>{
        if(!active())return;
        try{localStorage.removeItem(key);field.value='';remove.hidden=true;status.textContent=t.removed;field.focus();}catch{status.textContent=t.error;}
      });
      remove.hidden=!field.value;actions.append(save,remove);form.append(label,actions);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(!active())return;
        const value=field.value.trim().replace(/\s+/g,' ');
        if(value.length<2||value.length>32||/[@<>]|https?:|www\./i.test(value)){status.textContent=t.invalid;return;}
        try{localStorage.setItem(key,value);field.value=value;remove.hidden=false;status.textContent=t.saved;}catch{status.textContent=t.error;}
      });
      status.textContent='';body.append(node('p',t.local),form);
    }catch{if(active())status.textContent=t.error;}
  }
  document.addEventListener('gk:device-session',end);
  new MutationObserver(()=>{if(blog.hidden||host.hidden)end();}).observe(blog,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(()=>{if(host.hidden)end();}).observe(host,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(()=>{void draw();}).observe(tablet,{attributes:true,attributeFilter:['lang']});
  host.dataset.ready='';void draw();
})();
