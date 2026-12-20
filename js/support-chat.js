/* QuaTro AI chat and optional support intake. Messages live only in this page. */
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
  const canChat=!!endpoint&&config.aiEnabled===true&&window.isSecureContext,canMail=!!endpoint&&config.mailEnabled===true&&window.isSecureContext;
  const copy={
    tr:{title:'QuaTro',subtitle:'Portföy asistanı',ask:'Bir mesaj yaz',send:'Gönder',bubble:'Yardım Lazım Mı?',open:'QuaTro ile sohbeti aç',close:'Kapat',waiting:'Yanıt hazırlanıyor…',
      playing:'QuaTro portföy, tablet, Blog ve iletişim hakkında yanıt verebilir.',secret:'Parola, doğrulama kodu veya kişisel bilgi paylaşma.',
      intro:'Merhaba, ben QuaTro! Sana nasıl yardımcı olabilirim?',
      offline:'Yapay zekâ sohbeti şu anda açık değil.',
      signIn:'Sohbet etmek için e-postası doğrulanmış hesabınla Tablete giriş yap.',
      tablet:'Tablete git',contact:'İletişim',clear:'Sohbeti temizle',
      network:'Gönderdiğin mesaj ve yakın sohbet geçmişi, yanıt üretmek için OpenAI’a iletilir.',
      unknown:'Şu anda yanıt alamadım. Biraz sonra tekrar deneyebilirsin.',
      offer:'Destek formunu açayım mı?',yes:'Evet, destek formunu aç',no:'Hayır',declined:'Peki. Başka bir şey sorabilirsin.',
      formTitle:'Destek talebi',to:'Kime',email:'Yanıt e-postası',message:'Mesajın',sendMail:'Destek talebini gönder',back:'Sohbete dön',copyMail:'Metni kopyala',
      sendOff:'Destek e-postası gönderimi bu sürümde açık değil. Burada yazabilir ve metni kopyalayabilirsin. Mesajın gönderilmez.',
      memberRequired:'Göndermek için tablet veya telefondan e-postası doğrulanmış hesabına giriş yap. Metni kopyalayabilirsin.',
      copied:'Mesaj kopyalandı.',manual:'Otomatik kopyalanamadı. Seçili metni kendin kopyalayabilirsin.',sent:'Destek talebin kabul edildi. Teslimat henüz doğrulanmış değil.',error:'Destek talebi gönderilemedi. Metni kopyalayabilir veya yeniden deneyebilirsin.',submitting:'Talep gönderiliyor…',
      retryExpired:'Önceki talebin teslimatı doğrulanamadı. Aynı metni tekrar göndermeden önce destek e-postasından durumunu sor.',
      privacy:'Gizlilik bildirimi'},
    en:{title:'QuaTro',subtitle:'Portfolio assistant',ask:'Type a message',send:'Send',bubble:'Need Help?',open:'Open chat with QuaTro',close:'Close',waiting:'Preparing a reply…',
      playing:'QuaTro can answer questions about the portfolio, tablet, Blog and contact details.',secret:'Do not share passwords, verification codes or personal information.',
      intro:'Hi, I’m QuaTro! How can I help?',
      offline:'AI chat isn’t available right now.',
      signIn:'Sign into the Tablet with an email-verified account to chat.',
      tablet:'Open Tablet',contact:'Contact',clear:'Clear chat',
      network:'Your message and recent chat history are sent to OpenAI to generate a reply.',
      unknown:'I didn’t get a reply this time. You can try again in a moment.',
      offer:'Open the support form?',yes:'Yes, open support form',no:'No',declined:'Okay. You can ask me something else.',
      formTitle:'Support request',to:'To',email:'Reply email',message:'Your message',sendMail:'Send support request',back:'Back to chat',copyMail:'Copy message',
      sendOff:'Sending support email is not available in this version. You can write and copy your message here. It won’t be sent.',
      memberRequired:'Sign in on the tablet or phone with a verified account before sending. You can still copy the message.',
      copied:'Message copied.',manual:'Automatic copying didn’t work. You can copy the selected text manually.',sent:'Your support request was accepted. Delivery has not yet been confirmed.',error:'The support request could not be sent. You can copy your message or try again.',submitting:'Sending your request…',
      retryExpired:'Previous delivery could not be verified. Check with support before sending the same text again.',
      privacy:'Privacy notice'}
  };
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
  function mascot(cls){return el('img',{class:cls,src:'/img/quatro-mascot.svg',alt:'',width:84,height:117,decoding:'async'});}
  const launcher=button('',toggle,{id:'gk-help-launch','aria-haspopup':'dialog','aria-expanded':'false','aria-controls':'gk-help-panel'});
  launcher.append(el('span',{class:'gkh-launch-label'}),mascot('gkh-launch-mascot'));
  const panel=el('dialog',{id:'gk-help-panel','aria-labelledby':'gk-help-title'});
  document.body.append(launcher,panel);
  let log=[],order=0,lastTopic='',offer=false,waiting=false,view='chat',generation=0,draft={email:'',message:''},replyTouched=false;
  let supportStatus='',sending=false,authAvailable=false,mailAttempt=null,sendEpoch=0;
  const inFlight=new Set();
  function entry(role,content,link=null){log.push({id:++order,role,content,link});if(log.length>30)log.shift();}
  function setLauncher(){
    const L=copy[language()];
    launcher.setAttribute('aria-label',L.open);launcher.querySelector('.gkh-launch-label').textContent=L.bubble;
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
    const link=event.target.closest('.gkh-stream a[href], .gkh-unavailable a[href]');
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
    const head=el('header',{class:'gkh-head'},mascot('gkh-head-mascot'),el('div',{class:'gkh-heading'},el('p',{},L.subtitle),heading),close);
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
    const member=window.GKDeviceAuth?.session()?.kind==='member';
    if(!canChat||!member){
      const href=canChat?'#tablet':'#cp-screen',label=canChat?L.tablet:L.contact;
      return el('div',{class:'gkh-unavailable'},mascot('gkh-welcome-mascot'),
        el('p',{role:'status'},canChat?L.signIn:L.offline),el('a',{href},label));
    }
    const clear=button(L.clear,()=>{generation++;for(const abort of inFlight)abort.abort();inFlight.clear();log=[];waiting=false;offer=false;lastTopic='';draw('input');});
    const toolbar=el('div',{class:'gkh-toolbar'},el('p',{class:'gkh-guide'},L.playing),clear);
    const stream=el('ol',{class:'gkh-stream',role:'log','aria-live':'polite','aria-relevant':'additions text'});
    const input=el('textarea',{class:'gkh-input',name:'message','aria-label':L.ask,placeholder:L.ask,rows:2,maxlength:800,autocomplete:'off'});
    const submit=el('button',{type:'submit',class:'gkh-primary'},L.send);
    const form=el('form',{class:'gkh-compose'},input,submit);
    form.addEventListener('submit',e=>{e.preventDefault();if(!waiting&&input.value.trim()){const question=input.value;input.value='';ask(question);}});
    input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}});
    if(!log.length)entry('assistant',L.intro);
    const wrap=el('div',{class:'gkh-content'},toolbar,stream,
      el('p',{class:'gkh-privacy'},L.network+' '+L.secret+' ',el('a',{href:lang==='en'?'/yasal/#english':'/yasal/'},L.privacy)),form);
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
    if(!canChat||window.GKDeviceAuth?.session()?.kind!=='member')return;
    const lang=language(),L=copy[lang];
    const history=log.filter(row=>row.content).slice(-6).map(({role,content})=>({role,content:redact(content).slice(0,500)}));
    entry('user',msg);offer=false;
    lastTopic=msg;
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
    }catch{if(marker===generation)entry('assistant',L.unknown);}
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
