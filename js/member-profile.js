/* Private profile cards in site settings and both virtual devices. Images never use public URLs. */
(()=>{
  'use strict';
  const auth=window.GKDeviceAuth;
  if(!auth?.enabled)return;
  const $=(tag,classes,text)=>{
    const el=document.createElement(tag);
    if(classes)el.className=classes;
    if(text)el.textContent=text;
    return el;
  };
  const BUCKET='gk-profile-avatars', MAX=512*1024, INPUT=5*1024*1024;
  const strings={
    tr:{title:'Hesabın',active:'Oturum açık',edit:'Profili düzenle',avatar:'Profil avatarı',none:'Baş harfler',male:'Erkek 3B avatar',female:'Kadın 3B avatar',
      photo:'Fotoğraf yükle veya değiştir',remove:'Fotoğrafı ve izni kaldır',consent:'Rıza onayı',allow:'Fotoğraf için izin ver',withdraw:'Fotoğraf iznini geri al',permission:'Fotoğrafın yalnızca kendi profilinde gösterilmesi için hesabına özel saklanır. Yükleme isteğe bağlıdır ve site hesabını kullanmanı etkilemez.',hint:'JPG, PNG veya WebP, en fazla 5 MB. Fotoğrafı yalnızca sen görürsün.',saving:'Kaydediliyor…',
      save:'Kaydet',cancel:'Vazgeç',undo:'Fotoğraf değişikliğini geri al',selected:'Seçilen fotoğraf',removal:'Kaydedildiğinde fotoğraf ve izni kaldırılacak.',badFile:'Geçerli bir JPG, PNG veya WebP seç (en fazla 5 MB).',cantSave:'Değişiklik kaydedilemedi. Tekrar dene.',
      noLoad:'Profil fotoğrafı yüklenemedi.',customAvatar:'Kendi fotoğrafın varken onu gösteriyoruz.'},
    en:{title:'Your account',active:'Signed in',edit:'Edit profile',avatar:'Profile avatar',none:'Initials',male:'Masculine 3D avatar',female:'Feminine 3D avatar',
      photo:'Upload or replace photo',remove:'Remove photo and withdraw permission',consent:'Photo consent',allow:'Allow profile photo storage',withdraw:'Withdraw photo permission',permission:'Your photo is stored privately to display it in your profile only. Uploading is optional and does not affect access to your site account.',hint:'JPG, PNG or WebP, up to 5 MB. Only you can see your photo.',saving:'Saving…',
      save:'Save',cancel:'Cancel',undo:'Undo photo change',selected:'Selected photo',removal:'Saving will remove the photo and withdraw permission.',badFile:'Choose a valid JPG, PNG or WebP (up to 5 MB).',cantSave:'Could not save the change. Please try again.',
      noLoad:'Could not load the profile photo.',customAvatar:'Your photo takes priority over the avatar.'}
  };
  let generation=0,phase='idle',photo=null,work='',feedback='',pageAway=false;
  const member=()=>auth.session()?.kind==='member';
  const surfaces=[...document.querySelectorAll('[data-member-profile]')].map(host=>{
    const site=host.dataset.memberProfile==='site',phone=host.dataset.memberProfile==='phone';
    const device=site?document.documentElement:phone?host.closest('.cphone'):document.getElementById('tablet-dev');
    const screen=site?host.closest('dialog'):device?.querySelector(phone?'#cp-screen':'.tb-screen');
    return {host,device,screen,site,phone,card:null};
  }).filter(s=>s.device&&s.screen);
  function privateBin(account){
    return account.api.storage.from(BUCKET);
  }
  const key=account=>account.id+'/avatar.webp';
  const current=(ticket,account)=>!pageAway&&ticket===generation&&member()&&(!account||auth.isCurrentMember(account.id));
  function imageOk(blob){
    return blob instanceof Blob&&blob.size>12&&blob.size<=MAX&&blob.type.split(';')[0]==='image/webp';
  }
  async function webpOk(blob){
    if(!imageOk(blob))return false;
    const b=new Uint8Array(await blob.slice(0,12).arrayBuffer());
    return String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
  }
  function setPhoto(blob){
    const old=photo;
    photo=blob?URL.createObjectURL(blob):null;
    if(old)URL.revokeObjectURL(old);
  }
  const canShow=surface=>!pageAway&&member()&&(surface.site?surface.screen.open:
    surface.screen.classList.contains('unlocked')&&surface.screen.contains(surface.host)&&!surface.host.parentElement.closest('[hidden]'));
  function setPortrait(mark,name,word){
    const selected=auth.avatar?.()||'';
    const initials=name.trim().split(/\s+/u).filter(Boolean);
    const lang=word===strings.en?'en':'tr-TR';
    const letters=[initials[0],initials.length>1?initials.at(-1):null].filter(Boolean)
      .map(part=>Array.from(part)[0].toLocaleUpperCase(lang)).join('')||'✓';
    const value=photo||(['masculine','feminine'].includes(selected)?selected:'');
    const renderKey=value+'|'+letters;
    if(mark.dataset.value===renderKey)return;
    mark.dataset.value=renderKey;
    mark.textContent=letters;
    if(!value)return;
    const img=$('img');
    img.alt='';img.width=40;img.height=40;img.decoding='async';
    if(photo)img.src=photo;
    else{
      img.src='img/account-avatar-'+selected+'-64.webp';
      img.srcset=img.src+' 1x, img/account-avatar-'+selected+'-128.webp 2x';
    }
    img.addEventListener('error',()=>{if(mark.contains(img))mark.textContent=letters;},{once:true});
    mark.replaceChildren(img);
  }
  function makeCard(surface){
    const card=$('section',surface.phone?'member-profile cp-head':'member-profile');
    const identity=$('div','member-profile-identity'+(surface.phone?' cp-id':''));
    const row=$('div','member-profile-name-row');
    const mark=$('span','member-profile-mark'+(surface.phone?' cp-av':'')),name=$('bdi','member-profile-name'),status=$('small','member-profile-status');
    mark.setAttribute('aria-hidden','true');name.dir='auto';
    const edit=$('button','member-profile-pencil');
    edit.type='button';edit.setAttribute('aria-haspopup','dialog');
    edit.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 6.5l4 4M4 20l4.5-1L20 7.5a2.8 2.8 0 0 0-4-4L4.5 15z"/></svg>';
    const dialog=$('dialog','member-profile-dialog');
    const id='member-editor-'+surface.host.dataset.memberProfile;
    const head=$('h2');head.id=id+'-title';dialog.id=id;
    dialog.setAttribute('aria-labelledby',head.id);edit.setAttribute('aria-controls',id);
    const panel=$('form','member-profile-controls');
    const a=$('label'),aText=$('span'),choice=$('select'),hint=$('p','member-profile-hint');
    const picker=$('label','member-profile-file'),file=$('input'),fileText=$('span');
    const remove=$('button','member-profile-remove'),out=$('p','member-profile-response');
    const approval=$('fieldset','member-profile-consent');
    const legend=$('legend'),reason=$('p','member-profile-hint'),allow=$('button');
    const pending=$('p','member-profile-pending'), clear=$('button','member-profile-clear');
    const cancel=$('button','member-profile-cancel'),save=$('button','member-profile-save'),actions=$('div','member-profile-actions');
    for(const b of [allow,remove,clear,cancel])b.type='button';
    save.type='submit';file.type='file';file.accept='image/jpeg,image/png,image/webp';
    out.tabIndex=-1;out.setAttribute('role','status');out.setAttribute('aria-live','polite');
    const state={card,mark,name,status,edit,dialog,head,choice,hint,file,fileText,aText,remove,out,
      approval,legend,reason,allow,pending,clear,cancel,save,lang:'',draft:null};
    edit.addEventListener('click',()=>{
      if(work||!canShow(surface)||dialog.open)return;
      state.draft={allow:false,file:null,remove:false,feedback:''};
      choice.value=auth.avatar?.()||'';
      paint();
      dialog.showModal();
      choice.focus({preventScroll:true});
    });
    cancel.addEventListener('click',()=>{if(!work)dialog.close();});
    dialog.addEventListener('cancel',e=>{if(work)e.preventDefault();});
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      state.draft=null;file.value='';
      if(edit.isConnected&&canShow(surface))edit.focus({preventScroll:true});
    });
    allow.addEventListener('click',e=>{
      if(!e.isTrusted||!state.draft||work||!canShow(surface))return;
      state.draft.allow=true;state.draft.feedback='';paint();file.focus({preventScroll:true});
    });
    file.addEventListener('change',()=>{
      if(!state.draft?.allow||work||!file.files?.[0])return;
      state.draft.file=file.files[0];state.draft.remove=false;state.draft.feedback='';file.value='';paint();
    });
    remove.addEventListener('click',()=>{
      if(!state.draft||work||!photo)return;
      state.draft.file=null;state.draft.allow=false;state.draft.remove=true;state.draft.feedback='';file.value='';paint();
    });
    clear.addEventListener('click',()=>{
      if(!state.draft||work)return;
      state.draft.file=null;state.draft.remove=false;state.draft.feedback='';paint();
    });
    panel.addEventListener('submit',e=>{e.preventDefault();if(e.isTrusted)void commit(surface,state);});
    for(const value of ['', 'masculine','feminine']){const o=$('option');o.value=value;choice.append(o);}
    approval.append(legend,reason,allow);picker.append(file,fileText);
    a.append(aText,choice);actions.append(cancel,save);
    panel.append(a,approval,picker,remove,pending,clear,hint,out,actions);
    dialog.append(head,panel);row.append(name,edit);identity.append(row,status);
    card.append(mark,identity,dialog);surface.host.append(card);
    return state;
  }
  function paint(){
    for(const s of surfaces){
      if(!canShow(s)){
        if(s.card){if(s.card.dialog.open)s.card.dialog.close();s.card.card.remove();s.card=null;}
        s.host.hidden=true;
        continue;
      }
      const c=s.card??(s.card=makeCard(s));
      const lang=s.device.lang==='en'?'en':'tr',L=strings[lang],name=auth.fullName();
      s.host.hidden=false;
      if(c.lang!==lang){
        c.lang=lang;c.card.setAttribute('aria-label',L.title);c.dialog.lang=lang;
        c.status.textContent=L.active;c.edit.setAttribute('aria-label',L.edit);c.edit.title=L.edit;
        c.head.textContent=L.edit;c.aText.textContent=L.avatar;c.cancel.textContent=L.cancel;c.save.textContent=L.save;
        c.fileText.textContent=L.photo;c.remove.textContent=L.remove;c.clear.textContent=L.undo;
        c.legend.textContent=L.consent;c.reason.textContent=L.permission;c.allow.textContent=L.allow;
        for(const [i,k] of ['none','male','female'].entries())c.choice.options[i].textContent=L[k];
      }
      c.name.textContent=name||L.title;
      setPortrait(c.mark,name,L);
      const d=c.draft;
      c.edit.disabled=!!work;c.cancel.disabled=!!work;c.save.disabled=!!work;
      c.choice.disabled=!!work;c.file.disabled=!!work||!d?.allow;
      c.approval.hidden=!!d?.allow;c.file.closest('label').hidden=!d?.allow;
      c.allow.disabled=!!work;c.clear.disabled=!!work;
      c.remove.hidden=!photo||!!d?.remove;c.remove.disabled=!!work;
      c.clear.hidden=!(d?.file||d?.remove);
      c.pending.textContent=d?.remove?L.removal:d?.file?L.selected+': '+d.file.name:'';
      c.pending.hidden=!c.pending.textContent;
      c.hint.textContent=L.hint+(photo?' '+L.customAvatar:'');
      c.out.textContent=work?L.saving:(L[d?.feedback||feedback]||'');
    }
  }
  async function hydrate(){
    if(phase!=='idle'||!surfaces.some(canShow))return;
    phase='loading';
    const ticket=generation;
    try{
      const a=await auth.account();
      if(!current(ticket,a))return;
      const {data,error}=await privateBin(a).download(key(a));
      if(!current(ticket,a))return;
      const found=!error&&await webpOk(data);
      if(!current(ticket,a))return;
      if(found){setPhoto(data);feedback='';}
      else if(!error||[401,403,429,500,502,503].includes(Number(error.statusCode||error.status)))feedback='noLoad';
      phase='ready';
    }catch{if(current(ticket)){phase='ready';feedback='noLoad';}}
    if(current(ticket))paint();
  }
  async function normalize(file){
    if(!(file instanceof File)||file.size<1||file.size>INPUT||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('badFile');
    let bitmap;
    try{
      const width=256,height=256;
      bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
      if(!bitmap.width||!bitmap.height||Math.max(bitmap.width,bitmap.height)>12000||
         bitmap.width*bitmap.height>48000000)throw Error('badFile');
      const canvas=$('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw Error('badFile');
      const side=Math.min(bitmap.width,bitmap.height),x=(bitmap.width-side)/2,y=(bitmap.height-side)/2;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(bitmap,x,y,side,side,0,0,width,height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));
      if(!await webpOk(blob))throw Error('badFile');
      return blob;
    }catch{throw Error('badFile');}
    finally{bitmap?.close();}
  }
  async function commit(surface,c){
    const d=c.draft,selected=c.choice.value;
    if(!d||!c.dialog.open||work||!canShow(surface)||(d.file&&!d.allow))return;
    if(!d.file&&!d.remove&&selected===(auth.avatar?.()||'')){c.dialog.close();return;}
    work='save';d.feedback='';feedback='';
    const ticket=++generation;
    if(phase==='loading')phase='idle';
    paint();
    try{
      const blob=d.file?await normalize(d.file):null;
      if(!current(ticket))return;
      if(selected!==(auth.avatar?.()||''))await auth.saveAvatar(selected);
      if(!current(ticket))return;
      if(blob||d.remove){
        const a=await auth.account();
        if(!current(ticket,a))return;
        const store=privateBin(a);
        const result=blob?await store.upload(key(a),blob,{contentType:'image/webp',cacheControl:'0',upsert:true}):
          await store.remove([key(a)]);
        if(!current(ticket,a))return;
        if(result.error)throw result.error;
        setPhoto(blob);phase='ready';
      }
      if(c.dialog.open){c.dialog.close();queueMicrotask(()=>{if(c.edit.isConnected&&!c.edit.disabled)c.edit.focus({preventScroll:true});});}
    }catch(error){
      if(current(ticket))d.feedback=error.message==='badFile'?'badFile':'cantSave';
    }finally{
      if(current(ticket)){
        work='';paint();
        if(c.dialog.open&&d.feedback)c.out.focus({preventScroll:true});
        if(phase==='idle')void hydrate();
      }
    }
  }
  function check(){paint();if(!work)void hydrate();}
  for(const s of surfaces){
    new MutationObserver(check).observe(s.screen,{attributeFilter:[s.site?'open':'class']});
    if(!s.site&&!s.phone){
      const watch=new MutationObserver(check);
      for(const el of [s.host.closest('#ayarlar'),s.screen.querySelector('#tb-app')])if(el)watch.observe(el,{attributeFilter:['hidden']});
      const view=s.screen.querySelector('#tb-view');if(view)watch.observe(view,{childList:true});
    }
    new MutationObserver(paint).observe(s.device,{attributeFilter:['lang']});
  }
  function reset(){
    generation++;work='';phase='idle';feedback='';setPhoto(null);
  }
  let session=auth.session();
  document.addEventListener('gk:device-session',()=>{
    const next=auth.session();
    if(next!==session){
      session=next;reset();
      for(const surface of surfaces)if(surface.card?.dialog.open)surface.card.dialog.close();
    }
    check();
  });
  document.addEventListener('gk:phone-avatar',paint);
  window.addEventListener('pagehide',()=>{pageAway=true;reset();paint();});
  window.addEventListener('pageshow',()=>{pageAway=false;check();});
  check();
})();
