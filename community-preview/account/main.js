import './style.css';
import { authAPI, postId, records, rosterId, siteConfig } from './api.js';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const config = siteConfig(import.meta.env);
const portfolio = 'https://geylanikaragenc.com/';
const goGuest = () => h('a',{href:portfolio+'#tablet',rel:'noreferrer'},'Tablete misafir olarak devam et');

function h(tag, attrs={}, ...children) {
  const node = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) if (v !== false && v != null) node.setAttribute(k, v);
  for (const child of children.flat(Infinity)) if (child != null) node.append(child);
  return node;
}
const p = s => h('p',{},s);
const help = s => h('p',{class:'muted'},s);
const btn = (s, fn, cls='secondary') => {
  const node=h('button',{type:'button',class:cls},s);
  node.addEventListener('click',()=>task(node,fn)); return node;
};
function msg(s='') { notice.textContent=s; }
async function task(node, fn) {
  if (node.disabled) return;
  node.disabled=true; msg();
  try { await fn(); }
  catch(error) {
    const code = error?.code || error?.message;
    msg({
      confirmation_required:'E-posta doğrulaması şu an yapılandırılmamış. Bu ortamda kayıt kullanıma kapalı.',
      unverified:'Hesabını kullanmak için önce e-postanı doğrula.',
      invalid_credentials:'E-posta ya da şifre doğru değil.',
      email_not_confirmed:'Girişten önce e-postandaki doğrulama kodunu gir.',
      otp_expired:'Kod geçersiz veya süresi dolmuş. Yeni kod talep edebilirsin.',
      over_email_send_rate_limit:'Yeni kod istemeden önce biraz bekle.',
      'Public post unavailable':'Bu yazı artık paylaşılabilir değil.'
    }[code] || (error?.message === 'Public post unavailable' ? 'Bu yazı şu anda paylaşılabilir değil.' : 'İşlem tamamlanamadı. Biraz sonra tekrar dene.'));
  } finally { if (node.isConnected) node.disabled=false; }
}
function field(title, attrs, value='') {
  const input=h(attrs.type === 'textarea' ? 'textarea' : 'input',attrs);
  input.value=value;
  return h('label',{},title,input);
}
function form(fields, label, onSubmit, {clear=[]}={}) {
  const send=h('button',{type:'submit'},label);
  const node=h('form',{class:'form'},fields,send);
  node.addEventListener('submit',e=>{
    e.preventDefault();
    const values=Object.fromEntries(new FormData(node));
    for(const key of clear) {
      node.elements.namedItem(key).value='';
    }
    task(send,()=>onSubmit(values));
  });
  return node;
}
function panel(name, ...content) {
  app.replaceChildren(h('h2',{tabindex:'-1'},name),...content);
  app.querySelector('h2').focus({preventScroll:true});
}
const row = (...items) => h('div',{class:'buttons'},items);
const emailField = (value='')=>field('E-posta',{name:'email',type:'email',autocomplete:'email',required:true,maxlength:254},value);
const passwordField = signup => field('Şifre',{name:'password',type:'password',autocomplete:signup?'new-password':'current-password',required:true,minlength:signup?12:null,maxlength:128});
let A,D,user,version=0,pendingEmail='',pageName='Profil',myId=null,peer=null,profile=null;
function authenticate(mode='signin') {
  version++; user=null; myId=null; peer=null; profile=null;
  delete document.documentElement.dataset.theme;
  const controls = row(
    mode!=='signin' ? btn('Giriş yap',()=>authenticate()) : null,
    mode!=='signup' ? btn('Hesap oluştur',()=>authenticate('signup')) : null,
    mode!=='verify' ? btn('Kod doğrula',()=>authenticate('verify')) : null,
    goGuest());
  if(mode==='signup') {
    panel('Hesap oluştur', help('Adın, soyadın ve e-postan topluluğa gösterilmez. İstersen daha sonra ayrı bir görünen ad seçebilirsin.'),
      h('a',{href:'./aydinlatma.html'},'Veri kullanımını kayıt olmadan önce incele'),
      form([field('Ad',{name:'first_name',autocomplete:'given-name',required:true,maxlength:60}),
        field('Soyad',{name:'last_name',autocomplete:'family-name',required:true,maxlength:60}),emailField(),passwordField(true)],
        'E-postama kod gönder',async v=>{
          const first_name=v.first_name.trim(),last_name=v.last_name.trim(),email=v.email.trim();
          if (!first_name||!last_name) return msg('Ad ve soyad boş olamaz.');
          await A.signup({first_name,last_name,email,password:v.password});
          pendingEmail=email;
          authenticate('verify');
          msg('Bu adres kayıt için uygunsa doğrulama kodu gönderildi. Gelen kutunu kontrol et.');
        },{clear:['password']}),controls);
  } else if(mode==='verify') {
    panel('E-postanı doğrula',help('Kayıt olduğun e-postayı ve gelen kodu gir.'),
      form([emailField(pendingEmail),field('Doğrulama kodu',{name:'token',autocomplete:'one-time-code',inputmode:'numeric',pattern:'[0-9]{6,10}',maxlength:10,required:true})],
        'Kodu doğrula',async ({email,token})=>{
          await signedIn((await A.verify(email.trim(),token)).user);
        },{clear:['token']}),row(btn('Yeni kod iste',async ()=>{
          const input=app.querySelector('input[name=email]');
          if(!input.reportValidity()) return;
          await A.resend(input.value.trim());
          msg('Bu adres doğrulamaya uygunsa yeni kod gönderildi.');
        }),controls));
  } else {
    panel('Üye girişi',help('Kişisel ayarların ve kayıtlı oyun ilerlemen hesabında kalır. Üye olmadan da tableti gezebilirsin.'),
      form([emailField(),passwordField(false)],'Giriş yap',async ({email,password})=>{
        await signedIn((await A.signin({email:email.trim(),password})).user);
      },{clear:['password']}),controls);
  }
}
async function signedIn(identity) {
  if (!identity?.email_confirmed_at || identity.is_anonymous) return authenticate();
  user=identity; pendingEmail=''; pageName='Profil'; peer=null;
  await show();
}
const tabs=['Profil','Ayarlar','Oyunlar','Topluluk'];
const themes={dark:'Karanlık',light:'Aydınlık',accessible:'Yüksek kontrast',neon:'Neon'};
function setTheme(theme) { document.documentElement.dataset.theme=Object.hasOwn(themes,theme)?theme:'dark'; }
function page(title, ...content) {
  panel(title,
    h('nav',{class:'nav','aria-label':'Hesap bölümleri'},
       tabs.map(name=>{
         const b=btn(name,async()=>{pageName=name; peer=null; await show();});
         if(name===pageName)b.setAttribute('aria-current','page');
         return b;
       }),
       btn('Çıkış yap',async()=>{await A.signout(); authenticate(); msg('Çıkış yapıldı.');}),
       goGuest()),
    ...content);
}
function emptyList(items, fallback) { return items.length ? h('ul',{class:'entries'},items.map(i=>h('li',{},i))) : help(fallback); }
function datetime(date) { return new Date(date).toLocaleString('tr-TR'); }
function setupProfile() {
  return form([field('Toplulukta görünecek ad',{name:'alias',required:true,minlength:2,maxlength:40},profile?.display_name||'')],'Görünen adı kaydet',async ({alias})=>{
    alias=alias.trim();
    if(alias.length<2 || /[@<>]/.test(alias)) return msg('E-posta yerine en az iki harfli bir takma ad yaz.');
    await D.saveProfile(alias); await show(); msg('Görünen ad kaydedildi.');
  });
}
async function show() {
  if(!user) return authenticate();
  const now=++version;
  const still=()=>now===version && !!user;
  const uid=user.id;
  page(pageName,help('Yükleniyor…'));
  try {
    const settings=(await D.settings(uid))?.settings || {};
    if(!still())return;
    setTheme(settings.theme);

    if(pageName==='Profil') {
      myId=await D.current();
      const current=myId?await D.profile(myId):null;
      if(!still())return;
      profile=current;
      page('Profil',
        p('Hoş geldin, '+(user.user_metadata?.first_name||'ziyaretçi')+'.'),
        h('dl',{},h('dt',{},'Özel hesap e-postası'),h('dd',{},user.email)),
        setupProfile(),
        myId ? p(h('span',{},'Topluluk davet kodun: ',h('code',{},myId))) : help('Arkadaş eklemek için önce bir görünen ad kaydet.'),
        help('Toplulukta yalnızca görünen adın paylaşılır. Davet kodunu istediğin kişilere gönder; hesabın e-postasını göndermene gerek yok.'));
    } else if(pageName==='Ayarlar') {
      const choice=h('select',{name:'theme'},Object.entries(themes).map(([value,label])=>
        h('option',{value,selected:settings.theme===value?true:null},label)));
      page('Ayarlar',
        help('Bu seçim yalnızca hesap alanını etkiler ve hesabında saklanır.'),
        form([h('label',{},'Hesap alanı teması',choice)],'Ayarları kaydet',async ({theme})=>{
          if(!Object.hasOwn(themes,theme))return;
          await D.saveSettings(uid,{theme}); setTheme(theme); msg('Ayarlar kaydedildi.');
        }));
    } else if(pageName==='Oyunlar') {
      const [scores,ach]=await Promise.all([D.scores(uid),D.achievements(uid)]);
      if(!still())return;
      page('Oyunlar', help('Hesabına bağlı oyunlar buraya skor ve başarım gönderir. Portföydeki mevcut oyunların skor aktarımı henüz bağlı değil.'),
        h('h3',{},'Skorlar'),emptyList(scores.map(s=>p(s.game_key+' · '+s.score)), 'Kaydedilmiş skor yok.'),
        h('h3',{},'Başarımlar'),emptyList(ach.map(a=>p(a.achievement_key+' · '+datetime(a.unlocked_at))), 'Kaydedilmiş başarım yok.'));
    } else {
      await community(still);
    }
  } catch (e) {
    if(!still())return;
    page(pageName,p('Bu alanı şu anda yükleyemedik.'),btn('Tekrar dene',show)); throw e;
  }
}
function action(label,kind,id) {
  return btn(label,async ()=>{await D.relation(kind,id); await show(); msg('Güncellendi.');});
}
async function community(still) {
  const id=await D.current();
  if(!still())return;
  if(!id) {
    page('Topluluk',help('Davet göndermek ve mesajlaşmak için önce bir görünen ad seç.'),setupProfile()); return;
  }
  myId=id;
  const [relationships,blocks]=await Promise.all([D.links(),D.blocks(id)]);
  const visible=[];
  for (const r of relationships) {
    const other=r.requester===id?r.recipient:r.requester;
    visible.push({r,other});
  }
  const names=await Promise.all(visible.map(({other})=>D.profile(other)));
  if(!still())return;
  const outgoing=form([field('Arkadaşının davet kodu',{name:'target',required:true,maxlength:36})],
    'Arkadaşlık isteği gönder',async ({target})=>{
      target=target.trim();
      if(!rosterId.test(target)||target===id) return msg('Geçerli bir arkadaş davet kodu gir.');
      await D.relation('request',target); await show(); msg('Arkadaşlık isteği gönderildi.');
    });
  if(peer) {
    const selected=visible.find(({r,other})=>other===peer && r.state==='accepted');
    if(selected) {
      await thread(selected.r,peer,names[visible.indexOf(selected)]?.display_name||'Üye',still); return;
    }
    peer=null;
  }
  const entries=visible.map(({r,other},i)=>{
    const name=names[i]?.display_name || 'Topluluk üyesi';
    const actions = r.state==='accepted' ? [
      btn('Mesajlaş',async ()=>{peer=other; await show();}),action('Bağlantıyı kaldır','remove',other)
    ] : r.recipient===id ? [action('Kabul et','accept',other),action('Reddet','decline',other)] : [action('İsteği geri çek','cancel',other)];
    return [h('strong',{},name),help(r.state==='accepted'?'Arkadaş':r.recipient===id?'Gelen istek':'Gönderilen istek'),row(actions,action('Engelle','block',other))];
  });
  page('Topluluk',help('Davet koduyla arkadaş ekle. Mesajlaşmak için karşılıklı onay gerekir.'),
    p(h('span',{},'Davet kodun: ',h('code',{},id))),
    outgoing,
    h('h3',{},'Arkadaşlar ve istekler'),emptyList(entries,'Henüz bir bağlantın yok.'),
    h('h3',{},'Engellenenler'),emptyList(blocks.map(b=>row(h('code',{},b.blocked),action('Engeli kaldır','unblock',b.blocked))), 'Engellenen üye yok.'));
}
async function catalogue() {
  try {
    const response = await fetch('/public-posts.json',{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok) return new Map();
    const json=await response.json();
    const entries=Array.isArray(json)?json:json.posts;
    if (!Array.isArray(entries)) return new Map();
    return new Map(entries.filter(x=>x && postId.test(x.id) && x.kind !== 'note' && typeof x.title==='string').map(x=>[x.id,x.title]));
  } catch { return new Map(); }
}
async function thread(r, other, name, still) {
  const [messages,latest]=await Promise.all([D.messages(r.id),catalogue()]);
  if(!still())return;
  const items=messages.toReversed().map(m=>h('article',{class:'message'},
    h('header',{},(m.sender===myId?'Sen':name)+' · '+datetime(m.created_at)),
    m.body?p(m.body):null,
    m.post_ref?(latest.has(m.post_ref)?h('a',{href:portfolio+'#yazi-'+encodeURIComponent(m.post_ref),target:'_blank',rel:'noopener noreferrer'},latest.get(m.post_ref)):help('Paylaşılan yazıya şu an erişilemiyor.')):null));
  const options=h('select',{name:'post'},h('option',{value:''},'Yazı ekleme'),[...latest].map(([id,title])=>h('option',{value:id}, title)));
  page('Topluluk',row(btn('← Arkadaşlara dön',async()=>{peer=null;await show();}),btn('Yenile',show)),
    h('h3',{},name+' ile sohbet'),emptyList(items,'Henüz mesaj yok.'),
    form([field('Mesaj',{name:'body',type:'textarea',rows:4,maxlength:2000}),
      h('label',{},'Herkese açık blog yazısı',options)],'Gönder',async ({body,post})=>{
      body=body.trim(); if(!body&&!post) return msg('Mesaj yaz ya da bir blog yazısı seç.');
      if(post&&(!postId.test(post)||!latest.has(post))) return msg('Bu yazı paylaşıma açık değil.');
      await D.send(other,body||null,post||null); await show(); msg('Gönderildi.');
    }));
}
if(config) {
  try {
    const {createClient}=await import('@supabase/supabase-js');
    const client=createClient(config.url, config.key,{
      auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:true,flowType:'pkce'}
    });
    A=authAPI(client.auth); D=records(client);
    authenticate();
  } catch { msg('Topluluk şu anda başlatılamadı.'); }
}
