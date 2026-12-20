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
      saved:'Profil kaydedildi.',badFile:'Geçerli bir JPG, PNG veya WebP seç (en fazla 5 MB).',cantSave:'Değişiklik kaydedilemedi. Tekrar dene.',
      noLoad:'Profil fotoğrafı yüklenemedi.',customAvatar:'Kendi fotoğrafın varken onu gösteriyoruz.'},
    en:{title:'Your account',active:'Signed in',edit:'Edit profile',avatar:'Profile avatar',none:'Initials',male:'Masculine 3D avatar',female:'Feminine 3D avatar',
      photo:'Upload or replace photo',remove:'Remove photo and withdraw permission',consent:'Photo consent',allow:'Allow profile photo storage',withdraw:'Withdraw photo permission',permission:'Your photo is stored privately to display it in your profile only. Uploading is optional and does not affect access to your site account.',hint:'JPG, PNG or WebP, up to 5 MB. Only you can see your photo.',saving:'Saving…',
      saved:'Profile saved.',badFile:'Choose a valid JPG, PNG or WebP (up to 5 MB).',cantSave:'Could not save the change. Please try again.',
      noLoad:'Could not load the profile photo.',customAvatar:'Your photo takes priority over the avatar.'}
  };
  let generation=0,phase='idle',photo=null,work='',feedback='',pageAway=false,photoAllowed=false;
  const member=()=>auth.session()?.kind==='member';
  const surfaces=[...document.querySelectorAll('[data-member-profile]')].map(host=>{
    const site=host.dataset.memberProfile==='site',phone=host.dataset.memberProfile==='phone';
    const device=site?document.documentElement:host.closest(phone?'.cphone':'#tablet-dev');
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
    surface.screen.classList.contains('unlocked')&&!surface.host.parentElement.closest('[hidden]'));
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
    const card=$('section',surface.phone?'member-profile cp-account-card':'member-profile');
    const mark=$('span','member-profile-mark cp-account-initials'),name=$('bdi','member-profile-name cp-account-name'),status=$('small','member-profile-status');
    mark.setAttribute('aria-hidden','true');name.dir='auto';
    const edit=$('details','member-profile-edit'),summary=$('summary'),panel=$('div','member-profile-controls');
    const a=$('label'),aText=$('span'),choice=$('select'),hint=$('p','member-profile-hint');
    const picker=$('label','member-profile-file'),file=$('input'),fileText=$('span');
    const remove=$('button','member-profile-remove'),out=$('p','member-profile-response');
    const approval=$('fieldset','member-profile-consent');
    const legend=$('legend'),reason=$('p','member-profile-hint'),allow=$('button'),withdraw=$('button','member-profile-withdraw');
    allow.type='button';withdraw.type='button';
    approval.append(legend,reason,allow);
    allow.addEventListener('click',event=>{
      if(!event.isTrusted||!member()||work||!canShow(surface))return;
      photoAllowed=true;feedback='';paint();file.focus({preventScroll:true});
    });
    withdraw.addEventListener('click',event=>{
      if(!event.isTrusted||work||photo||!canShow(surface))return;
      photoAllowed=false;paint();allow.focus({preventScroll:true});
    });
    remove.type='button';out.setAttribute('role','status');out.setAttribute('aria-live','polite');
    file.type='file';file.accept='image/jpeg,image/png,image/webp';
    picker.append(file,fileText);
    for(const value of ['', 'masculine','feminine']){const o=$('option');o.value=value;choice.append(o);}
    choice.addEventListener('change',()=>run('avatar',choice.value));
    file.addEventListener('change',()=>{const next=file.files?.[0];file.value='';if(next)void run('upload',next);});
    remove.addEventListener('click',()=>run('remove'));
    a.append(aText,choice);panel.append(a,approval,picker,withdraw,remove,hint,out);edit.append(summary,panel);
    card.append(mark,name,status,edit);
    surface.host.append(card);
    return {card,mark,name,status,edit,summary,panel,aText,choice,hint,file,fileText,remove,out,approval,legend,reason,allow,withdraw,lang:''};
  }
  function paint(){
    for(const s of surfaces){
      if(!canShow(s)){
        if(s.card){s.card.card.remove();s.card=null;}
        s.host.hidden=true;
        continue;
      }
      const c=s.card??(s.card=makeCard(s));
      const lang=s.device.lang==='en'?'en':'tr',L=strings[lang],name=auth.fullName();
      s.host.hidden=false;
      if(c.lang!==lang){
        c.lang=lang;c.card.setAttribute('aria-label',L.title);
        c.status.textContent=L.active;c.summary.textContent=L.edit;c.aText.textContent=L.avatar;
        c.fileText.textContent=L.photo;c.remove.textContent=L.remove;
        c.legend.textContent=L.consent;c.reason.textContent=L.permission;c.allow.textContent=L.allow;c.withdraw.textContent=L.withdraw;
        for(const [i,k] of ['none','male','female'].entries())c.choice.options[i].textContent=L[k];
      }
      c.name.textContent=name||L.title;
      setPortrait(c.mark,name,L);
      c.choice.value=auth.avatar?.()||'';
      c.choice.disabled=!!work;c.file.disabled=!!work||!photoAllowed;
      c.approval.hidden=photoAllowed;c.file.closest('label').hidden=!photoAllowed;
      c.withdraw.hidden=!photoAllowed||!!photo;c.withdraw.disabled=!!work;c.allow.disabled=!!work;
      c.remove.hidden=!photo;c.remove.disabled=!!work;
      c.hint.textContent=L.hint+(photo?' '+L.customAvatar:'');
      c.out.textContent=work?L.saving:(L[feedback]||'');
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
  async function run(op,value){
    if(work||!member()||pageAway||(op==='upload'&&!photoAllowed))return;
    const ticket=++generation,old=photo;
    work=op;feedback='';paint();
    if(phase==='loading')phase='idle';
    try{
      if(op==='avatar'){
        await auth.saveAvatar(value);
        if(!current(ticket))return;
      }else{
        const blob=op==='upload'?await normalize(value):null;
        if(!current(ticket))return;
        const a=await auth.account();
        if(!current(ticket,a))return;
        const store=privateBin(a);
        const result=blob?await store.upload(key(a),blob,{contentType:'image/webp',cacheControl:'0',upsert:true}):
          await store.remove([key(a)]);
        if(!current(ticket,a))return;
        if(result.error)throw result.error;
        if(old!==photo)throw Error('cantSave');
        setPhoto(blob);phase='ready';
        if(op==='remove')photoAllowed=false;
      }
      feedback='saved';
    }catch(error){if(current(ticket))feedback=error.message==='badFile'?'badFile':'cantSave';}
    finally{if(current(ticket)){work='';paint();if(phase==='idle')void hydrate();}}
  }
  function check(){paint();if(!work)void hydrate();}
  for(const s of surfaces){
    new MutationObserver(check).observe(s.screen,{attributeFilter:[s.site?'open':'class']});
    if(!s.site&&!s.phone)new MutationObserver(check).observe(s.host.parentElement,{attributeFilter:['hidden']});
    new MutationObserver(paint).observe(s.device,{attributeFilter:['lang']});
  }
  function reset(){
    generation++;work='';phase='idle';feedback='';photoAllowed=false;setPhoto(null);
  }
  document.addEventListener('gk:device-session',()=>{if(!member())reset();check();});
  document.addEventListener('gk:phone-avatar',paint);
  window.addEventListener('pagehide',()=>{pageAway=true;reset();paint();});
  window.addEventListener('pageshow',()=>{pageAway=false;check();});
  check();
})();
