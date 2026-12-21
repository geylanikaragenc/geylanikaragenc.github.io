/* One verified site session for both devices; no credentials in web storage. */
(() => {
  'use strict';
  const MIN_PASSWORD=8;
  const opts=window.GKDeviceAuthConfig||{};
  const policy=(()=> {
    try {
      const url=new URL(opts.url);
      if(opts.enabled!==true||!window.isSecureContext||url.protocol!=='https:'||
         !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)||url.port||url.username||url.password||
         url.pathname!=='/'||url.search||url.hash||!/^sb_publishable_[\w-]+$/.test(opts.publishableKey||''))return null;
      return Object.freeze({url:url.origin,key:opts.publishableKey});
    }catch{return null;}
  })();
  let info=null,memberId=null,pendingClient=null,busy=false,generation=0,phoneAvatar='';
  const avatarValue=value=>value==='masculine'||value==='feminine'?value:'';
  const keyOf=err=>err?.code||err?.message||'';
  const i18n={
    tr:{login:'Giriş yap',register:'Kayıt ol',verify:'E-postanı doğrula',back:'Blog',
      authOff:'Hesap girişi şu anda kapalı',noData:'Önizleme: Bu alanlar kapalı. Hiçbir hesap bilgisi toplanmaz.',shared:'Site, tablet ve telefon aynı oturumu kullanır. Oturum bu sayfa açıkken geçerlidir.',
      first:'Ad',last:'Soyad',email:'E-posta',pw:'Şifre',otp:'E-postadaki kod',request:'Doğrulama kodu gönder',resend:'Yeni kod iste',
      otpNote:'Kayıt sırasında kullandığın e-postaya gelen kodu gir. Kod gelmediyse gelen ve istenmeyen kutularına bak.',privacy:'Gizlilik bildirimi',
      submitNote:'Bilgiler, giriş ve doğrulama için hesap hizmetine gönderilir.',busy:'İşlem sürüyor…',generic:'İşlem tamamlanamadı. Biraz sonra tekrar dene.',invalid_credentials:'E-posta veya şifre doğru değil.',
      email_not_confirmed:'Hesabı kullanmak için e-posta doğrulama kodunu gir.',otp_expired:'Kod geçersiz ya da süresi dolmuş. Yeni kod isteyebilirsin.',
      over_email_send_rate_limit:'Yeni kod istemeden önce biraz bekle.',over_request_rate_limit:'Çok fazla deneme yapıldı. Biraz bekle.',
      unverified:'E-posta doğrulaması tamamlanmadan giriş açılamaz.',confirm_required:'Bu ortamda e-posta doğrulaması doğru yapılandırılmamış. Kayıt kullanıma kapalı.',
      sent:'Adres doğrulamaya uygunsa bir kod gönderildi.',firstLastMissing:'Ad ve soyadı gir.',workingElsewhere:'Diğer cihazdaki hesap işleminin bitmesini bekle.'},
    en:{login:'Sign in',register:'Create account',verify:'Verify your email',back:'Blog',
      authOff:'Account access is unavailable',noData:'Preview: these fields are disabled. No account information is collected.',shared:'The site, tablet and phone share this session while this page is open.',
      first:'First name',last:'Last name',email:'Email',pw:'Password',otp:'Code from email',request:'Send verification code',resend:'Request another code',
      otpNote:'Enter the code sent to the email you signed up with. Check your inbox and spam folder.',privacy:'Privacy notice',
      submitNote:'Your details are sent to the account service for sign-in and verification.',busy:'Working…',generic:'This could not be completed. Try again in a moment.',invalid_credentials:'That email or password is not correct.',
      email_not_confirmed:'Verify your email before using your account.',otp_expired:'The code is invalid or expired. You can ask for another one.',
      over_email_send_rate_limit:'Wait a moment before requesting another code.',over_request_rate_limit:'Too many attempts. Wait a moment.',
      unverified:'You need to verify your email before you can sign in.',confirm_required:'Email confirmation is not configured correctly here. Registration is unavailable.',
      sent:'If the address is eligible for verification, a code was sent.',firstLastMissing:'Enter both names.',workingElsewhere:'Wait for the account request on the other device.'}
  };
  Object.assign(i18n.tr,{
    forgot:'Şifremi unuttum',reset:'Şifre sıfırlama',resetNote:'Hesabına bağlı e-posta adresini gir. Gelen bağlantı sitede yeni şifre ekranını açar.',
    sendLink:'Sıfırlama bağlantısı gönder',linkSent:'Bu adresle bir hesap varsa sıfırlama bağlantısı gönderildi. Spam klasörünü de kontrol et.',
    renew:'Yeni şifre oluştur',newPassword:'Yeni şifre',repeat:'Yeni şifre onayı',savePassword:'Şifreyi güncelle',
    changeNote:'En az 8 karakter kullan. İki alana da aynı şifreyi yaz.',mismatch:'Şifreler eşleşmiyor. İki alanı kontrol et.',
    changed:'Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.',badLink:'Bu bağlantı geçersiz, kullanılmış veya süresi dolmuş. Yeni bir bağlantı iste.',
    same_password:'Öncekinden farklı bir şifre belirle.',weak_password:'Daha güçlü bir şifre seç. En az 8 karakter kullan.',
    account:'Hesap',close:'Kapat',returnToLogin:'Girişe dön',
    avatar:'Avatar görünümü (isteğe bağlı)',avatarNone:'Belirtmek istemiyorum',avatarMale:'Erkek avatar',avatarFemale:'Kadın avatar',
    kvkk:'KVKK',generalPrivacy:'Gizlilik',read:'KVKK ve gizlilik bildirimlerini okudum.',readNeeded:'Kayıt olmak için gizlilik bildirimini oku ve kutuyu işaretle.',
    syncTitle:'Hesap eşitleme izni',syncChoice:'Uygulama verilerimin hesabımla eşitlenmesine izin veriyorum (isteğe bağlı).',
    syncNote:'İzin vermesen de kayıt olabilirsin. İzni Ayarlar → Veri izni bölümünden değiştirebilirsin.',
    otp:'6 haneli doğrulama kodu',signupHint:'Şifren en az 8 karakter olmalı. E-postana 6 haneli bir kod göndereceğiz.',
    otpNote:'E-postana gelen 6 haneli kodu gir. Gerekirse spam klasörünü kontrol et.',badCode:'Kod 6 rakamdan oluşmalı.'
  });
  Object.assign(i18n.en,{
    forgot:'Forgot password?',reset:'Reset password',resetNote:'Enter your account email. The link opens the new password form on the site.',
    sendLink:'Send reset link',linkSent:'If an account exists, a reset link has been sent. Check your spam folder too.',
    renew:'Create a new password',newPassword:'New password',repeat:'Confirm new password',savePassword:'Update password',
    changeNote:'Use at least 8 characters. Enter the same password twice.',mismatch:'The passwords do not match. Check both fields.',
    changed:'Your password has been updated. Sign in with the new password.',badLink:'This link is invalid, expired or already used. Request a new link.',
    same_password:'Choose a different password.',weak_password:'Choose a stronger password with at least 8 characters.',
    account:'Account',close:'Close',returnToLogin:'Back to sign-in',
    avatar:'Avatar appearance (optional)',avatarNone:'Prefer not to say',avatarMale:'Masculine avatar',avatarFemale:'Feminine avatar',
    kvkk:'KVKK notice',generalPrivacy:'Privacy',read:'I have read the KVKK and privacy notices.',readNeeded:'To create an account, read the privacy notice and check the box.',
    syncTitle:'Account sync permission',syncChoice:'Allow my app data to sync with my account (optional).',
    syncNote:'You can register without giving permission. Change your choice under Settings → Data permission.',
    otp:'6-digit verification code',signupHint:'Use at least 8 characters. We will email you a 6-digit code.',
    otpNote:'Enter the 6-digit code from your email. Check your spam folder too.',badCode:'Enter exactly 6 digits.'
  });
  // Greeting only. User metadata never grants an account, role, or permission.
  function cleanName(value,limit=64) {
    if(typeof value!=='string')return '';
    const text=value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,'').trim().replace(/\s+/gu,' ');
    return text.includes('@')?'':Array.from(text).slice(0,limit).join('');
  }
  const metadataName=(user,key)=>cleanName(user?.user_metadata?.[key]);
  function memberName(user) {
    const data=user?.user_metadata;
    const first=metadataName(user,'first_name')||metadataName(user,'given_name')||metadataName(user,'firstName');
    const last=metadataName(user,'last_name')||metadataName(user,'family_name')||metadataName(user,'lastName');
    if(first&&last)return first+' '+last;
    // Keep older full names intact: a space does not distinguish given names from surnames.
    return cleanName(data?.full_name,129)||cleanName(data?.name,129);
  }
  const verified=u=>!!(u?.id&&u.email&&u.email_confirmed_at&&!u.is_anonymous);
  function update(next) {
    info=next?Object.freeze(next):null;
    if(!next){memberId=null;phoneAvatar='';window.GKAccountState?.clear();}
    document.dispatchEvent(new CustomEvent('gk:device-session',{detail:info}));
  }
  function acceptMember(user) {
    memberId=user.id;phoneAvatar=avatarValue(user?.user_metadata?.phone_avatar);
    update({kind:'member',label:metadataName(user,'first_name'),surname:metadataName(user,'last_name'),fullName:memberName(user)});
  }
  // This is only the current verified member's own missing display name.
  async function saveWelcomeName(first,last) {
    const first_name=cleanName(first), last_name=cleanName(last);
    const current=info, id=memberId, rev=generation;
    const stillCurrent=()=>info===current&&memberId===id&&generation===rev;
    if(!first_name||!last_name)throw Error('firstLastMissing');
    if(!id||current?.kind!=='member'||current.fullName||busy)throw Error('member_required');
    busy=true;
    try {
      const api=await client();
      const {data,error}=await api.auth.getUser(),user=data?.user;
      if(error||!stillCurrent()||!verified(user)||user.id!==id)throw Error('member_required');
      if(memberName(user)){acceptMember(user);return;}
      const result=await api.auth.updateUser({data:{first_name,last_name}});
      const saved=result.data?.user;
      if(result.error||!stillCurrent()||!verified(saved)||saved.id!==id||
         metadataName(saved,'first_name')!==first_name||metadataName(saved,'last_name')!==last_name)throw Error('name_not_saved');
      acceptMember(saved);
    }finally{busy=false;}
  }
  // Cosmetic account preference, not a gender field and never an authorization input.
  async function saveAvatar(value){
    if(value!==''&&!avatarValue(value))throw Error('invalid_avatar');
    const id=memberId, rev=generation;
    const current=()=>info?.kind==='member'&&memberId===id&&generation===rev;
    if(!id||!current()||busy)throw Error('member_required');
    if(phoneAvatar===value)return value;
    busy=true;
    try {
      const api=await client(),{data,error}=await api.auth.getUser();
      if(error||!current()||!verified(data?.user)||data.user.id!==id)throw Error('member_required');
      const result=await api.auth.updateUser({data:{phone_avatar:value}});
      const saved=result.data?.user;
      if(result.error||!current()||!verified(saved)||saved.id!==id||
         avatarValue(saved.user_metadata?.phone_avatar)!==value)throw Error('avatar_not_saved');
      phoneAvatar=value;
      document.dispatchEvent(new Event('gk:phone-avatar'));
      return value;
    }finally{busy=false;}
  }
  async function client() {
    if(!policy)throw Error('disabled');
    if(!pendingClient)pendingClient=import('./vendor/supabase-js-2.120.1.mjs').then(({createClient})=>{
      const api=createClient(policy.url,policy.key,{auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:true,flowType:'pkce'}});
      api.auth.onAuthStateChange((event,s)=>{
        if(info?.kind==='member'&&(event==='SIGNED_OUT'||(event==='TOKEN_REFRESHED'&&!verified(s?.user))))update(null);
      });
      return api;
    }).catch(err=>{pendingClient=null;throw err;});
    return pendingClient;
  }
  async function discard(api){return await api.auth.signOut({scope:'local'});}
  async function signOut(){
    generation++;
    const member=info?.kind==='member';
    update(null);
    if(member&&pendingClient){
      try {const r=await discard(await pendingClient);return !r.error;}
      catch{return false;}
    }
    return true;
  }
  function node(tag,props={},...children){
    const out=document.createElement(tag);
    for(const [key,value]of Object.entries(props))if(value!=null)out.setAttribute(key,String(value));
    out.append(...children.flat(Infinity).filter(x=>x!==null&&x!==undefined));
    return out;
  }
  function present(host,{lang='tr',onAuthorized,onCancel,recovery=null,site=false}={}){
    const isEnglish=lang==='en',L=i18n[isEnglish?'en':'tr'];
    let alive=true,waiting=false,emailCache='',resetClient=null,signupChoice=null;
    const wrap=node('div',{class:'gka-shell',lang:isEnglish?'en':'tr'});
    const message=node('p',{class:'gka-status',role:'status','aria-live':'polite'});
    const show=text=>{if(alive){message.textContent=text;if(text&&text!==L.busy&&message.isConnected)message.scrollIntoView({block:'nearest'});}};
    const forgetReset=()=>{
      recovery=null;
      const temp=resetClient;resetClient=null;
      if(temp)void discard(temp).catch(()=>{});
    };
    const cleanup=()=>{alive=false;forgetReset();emailCache='';signupChoice=null;if(wrap.parentNode===host)host.replaceChildren();};
    const grant=()=>{if(alive&&info?.kind==='member'){const access=info;cleanup();onAuthorized?.(access);}};
    const cancel=()=>{if(!waiting){cleanup();onCancel?.();}};
    const button=(label,action,cls='')=>{
      const b=node('button',{type:'button',class:cls},label);
      b.addEventListener('click',()=>{if(alive&&!waiting)action();});return b;
    };
    const inp=(label,attrs,value='')=>{
      const i=node('input',attrs);i.value=value;
      if(i.type!=='password')return node('label',{},label,i);
      if(attrs.autocomplete==='new-password'){
        i.addEventListener('input',()=>{
          const short=i.value.length>0&&Array.from(i.value).length<MIN_PASSWORD;
          i.setCustomValidity(short?L.weak_password:'');
        });
      }
      const kind=attrs.name==='confirm'?'confirm':label===L.newPassword?'new':'password';
      const field=GKPassword.attach(i,lang,kind);
      return node('div',{class:'gk-secret-field'},node('label',{for:i.id},label),field);
    };
    const email=()=>inp(L.email,{name:'email',type:'email',autocomplete:'email',maxlength:254,required:''},emailCache);
    const pw=(make)=>inp(L.pw,{name:'password',type:'password',autocomplete:make?'new-password':'current-password',minlength:make?MIN_PASSWORD:null,maxlength:128,required:''});
    async function operation(form,callback){
      if(!alive||waiting)return;
      if(busy)return show(L.workingElsewhere);
      busy=waiting=true;
      const version=generation;
      form?.querySelectorAll('button').forEach(b=>b.disabled=true);
      show(L.busy);
      try{
        const api=await client();
        if(!alive||version!==generation)return;
        await callback(api,()=>alive&&generation===version);
      }catch(e){if(alive&&generation===version)show(L[keyOf(e)]||L.generic);}
      finally{waiting=busy=false;form?.querySelectorAll('button').forEach(b=>b.disabled=false);}
    }
    async function finish(api,result,current,signup=null){
      if(result.error)throw result.error;
      const data=result.data;
      if(!current()||!data?.session||!verified(data.user)){
        if(data?.session)await discard(api);
        if(current())throw Error('unverified');
        return;
      }
      const registrationChoice=signup?.email===String(data.user.email).trim().toLowerCase()?signup.allow:undefined;
      window.GKStorageConsent?.forMember(data.user.id,registrationChoice);
      window.GKAccountState?.start(api,data.user.id);
      acceptMember(data.user);
      grant();
    }
    async function changePassword(password,current){
      if(!resetClient){
        if(!/^[a-zA-Z0-9_-]{32,256}$/.test(recovery||''))return render('forgot',L.badLink);
        const {createClient}=await import('./vendor/supabase-js-2.120.1.mjs');
        if(!current())return;
        const temp=createClient(policy.url,policy.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'gk-reset-only'}});
        const verifiedReset=await temp.auth.verifyOtp({type:'recovery',token_hash:recovery});
        if(!current()){if(verifiedReset.data?.session)await discard(temp);return;}
        if(verifiedReset.error || !verifiedReset.data?.session || !verified(verifiedReset.data.user)){
          if(verifiedReset.data?.session)await discard(temp);
          if(verifiedReset.error?.status>=500)throw verifiedReset.error;
          return render('forgot',L.badLink);
        }
        recovery=null;resetClient=temp;
      }
      if(!current())return;
      const result=await resetClient.auth.updateUser({password});
      if(!current())return;
      if(result.error){
        if([401,403].includes(result.error.status))return render('forgot',L.badLink);
        throw result.error;
      }
      emailCache=result.data.user?.email||'';
      forgetReset();
      render('signin',L.changed);
    }
    function render(mode='signin',feedback=''){
      if(!alive)return;
      const enabled=!!policy;
      wrap.dataset.gkaState=enabled?'active':'preview';
      if(mode!=='renew')forgetReset();
      if(mode!=='verify')signupChoice=null;
      wrap.dataset.mode=mode;
      const title=node('h3',{tabindex:-1},L[{signin:'login',signup:'register',verify:'verify',forgot:'reset',renew:'renew'}[mode]]);
      const body=node('p',{class:'gka-intro'},enabled?({verify:L.otpNote,signup:L.signupHint,renew:L.changeNote,forgot:L.resetNote}[mode]||L.shared):L.noData);
      const form=node('form',{class:'gka-form',autocomplete:enabled?'on':'off'});
      const foot=node('div',{class:'gka-actions'});
      let syncEnabled=false,noticeRead=false;
      const privacyHref=isEnglish?'/yasal/uyelik/#english':'/yasal/uyelik/';
      const noticeLink=(label,href)=>node('a',{href,target:'_blank',rel:'noopener noreferrer'},label);
      const privacy=()=>noticeLink(L.privacy,privacyHref);
      const check=(name,required,change,label)=>{
        const input=node('input',{name,type:'checkbox',required:required?'':null});
        input.addEventListener('change',event=>{if(event.isTrusted)change(input.checked);});
        return node('label',{class:'gka-check'},input,node('span',{},label));
      };
      {
        if(mode==='signup')form.append(node('div',{class:'gka-name-row'},
          inp(L.first,{name:'first_name',autocomplete:'given-name',maxlength:64,required:''}),
          inp(L.last,{name:'last_name',autocomplete:'family-name',maxlength:64,required:''})));
        if(mode==='renew'){
          for(const [name,label] of [['password',L.newPassword],['confirm',L.repeat]]){
            form.append(inp(label,{name,type:'password',autocomplete:'new-password',minlength:MIN_PASSWORD,maxlength:128,required:''}));
          }
        }else form.append(email());
        if(mode==='verify')form.append(inp(L.otp,{name:'token',inputmode:'numeric',autocomplete:'one-time-code',pattern:'[0-9]{6}',minlength:6,maxlength:6,placeholder:'000000',required:''}));
        else if(mode==='signin'||mode==='signup')form.append(pw(mode==='signup'));
        if(mode==='signup'){
          const avatar=node('select',{name:'phone_avatar'},
            node('option',{value:''},L.avatarNone),
            node('option',{value:'masculine'},L.avatarMale),
            node('option',{value:'feminine'},L.avatarFemale));
          form.append(node('label',{class:'gka-avatar-choice'},L.avatar,avatar));
          form.append(check('privacy_read',true,v=>noticeRead=v,L.read));
          if(window.GKAccountState?.enabled()){
            form.append(node('fieldset',{class:'gka-sync'},node('legend',{},L.syncTitle),
              check('app_sync',false,v=>syncEnabled=v,L.syncChoice),
              node('p',{},L.syncNote),
              node('details',{},node('summary',{},isEnglish?'What syncs?':'Neler eşitlenir?'),
                node('p',{},window.GKStorageConsent?.registrationDetails(lang)))));
          }
        }
        form.append(node('button',{type:'submit',class:'gka-primary'},L[{signin:'login',signup:'request',verify:'verify',forgot:'sendLink',renew:'savePassword'}[mode]]));
        form.addEventListener('submit',event=>{
          event.preventDefault();
          if(!enabled||waiting)return;
          const values=Object.fromEntries(new FormData(form));
          if(mode==='signup'&&(!noticeRead||!values.privacy_read))return show(L.readNeeded);
          const chosenSync=mode==='signup'&&syncEnabled&&!!values.app_sync;
          if((mode==='signup'||mode==='renew')&&Array.from(values.password).length<MIN_PASSWORD){
            show(L.weak_password);form.elements.namedItem('password').focus();return;
          }
          if(mode==='renew'&&values.password!==values.confirm){
            show(L.mismatch);form.elements.namedItem('confirm').focus();return;
          }
          if(mode==='verify'&&!/^[0-9]{6}$/.test(values.token))return show(L.badCode);
          for(const secret of ['token','password','confirm'])if(form.elements.namedItem(secret))form.elements.namedItem(secret).value='';
          if(values.email)emailCache=values.email.trim();
          if(mode==='signup'&&(!values.first_name.trim()||!values.last_name.trim()))return show(L.firstLastMissing);
          operation(form,async(api,current)=>{
            if(mode==='renew')return changePassword(values.password,current);
            if(mode==='forgot'){
              const res=await api.auth.resetPasswordForEmail(emailCache);
              if(res.error && !['user_not_found','email_not_found'].includes(res.error.code))throw res.error;
              if(current())render('signin',L.linkSent);
              return;
            }
            if(mode==='signup'){
              const avatar=avatarValue(values.phone_avatar);
              const metadata={first_name:values.first_name.trim(),last_name:values.last_name.trim(),...(avatar?{phone_avatar:avatar}:{})};
              const res=await api.auth.signUp({email:emailCache,password:values.password,options:{data:metadata}});
              if(res.error)throw res.error;
              if(res.data?.session){await discard(api);throw Error('confirm_required');}
              if(current()){
                signupChoice={email:emailCache.toLowerCase(),allow:chosenSync};
                render('verify',L.sent);
              }
            } else if(mode==='verify'){
              if(signupChoice?.email!==emailCache.toLowerCase())signupChoice=null;
              const confirmed=await api.auth.verifyOtp({email:emailCache,token:values.token,type:'email'});
              await finish(api,confirmed,current,signupChoice);
            }
            else {
              const result=await api.auth.signInWithPassword({email:emailCache,password:values.password});
              if(current()&&result.error?.code==='email_not_confirmed')return render('verify',L.email_not_confirmed);
              await finish(api,result,current);
            }
          });
        });
        const go=to=>{const field=form.elements.namedItem('email');if(field)emailCache=field.value.trim();render(to);};
        if(mode==='signin')form.append(button(L.forgot,()=>go('forgot'),'gka-link'));
        if(mode==='signin')foot.append(button(L.register,()=>go('signup')));
        if(enabled&&mode==='verify')foot.append(button(L.resend,()=>{
          const field=form.elements.namedItem('email');
          if(!field.reportValidity())return;
          emailCache=field.value.trim();
          operation(form,async(api,current)=>{
            const r=await api.auth.resend({type:'signup',email:emailCache});
            if(r.error)throw r.error;
            if(current())show(L.sent);
          });
        }));
      }
      if(!enabled)form.querySelectorAll('input,select,button').forEach(el=>el.disabled=true);
      const back=site&&mode==='signin'?null:button(site?(mode==='renew'?L.close:L.returnToLogin):L.back,()=>{
        if(mode==='signin'||mode==='renew')return cancel();
        const input=form.elements.namedItem('email');
        if(input)emailCache=input.value.trim();
        render('signin');
      },'gka-back');
      if(back){
        const arrow=document.querySelector('#tb-back svg');
        back.prepend(arrow?arrow.cloneNode(true):node('span',{'aria-hidden':'true'},'‹'));
      }
      const bar=node('div',{class:'gka-bar'},back,title);
      const memory=window.GKAccountState?.enabled()&&(mode==='signin'||mode==='signup')
        ? (isEnglish?' If you allow account sync, app settings and activity are saved to your account after sign-in.':' Hesap eşitlemesine izin verirsen girişten sonra uygulama verilerin ve ayarların hesabına kaydedilir.')
        : '';
      const notice=enabled?(mode==='signup'
        ?node('div',{class:'gka-note'},node('p',{},L.submitNote),
          node('div',{class:'gka-policy-links'},noticeLink(L.kvkk,privacyHref),noticeLink(L.generalPrivacy,isEnglish?'/yasal/#english':'/yasal/')))
        :node('p',{class:'gka-note'},L.submitNote,memory,' ',privacy())):null;
      wrap.replaceChildren(...[bar,body,notice,form,message,foot].filter(Boolean));
      host.scrollTop=0; show(feedback);
      // Keep the back control below the page navigation, even with announcements open.
      const align=()=>{
        if(!alive||!bar.isConnected||host.closest('[data-tb-fullscreen],[data-cp-fullscreen]'))return;
        const device=host.closest('#tablet-dev,.cphone');
        if(!device||!bar.getClientRects().length)return;
        const top=(document.getElementById('bar')?.getBoundingClientRect().bottom||0)+8;
        const r=device.getBoundingClientRect();
        const delta=r.top-top-Math.max(0,(innerHeight-top-r.height)/2);
        if(bar.getBoundingClientRect().top<top||r.bottom>innerHeight||r.top>innerHeight*.38){
          window.scrollBy({top:delta,behavior:'instant'});
        }
      };
      requestAnimationFrame(align);
      if(document.readyState!=='complete')window.addEventListener('load',align,{once:true});
      (enabled&&(!site||mode!=='signin')?form.querySelector('input'):title).focus({preventScroll:true});
    }
    host.replaceChildren(wrap);
    if(recovery!==null)render('renew');else if(info?.kind==='member')grant();else render();
    return cleanup;
  }
  async function account(){
    if(!policy||info?.kind!=='member')throw Error('member_required');
    const start=generation,api=await client(), {data,error}=await api.auth.getUser();
    if(error||generation!==start||!verified(data?.user)||info?.kind!=='member'||data.user.id!==memberId)throw Error('member_required');
    return {api,id:data.user.id,email:data.user.email,name:memberName(data.user)};
  }
  async function blogLocalKey(){
    const id=memberId,rev=generation;
    if(!id||info?.kind!=='member')return null;
    const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gk-local-blog-profile-v1:'+id));
    if(generation!==rev||memberId!==id||info?.kind!=='member')return null;
    return 'gk-blog-local-v1:'+Array.from(new Uint8Array(raw),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function virtualIdentity(){
    const id=memberId,rev=generation;
    if(!id||info?.kind!=='member')return null;
    // One decorative account alias for both simulations; no hardware reads or raw IDs in the UI.
    const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('geylanikaragenc.com:virtual-device:v1:'+id));
    if(generation!==rev||memberId!==id||info?.kind!=='member')return null;
    const digest=[...new Uint8Array(raw)].map(n=>n.toString(16).padStart(2,'0').toUpperCase());
    const code=digest.slice(0,5).join('');
    return Object.freeze({id:'GK-'+code,ssid:'Sanal_GK_'+code.slice(0,6),mac:['02',...digest.slice(5,10)].join(':')});
  }
  const dialog=document.getElementById('site-auth'),host=document.getElementById('site-auth-host');
  const launcher=document.getElementById('site-auth-open'),close=document.getElementById('site-auth-close');
  let presentation=null,continuation=null,restore=null;
  const siteLang=()=>document.documentElement.lang==='en'?'en':'tr';
  function paintSite(){
    if(!launcher||!dialog)return;
    const L=i18n[siteLang()];
    launcher.hidden=!policy||info?.kind==='member';
    launcher.querySelector('span').textContent=L.login;
    launcher.setAttribute('aria-label',L.login);
    document.getElementById('site-auth-title').textContent=L.account;
    close.setAttribute('aria-label',L.close);
  }
  function finishSite(success){
    const callbacks=continuation,focus=restore;
    presentation?.();presentation=null;continuation=null;restore=null;
    if(dialog?.open)dialog.close();
    const target=focus?.isConnected&&focus.getClientRects().length?focus:document.querySelector('#bar .logo');
    if(success){target?.focus({preventScroll:true});callbacks?.onAuthorized?.(info);}
    else{callbacks?.onCancel?.();target?.focus({preventScroll:true});}
  }
  function openSite({returnTo=null,recovery=null,onAuthorized,onCancel}={}){
    if(!policy||!dialog||!host)return false;
    if(info?.kind==='member'){
      if(recovery!==null){void signOut().then(()=>openSite({returnTo,recovery,onAuthorized,onCancel}));return true;}
      onAuthorized?.(info);return true;
    }
    if(dialog.open&&recovery===null){
      if(onAuthorized||onCancel){continuation={onAuthorized,onCancel};restore=returnTo||restore;}
      return true;
    }
    if(busy)return false;
    if(dialog.open)finishSite(false);
    continuation={onAuthorized,onCancel};
    const active=document.activeElement;
    restore=returnTo||(active!==document.body?active:null)||launcher;
    dialog.showModal();
    presentation=present(host,{lang:siteLang(),site:true,recovery,
      onAuthorized:()=>finishSite(true),onCancel:()=>finishSite(false)});
    return true;
  }
  function dismissSite(){if(dialog?.open)finishSite(false);}
  close?.addEventListener('click',dismissSite);
  dialog?.addEventListener('cancel',event=>{event.preventDefault();dismissSite();});
  dialog?.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
  dialog?.addEventListener('close',()=>{if(!dialog.open&&presentation)finishSite(false);});
  launcher?.addEventListener('click',()=>openSite({returnTo:launcher}));
  document.addEventListener('gk:device-session',paintSite);
  new MutationObserver(paintSite).observe(document.documentElement,{attributeFilter:['lang']});
  document.addEventListener('DOMContentLoaded',()=>{
    paintSite();
    if(!dialog?.open)openSite();
  },{once:true});
  window.GKDeviceAuth=Object.freeze({enabled:!!policy,session:()=>info,fullName:()=>info?.kind==='member'?info.fullName:'',account,blogLocalKey,isCurrentMember:id=>!!id&&memberId===id&&info?.kind==='member',signOut,present,openSite,saveWelcomeName,virtualIdentity,avatar:()=>info?.kind==='member'?phoneAvatar:'',saveAvatar});
})();
