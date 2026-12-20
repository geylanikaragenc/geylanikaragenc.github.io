/* The reader uses only the dedicated social RPC. No account ID or email is sent. */
(() => {
  'use strict';
  const host=document.querySelector('#blog-member-community');
  // Public layout is visible even when social data handling is not enabled.
  if(!host)return;
  const enabled=window.GKDeviceAuthConfig?.socialEnabled===true;
  const auth=window.GKDeviceAuth;
  const copy={
    tr:['Profil','Arkadaşlar','Mesajlar','Blog topluluğu','Bu bölüm için e-postası doğrulanmış bir hesapla giriş yap.','Giriş yap','Takma ad','Gerçek ad, e-posta veya telefon numarası yazma.','Topluluk kodumla arkadaş isteği almayı kabul ediyorum','Kaydet','Topluluk kodun','Arkadaşının topluluk kodu','Bul','İstek gönder','Gelen istek','Gönderilen istek','Kabul et','Kapat ve mesajları sil','Arkadaş','Henüz arkadaş veya istek yok.','Henüz mesaj yok.','Mesajın','Gönder','İşlem tamamlanamadı. Tekrar dene.','Önce Blog profilini oluştur.','Yükleniyor…','Profilimi ve mesajlarımı sil','Profilin, arkadaşlıkların ve mesajların silinsin mi?','Bağlantı kapatılsın ve iki taraf için mesajlar silinsin mi?','Bu kodla görünür profil bulunamadı.','Yenile','İptal et','Reddet','Sohbetleri güncelle','Henüz sohbet yok. Arkadaşlık isteği kabul edilince burada görünür.'],
    en:['Profile','Friends','Messages','Blog community','Sign in with an email-verified account to use this area.','Sign in','Nickname','Do not enter your real name, email address or phone number.','Allow friend requests from people who know my community code','Save','Your community code','Your friend’s community code','Find','Send friend request','Incoming request','Outgoing request','Accept','Close and delete messages','Friend','No friends or requests yet.','No messages yet.','Your message','Send','Could not complete the action. Try again.','Create your Blog profile first.','Loading…','Delete my profile and messages','Delete your profile, friendships and messages?','Close this connection and delete messages for both sides?','No visible profile found with this code.','Refresh','Cancel','Decline','Refresh conversations','No conversations yet. Accepted friends will appear here.']
  };
  const tablet=document.querySelector('#tablet-dev');
  const label=i=>copy[tablet?.lang==='en'?'en':'tr'][i];
  const node=(tag,text)=>{const n=document.createElement(tag); if(text!=null)n.textContent=text;return n;};
  const text=(i)=>node('p',label(i));
  const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  let tab=-1,thread=null,revision=0;
  function button(i,fn){const n=node('button',label(i));n.type='button';n.addEventListener('click',fn);return n;}
  function field(form,i,n){const l=node('label');l.append(node('span',label(i)),n);form.append(l);}
  function form(body,i,fields,run){
    const f=node('form'); fields(f); const btn=button(i);btn.type='submit';f.append(btn);body.append(f);
    f.addEventListener('submit',e=>{e.preventDefault();btn.disabled=true;Promise.resolve().then(run).finally(()=>{btn.disabled=false;});});return f;
  }
  const icons=[
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.3"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20M16 5.3a3 3 0 0 1 0 5.5M17.5 14a4.5 4.5 0 0 1 3.5 4.4V20"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9L6 21v-3.5H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z"/><path d="M7.5 10h9M7.5 13.5h6"/></svg>'
  ];
  const nav=node('nav'),dialog=node('dialog'),heading=node('h2'),panelHead=node('header'),body=node('div'),out=node('p');
  nav.className='gkb-launchers';
  dialog.className='gkb-window';dialog.id='gkb-member-board';
  heading.id='gkb-window-title';dialog.setAttribute('aria-labelledby',heading.id);
  panelHead.className='gkb-window-heading';
  body.className='gkb-board';
  out.className='gkb-status';out.setAttribute('role','status');
  const close=node('button','×');close.type='button';close.className='gkb-close';
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
  panelHead.append(heading,close);dialog.append(panelHead,body,out);
  const keys=['profile','friends','messages'];
  const launches=keys.map((key,i)=>{
    const b=node('button');b.type='button';b.className='gkb-launch';b.dataset.target=key;
    b.innerHTML=icons[i];b.append(node('span'));
    b.setAttribute('aria-controls',dialog.id);b.setAttribute('aria-haspopup','dialog');
    b.addEventListener('click',()=>openTab(i));nav.append(b);return b;
  });
  host.append(nav,dialog);
  let returnTo;
  function resetWindow(){
    const previous=returnTo;
    tab=-1;thread=null;returnTo=null;draw();
    if(previous?.isConnected&&!previous.closest('[hidden]'))previous.focus({preventScroll:true});
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)resetWindow();});
  function openTab(i){
    if(!dialog.open)returnTo=launches[i];
    tab=i;thread=null;draw();
    if(!dialog.open){dialog.showModal();close.focus({preventScroll:true});}
  }
  function teardown(){
    if(dialog.open)dialog.close();
    else resetWindow();
  }
  function draw(){
    const epoch=++revision,lang=tablet?.lang==='en'?'en':'tr';
    nav.setAttribute('aria-label',label(3));
    for(const [i,b] of launches.entries()){
      b.querySelector('span').textContent=label(i);
      b.setAttribute('aria-expanded',String(tab===i));
      b.setAttribute('aria-label',label(i));b.title=label(i);
    }
    body.replaceChildren();out.textContent='';
    if(tab<0)return;
    const value=label(tab);
    heading.textContent=value;dialog.dataset.pane=keys[tab];
    close.setAttribute('aria-label',lang==='en'?'Close '+value:value+' penceresini kapat');
    const alive=()=>revision===epoch;
    const set=i=>{tab=i;thread=null;draw();};
    if(!enabled){
      if(tab===0){
        body.append(node('p',lang==='en'?'Your Blog profile is not enabled yet. You can still edit your site profile in Tablet Settings.':'Blog profili henüz açık değil. Site profilini Tablet Ayarları’nda düzenleyebilirsin.'));
        const settings=node('button',lang==='en'?'Open Tablet Settings':'Tablet Ayarları’nı aç');
        settings.type='button';
        settings.addEventListener('click',()=>{teardown();window.location.hash='#ayarlar';});
        body.append(settings);
      }else{
        const message=tab===2
          ?(lang==='en'?'Messaging is not enabled yet. No messages can be sent from here.':'Mesajlaşma henüz açık değil. Buradan mesaj gönderilemez.')
          :(lang==='en'?'Friend requests are not enabled yet.':'Arkadaşlık istekleri henüz açık değil.');
        body.append(node('p',message));
      }
      return;
    }
    if(auth?.session()?.kind!=='member'){
      body.append(text(4),button(5,()=>{teardown();auth?.openSite();}));return;
    }
    const report=(i)=>{if(alive())out.textContent=label(i);};
    async function rpc(action,target=null,value=null,visible=false){
      const {api,id}=await auth.account();
      if(!alive() || !auth.isCurrentMember(id))return;
      const {data,error}=await api.rpc('gk_blog_reader',{p_action:action,p_target:target,p_value:value,p_visible:visible});
      if(!alive() || !auth.isCurrentMember(id))return;
      if(error)throw error;
      return data;
    }
    function run(action){return async()=>{try{out.textContent='';await action();}catch{report(23);}};}
    function write(action,id=null,value=null,visible=false){return run(async()=>{const ok=await rpc(action,id,value,visible);if(ok&&alive())draw();});}
    function showProfile(profile){
      const name=node('input');name.required=true;name.minLength=2;name.maxLength=32;name.autocomplete='off';name.value=profile?.name??'';
      const visible=node('input');visible.type='checkbox';visible.checked=profile?.visible===true;
      body.append(text(7));
      form(body,9,f=>{field(f,6,name);field(f,8,visible);},run(async()=>{if(await rpc('save',null,name.value,visible.checked)&&alive())draw();}));
      if(!profile)return;
      const code=node('p',label(10)+' ');code.append(node('code',profile.code));body.append(code,button(26,()=>{if(confirm(label(27)))void write('delete')();}));
    }
    function showFinder(){
      const code=node('input');code.required=true;code.maxLength=36;code.autocomplete='off';code.spellcheck=false;
      const match=node('div');
      form(body,12,f=>field(f,11,code),run(async()=>{
        match.replaceChildren();
        const value=code.value.trim();
        const candidate=uuid.test(value)?await rpc('find',value):null;
        if(!alive())return;
        if(!candidate){report(29);return;}
        match.append(node('bdi',candidate.name),button(13,write('request',candidate.code)));
      }));body.append(match);
    }
    async function load(){
      report(25);
      const profile=await rpc('profile');
      if(!alive())return;
      out.textContent='';
      if(tab===0){showProfile(profile);return;}
      if(!profile){body.append(text(24),button(0,()=>set(0)));return;}
      if(tab===1)showFinder();
      const contacts=await rpc('contacts');
      if(!alive())return;
      const entries=Array.isArray(contacts)?contacts.filter(c=>tab===1||c.state==='accepted'):[];
      body.append(button(tab===2?33:30,draw));
      if(!entries.length){body.append(text(tab===2?34:19));return;}
      const list=node('ul');list.className='gkb-list';body.append(list);
      for(const c of entries){
        const item=node('li');item.append(node('bdi',c.name));
        if(tab===2){const b=button(2,()=>{thread=c.id;draw();});b.setAttribute('aria-label',label(2)+': '+c.name);item.append(b);}
        else{
          const pending=c.state==='pending';
          item.append(node('small',label(pending?(c.incoming?14:15):18)));
          if(pending&&c.incoming)item.append(button(16,write('accept',c.id)));
          item.append(button(pending?(c.incoming?32:31):17,()=>{if(pending||confirm(label(28)))void write('close',c.id)();}));
        }
        list.append(item);
      }
      if(tab!==2||!entries.some(c=>c.id===thread)){thread=null;return;}
      const log=node('ol');log.className='gkb-list gkb-messages';log.setAttribute('aria-label',label(2));body.append(log);
      const rows=await rpc('messages',thread);
      if(!alive())return;
      for(const m of rows||[]){const li=node('li',m.body);li.dataset.own=String(m.own===true);log.append(li);}
      if(!rows?.length)body.append(text(20));
      const msg=node('textarea');msg.required=true;msg.maxLength=2000;msg.rows=3;
      const id=thread;
      form(body,22,f=>field(f,21,msg),run(async()=>{if(await rpc('send',id,msg.value)&&alive())draw();}));
    }
    void run(load)();
  }
  document.addEventListener('gk:device-session',teardown);
  const blog=host.closest('#blog');
  new MutationObserver(()=>{if(blog.hidden)teardown();}).observe(blog,{attributes:true,attributeFilter:['hidden']});
  if(tablet)new MutationObserver(()=>draw()).observe(tablet,{attributes:true,attributeFilter:['lang']});
  host.dataset.ready='';draw();
})();
