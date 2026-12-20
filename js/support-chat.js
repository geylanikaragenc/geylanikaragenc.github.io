/* Optional portfolio guide and support intake. Messages live only in this page. */
(() => {
  'use strict';
  const config=window.GK_SUPPORT_CONFIG||{},destination='support@geylanikaragenc.com';
  const endpoint=(()=>{
    try {
      if(!config.endpoint)return null;
      const project=new URL(window.GKDeviceAuthConfig.url);
      const url=new URL(config.endpoint);
      if(project.protocol!=='https:'||!/^[a-z0-9]{20}\.supabase\.co$/.test(project.hostname)||project.port||
        project.username||project.password||project.pathname!=='/'||project.search||project.hash)return null;
      return url.href===project.origin+'/functions/v1/site-assistant'?url.href:null;
    }catch{return null;}
  })();
  const canChat=!!endpoint&&config.aiEnabled===true,canMail=!!endpoint&&config.mailEnabled===true&&window.isSecureContext;
  const copy={
    tr:{title:'Site rehberi',subtitle:'Geylani Karagenç · Yardım',ask:'Bir soru yaz',send:'Sor',open:'Site rehberini aç',close:'Kapat',waiting:'Yanıt hazırlanıyor…',
      playing:'Site, tablet, telefon, Blog ve hesap hakkında sorabilirsin.',secret:'Parola veya doğrulama kodu paylaşma.',intro:'Merhaba! Portföyde aradığını bulmana yardım edebilirim.',
      ui:['Tablet nasıl açılır?','Hesap ve şifre','Blog nerede?','İletişim yolları'],
      network:'Yerel rehber çevrim içi hizmet kullanmaz. Giriş yaptıysan tanınmayan sorular, e-posta adresleri çıkarılarak yapay zekâ hizmetine gönderilebilir.',
      unknown:'Bunun için doğrulanmış bir yanıtım yok.',unresolved:'Bu yanıt işini çözmediyse destek metni hazırlayabiliriz.',
      offer:'Destek formunu açayım mı?',yes:'Evet, destek formunu aç',no:'Hayır',declined:'Peki. Başka bir şey sorabilirsin.',
      formTitle:'Destek talebi',to:'Kime',email:'Yanıt e-postası',message:'Mesajın',sendMail:'Destek talebini gönder',back:'Sohbete dön',copyMail:'Metni kopyala',
      sendOff:'Destek e-postası gönderimi bu sürümde açık değil. Burada yazabilir ve metni kopyalayabilirsin. Mesajın gönderilmez.',
      memberRequired:'Göndermek için tablet veya telefondan e-postası doğrulanmış hesabına giriş yap. Metni kopyalayabilirsin.',
      copied:'Mesaj kopyalandı.',manual:'Otomatik kopyalanamadı. Seçili metni kendin kopyalayabilirsin.',sent:'Destek talebin kabul edildi. Teslimat henüz doğrulanmış değil.',error:'Destek talebi gönderilemedi. Metni kopyalayabilir veya yeniden deneyebilirsin.',submitting:'Talep gönderiliyor…',
      retryExpired:'Önceki talebin teslimatı doğrulanamadı. Aynı metni tekrar göndermeden önce destek e-postasından durumunu sor.',
      privacy:'Gizlilik bildirimi'},
    en:{title:'Site guide',subtitle:'Geylani Karagenç · Help',ask:'Type a question',send:'Ask',open:'Open site guide',close:'Close',waiting:'Preparing a reply…',
      playing:'Ask about the site, tablet, phone, Blog or account.',secret:'Do not share passwords or verification codes.',intro:'Hi! I can help you find your way around this portfolio.',
      ui:['How do I open the tablet?','Account and password','Where is the Blog?','Contact options'],
      network:'The local guide does not call an online service. If you are signed in, unfamiliar questions may go to the AI service with email addresses removed.',
      unknown:'I don’t have a verified answer for that.',unresolved:'If that didn’t help, we can prepare a support request.',
      offer:'Open the support form?',yes:'Yes, open support form',no:'No',declined:'Okay. You can ask me something else.',
      formTitle:'Support request',to:'To',email:'Reply email',message:'Your message',sendMail:'Send support request',back:'Back to chat',copyMail:'Copy message',
      sendOff:'Sending support email is not available in this version. You can write and copy your message here. It won’t be sent.',
      memberRequired:'Sign in on the tablet or phone with a verified account before sending. You can still copy the message.',
      copied:'Message copied.',manual:'Automatic copying didn’t work. You can copy the selected text manually.',sent:'Your support request was accepted. Delivery has not yet been confirmed.',error:'The support request could not be sent. You can copy your message or try again.',submitting:'Sending your request…',
      retryExpired:'Previous delivery could not be verified. Check with support before sending the same text again.',
      privacy:'Privacy notice'}
  };
  const faq=[
    {pattern:/tablet|parmak izi|fingerprint|unlock|kilit|codlab|oyun|game|notes|notlar|tasks|takvim|calendar|saat|clock/,tr:'Ana sayfadaki Tablet’i aç ve ekrandaki kilit düğmesine dokun. Parmak izi görüntüsü bir animasyondur; kimlik doğrulaması e-posta hesabıyla yapılır. Tablet içinden Notlar, Takvim ve diğer uygulamalara ulaşabilirsin. QuaTro CodLab Lite için kilit ekranında ayrıca hesapsız deneme bağlantısı bulunur.',en:'Open Tablet on the homepage and tap the lock screen. The fingerprint graphic is an animation; your email account handles sign-in. Notes, Calendar and other tools are inside the tablet. QuaTro CodLab Lite also has a no-account shortcut on the lock screen.',href:'#tablet',trLink:'Tablete git',enLink:'Go to Tablet'},
    {pattern:/hesap|account|giris|sign in|kaydol|kayit|register|sifre|password|verification|dogrulama|otp|kodum|email code/,tr:'Tablet veya telefonu açıp giriş panelinden kayıt olabilir veya e-postanla giriş yapabilirsin. Doğrulama e-postası gelmediyse spam klasörünü kontrol et. Şifre yenileme seçeneğini giriş panelinde bulabilirsin. Buraya şifreni veya doğrulama kodunu yazma.',en:'Open the tablet or phone to register or sign in from its account panel. If the verification message is missing, check your spam folder. Password reset is available from the sign-in panel. Don’t share your password or verification code here.',href:'#tablet',trLink:'Giriş paneline git',enLink:'Go to the sign-in panel'},
    {pattern:/blog|yazi|article|topluluk|community|reading|okuma/,tr:'Blog’u tablet ana ekranından açabilirsin. Yazı okumak ve varsa açık olan topluluk alanını kullanmak aynı şey değildir; topluluk için doğrulanmış bir hesap gerekebilir.',en:'Open Blog from the tablet home screen. Reading articles and using community features are separate; if enabled, community features may require a verified account.',href:'#blog',trLink:'Blog’a git',enLink:'Go to Blog'},
    {pattern:/telefon|phone|contact|iletisim|linkedin|github|instagram|ulas|ulasim|reach|get in touch/,tr:'Ana sayfadaki Telefon / İletişim bağlantısı, portföydeki iletişim telefonunu açar. Burada yayınlanmış iletişim ve sosyal bağlantıları bulabilirsin.',en:'The homepage Phone / Contact link takes you to the portfolio phone, where you can find the posted contact and social links.',href:'#cp-screen',trLink:'Telefona git',enLink:'Go to Phone'},
    {pattern:/ayar|setting|tema|theme|language|dil|gizlilik|privacy|kvkk|izin|consent/,tr:'Üstteki dümenin Ayarlar kolu site dili, tema ve gizlilik tercihlerini açar. Tablet ve telefonun görünüm ayarları da kendi uygulamalarında bulunur.',en:'Use the helm’s Settings arm for site language, theme and privacy preferences. The tablet and phone also have their own appearance settings.',href:'/yasal/cihaz-tercihleri/',trLink:'Gizlilik tercihleri hakkında',enLink:'Read about privacy preferences'}
  ];
  const unresolved=/cozulmedi|cozmedi|ise yaramadi|yardimci olmadi|destek|ulasamiyorum|hala olmuyor|unresolved|support|did not help|didn.t help|still (?:not working|broken)|not solved|need (?:more )?help/;
  const normalize=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const redact=s=>s.replace(/[\w.!#$%&'*+\/=?^\x60{|}~-]+@[\w.-]+\.[a-z]{2,}/gi,'[email omitted]');
  const language=()=>document.documentElement.lang.startsWith('en')?'en':'tr';
  const el=(tag,attrs={},...items)=>{
    const out=document.createElement(tag);
    for(const [key,val]of Object.entries(attrs))if(val!==null&&val!==undefined&&val!==false)out.setAttribute(key,val===true?'':String(val));
    for(const item of items.flat())if(item!=null)out.append(item);
    return out;
  };
  const button=(text,fn,attrs={})=>{
    const b=el('button',{type:'button',...attrs},text);
    if(fn)b.addEventListener('click',fn);return b;
  };
  const icon=()=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    path.setAttribute('d','M20.5 11.6a7.7 7.7 0 0 1-7.8 7.5c-.8 0-1.6-.1-2.2-.3l-4.2 1 .9-3.1a7.2 7.2 0 0 1-2.2-5.1 7.7 7.7 0 0 1 7.8-7.5c4.3 0 7.7 3.4 7.7 7.5ZM9 12h7m-7-3h5');
    path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');
    svg.append(path);return svg;
  };
  const launcher=button('',toggle,{id:'gk-help-launch','aria-haspopup':'dialog','aria-expanded':'false','aria-controls':'gk-help-panel'});
  launcher.append(icon(),el('span',{class:'gkh-launch-label'}));
  const panel=el('dialog',{id:'gk-help-panel','aria-labelledby':'gk-help-title'});
  document.body.append(launcher,panel);
  let log=[],order=0,lastTopic='',offer=false,waiting=false,view='chat',generation=0,draft={email:'',message:''},replyTouched=false;
  let supportStatus='',sending=false,authAvailable=false,mailAttempt=null,sendEpoch=0;
  const inFlight=new Set();
  function entry(role,content,link=null){log.push({id:++order,role,content,link});if(log.length>30)log.shift();}
  function makeOffer(text){entry('assistant',text);offer=true;}
  function setLauncher(){
    const L=copy[language()];
    launcher.setAttribute('aria-label',L.open);launcher.querySelector('.gkh-launch-label').textContent=L.title;
  }
  setLauncher();
  function toggle(){
    if(panel.open){panel.close();return;}
    panel.show();
    launcher.setAttribute('aria-expanded','true');
    draw('title');
  }
  let followingLink=false;
  panel.addEventListener('close',()=>{
    launcher.setAttribute('aria-expanded','false');
    if(followingLink){followingLink=false;return;}
    launcher.focus({preventScroll:true});
  });
  panel.addEventListener('click',event=>{
    const link=event.target.closest('.gkh-stream a[href]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin)return;
    followingLink=true;panel.close();
    if(url.pathname!==location.pathname||!url.hash)return;
    requestAnimationFrame(()=>{
      if(panel.open||location.hash!==url.hash)return;
      const active=document.activeElement;
      if(active!==launcher&&active!==document.body&&active!==link)return;
      // The Blog route opens its own section or account prompt and owns its focus.
      if(url.hash==='#blog')return;
      const destination=document.getElementById(url.hash.slice(1));
      if(!destination)return;
      if(!destination.hasAttribute('tabindex'))destination.setAttribute('tabindex','-1');
      destination.focus({preventScroll:true});
    });
  });
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();panel.close();}});
  function draw(focus=''){
    const lang=language(),L=copy[lang];
    const heading=el('h2',{id:'gk-help-title',tabindex:-1},view==='support'?L.formTitle:L.title);
    const close=button('×',()=>panel.close(),{class:'gkh-icon','aria-label':L.close});
    const head=el('header',{class:'gkh-head'},el('div',{},el('p',{},L.subtitle),heading),close);
    panel.replaceChildren(head,view==='support'?supportPane(L,lang):chatPane(L,lang));
    if(focus==='title')heading.focus({preventScroll:true});
    else if(focus==='input')panel.querySelector('.gkh-input')?.focus({preventScroll:true});
  }
  function paintLog(){
    const L=copy[language()],stream=panel.querySelector('.gkh-stream');
    if(!stream)return;
    const near=stream.scrollHeight-stream.scrollTop-stream.clientHeight<100;
    const start=stream.childElementCount===0;
    const shown=new Set(log.map(x=>String(x.id)));
    for(const old of [...stream.children])if(!shown.has(old.dataset.entry))old.remove();
    const inDom=new Set([...stream.children].map(row=>row.dataset.entry));
    for(const item of log){
      if(inDom.has(String(item.id)))continue;
      const line=el('li',{class:'gkh-message gkh-'+item.role,'data-entry':item.id},el('p',{},item.content));
      if(item.link)line.append(el('a',{href:item.link.href},item.link.label));
      stream.append(line);
    }
    if(waiting)stream.append(el('li',{class:'gkh-message gkh-assistant'},L.waiting));
    if(offer)stream.append(el('li',{class:'gkh-message gkh-assistant'},el('p',{},L.offer),
      el('div',{class:'gkh-buttons'},button(L.yes,()=>showSupport(),{class:'gkh-primary'}),button(L.no,()=>{
        offer=false;entry('assistant',L.declined);paintLog();panel.querySelector('.gkh-input')?.focus();
      }))));
    if(near||start||offer)stream.scrollTop=stream.scrollHeight;
  }
  function chatPane(L,lang){
    const shortcuts=el('div',{class:'gkh-shortcuts'},L.ui.map(q=>button(q,()=>ask(q))));
    const stream=el('ol',{class:'gkh-stream',role:'log','aria-live':'polite','aria-relevant':'additions text'});
    const input=el('textarea',{class:'gkh-input',name:'message','aria-label':L.ask,placeholder:L.ask,rows:2,maxlength:800,autocomplete:'off'});
    const submit=el('button',{type:'submit',class:'gkh-primary'},L.send);
    const form=el('form',{class:'gkh-compose'},input,submit);
    form.addEventListener('submit',e=>{e.preventDefault();if(!waiting&&input.value.trim()){const question=input.value;input.value='';ask(question);}});
    input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}});
    if(!log.length)entry('assistant',L.intro);
    const wrap=el('div',{class:'gkh-content'},el('p',{class:'gkh-guide'},L.playing),shortcuts,stream,form,
      el('p',{class:'gkh-privacy'},canChat?L.network+' '+L.secret:L.secret));
    queueMicrotask(paintLog);
    return wrap;
  }
  async function post(body,bearer){
    const headers={'content-type':'application/json'};
    if(/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.anonKey||''))headers.apikey=config.anonKey;
    if(bearer)headers.Authorization='Bearer '+bearer;
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);
    inFlight.add(abort);
    try {
      const r=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',headers,body:JSON.stringify(body),signal:abort.signal});
      if(!r.ok)throw Error('http');
      return await r.json();
    }finally{clearTimeout(timer);inFlight.delete(abort);}
  }
  async function verifiedToken(){
    const account=await window.GKDeviceAuth.account();
    const {data,error}=await account.api.auth.getSession();
    if(error||!data?.session?.access_token||data.session.user.id!==account.id||window.GKDeviceAuth.session()?.kind!=='member')throw Error('member_required');
    return data.session.access_token;
  }
  async function ask(raw){
    if(waiting||view!=='chat')return;
    const msg=String(raw).trim().slice(0,800);if(!msg)return;
    const lang=language(),L=copy[lang],expanded=normalize(msg);
    const history=log.filter(row=>row.content).slice(-6).map(({role,content})=>({role,content:redact(content).slice(0,500)}));
    entry('user',msg);offer=false;
    if(unresolved.test(expanded)){if(!lastTopic)lastTopic=msg;makeOffer(L.unresolved);paintLog();return;}
    lastTopic=msg;
    const answer=faq[1].pattern.test(expanded)?faq[1]:faq.find(x=>x.pattern.test(expanded));
    if(answer){entry('assistant',answer[lang],{href:answer.href,label:answer[lang+'Link']});paintLog();return;}
    if(!canChat||window.GKDeviceAuth?.session()?.kind!=='member'){makeOffer(L.unknown);paintLog();return;}
    const marker=generation;
    waiting=true;paintLog();
    try {
      const token=await verifiedToken();
      if(marker!==generation)return;
      const result=await post({action:'chat',message:redact(msg).slice(0,1000),history,lang},token);
      if(marker!==generation)return;
      if(typeof result.answer==='string'&&result.answer.trim())entry('assistant',result.answer.trim().slice(0,1800));
      else if(result.needsSupport!==true)throw Error('invalid answer');
      if(result.needsSupport===true)offer=true;
    }catch{if(marker===generation)makeOffer(L.unknown);}
    finally{if(marker===generation){waiting=false;paintLog();}}
  }
  async function showSupport(){
    view='support';offer=false;supportStatus='';draft.message=draft.message||lastTopic;const mark=++generation;
    authAvailable=false;
    draw('title');
    if(window.GKDeviceAuth?.session()?.kind!=='member')return;
    try {
      const account=await window.GKDeviceAuth.account();
      if(view!=='support'||mark!==generation)return;
      authAvailable=true;
      const mail=panel.querySelector('[name="support-reply"]');
      if(!replyTouched&&!draft.email){draft.email=account.email;if(mail)mail.value=draft.email;}
      syncSupportControls();
    }catch{/* A missing or invalid account is not a verified session. */}
  }
  const supportNotice=L=>supportStatus?L[supportStatus]:!canMail?L.sendOff:authAvailable?'':L.memberRequired;
  function syncSupportControls(){
    if(view!=='support')return;
    const send=panel.querySelector('[data-gkh-send]'), status=panel.querySelector('.gkh-send-status');
    if(send)send.disabled=!canMail||!authAvailable||sending;
    if(status)status.textContent=supportNotice(copy[language()]);
    for(const input of panel.querySelectorAll('[name="support-reply"], [name="support-message"]'))input.readOnly=sending;
    const back=panel.querySelector('[data-gkh-back]');if(back)back.disabled=sending;
  }
  function supportPane(L,lang){
    const reply=el('input',{type:'email',name:'support-reply',maxlength:254,autocomplete:'email',required:true,readonly:sending});
    reply.value=draft.email;
    const message=el('textarea',{name:'support-message',rows:5,maxlength:2000,required:true,readonly:sending});
    message.value=draft.message;
    reply.addEventListener('input',()=>{replyTouched=true;draft.email=reply.value;});
    message.addEventListener('input',()=>{draft.message=message.value;});
    const notice=el('p',{class:'gkh-send-status',role:'status','aria-live':'polite'},supportNotice(L));
    const send=el('button',{type:'submit',class:'gkh-primary','data-gkh-send':'',disabled:!canMail||!authAvailable||sending},L.sendMail);
    const copyMsg=button(L.copyMail,async()=>{
      if(!message.value.trim()){message.focus();return;}
      try{await navigator.clipboard.writeText(message.value);notice.textContent=L.copied;}
      catch{message.focus();message.select();notice.textContent=L.manual;}
    });
    const form=el('form',{class:'gkh-support'},
      el('label',{},L.to,el('input',{value:destination,readonly:true,autocomplete:'off'})),
      el('label',{},L.email,reply),el('label',{},L.message,message),
      el('a',{href:lang==='en'?'/yasal/#english':'/yasal/'},L.privacy),el('p',{class:'gkh-privacy'},L.secret),notice,
      el('div',{class:'gkh-buttons'},send,copyMsg,button(L.back,()=>{view='chat';generation++;waiting=false;draw('input');},{'data-gkh-back':'',disabled:sending})));
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(!canMail||!authAvailable||sending||!draft.email.trim()||!draft.message.trim())return;
      const email=draft.email.trim(),messageText=draft.message.trim(),mark=generation;
      if(!mailAttempt||mailAttempt.email!==email||mailAttempt.message!==messageText){
        mailAttempt={id:crypto.randomUUID(),email,message:messageText,at:Date.now()};
      }else if(Date.now()-mailAttempt.at>23*60*60*1000){
        supportStatus='retryExpired';syncSupportControls();
        return;
      }
      const request={action:'support',requestId:mailAttempt.id,email,message:messageText,lang};
      const sendMark=++sendEpoch;
      sending=true;supportStatus='submitting';syncSupportControls();
      try{
        const token=await verifiedToken();
        if(mark!==generation)return;
        const result=await post(request,token);
        if(result?.ok!==true)throw Error('not accepted');
        if(mark===generation){
          supportStatus='sent';draft.message='';mailAttempt=null;
          const current=panel.querySelector('[name="support-message"]');if(current)current.value='';
        }
      }catch(err){if(mark===generation)supportStatus=err?.message==='member_required'?'memberRequired':'error';}
      finally{if(sendMark===sendEpoch){sending=false;syncSupportControls();}}
    });
    return form;
  }
  new MutationObserver(()=>{setLauncher();if(panel.open)draw();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  document.addEventListener('gk:device-session',()=>{
    ++generation; ++sendEpoch;
    for(const abort of inFlight)abort.abort();
    inFlight.clear();
    log=[];order=0;lastTopic='';offer=false;waiting=false;view='chat';
    draft={email:'',message:''};replyTouched=false;supportStatus='';sending=false;authAvailable=false;mailAttempt=null;
    // Also remove the closed dialog's rendered private data.
    if(panel.open)draw('title');else panel.replaceChildren();
  });
})();
