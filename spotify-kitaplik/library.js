import {CLIENT_ID} from './config.js';
import {authorize,callbackFor,endpoints,readShelf,redeem,validClient} from './oauth.js';

const notice=document.querySelector('#notice'), connect=document.querySelector('#connect'), disconnect=document.querySelector('#disconnect'), shelves=document.querySelector('#shelves');
const pendingKey='gk_spotify_oauth_pending_v1';
const levels={tracks:'Kaydedilen parçalar',albums:'Kaydedilen albümler',playlists:'Çalma listeleri'};
const redirect=callbackFor(location.origin);
const ready=validClient(CLIENT_ID)&&redirect;
let token=null,controller=null;
function say(text){notice.textContent=text;}
function el(tag,txt=''){const e=document.createElement(tag);e.textContent=txt;return e;}
function stop(text='Spotify bağlantısı bu sayfada kapatıldı.'){
  controller?.abort();controller=null;token=null;disconnect.hidden=true;connect.hidden=!ready;shelves.hidden=true;shelves.replaceChildren();
  try{sessionStorage.removeItem(pendingKey);}catch{}
  say(text);
}
disconnect.addEventListener('click',()=>stop());
connect.addEventListener('click',async()=>{
  connect.disabled=true;
  try{
    const request=await authorize(CLIENT_ID,redirect);
    sessionStorage.setItem(pendingKey,JSON.stringify(request.pending));
    location.assign(request.url);
  }catch{say('Bağlantı başlatılamadı. Bu tarayıcıda sekme depolamasına izin verildiğinden emin ol.');connect.disabled=false;}
});
async function paint(){
  controller=new AbortController();
  const signal=controller.signal;
  connect.hidden=true;disconnect.hidden=false;
  say('Spotify kitaplığın yalnızca okunuyor.');
  shelves.hidden=false;
  await Promise.all(endpoints.map(async endpoint=>{
    const card=el('article'), heading=el('h2',levels[endpoint.key]), items=el('ul'), status=el('p'), more=el('button','Daha fazla yükle');
    more.type='button';more.hidden=true;status.setAttribute('role','status');
    card.append(heading,items,status,more);shelves.append(card);
    let offset=0;
    const load=async()=>{
      more.disabled=true;
      try{
        const data=await readShelf({endpoint,token,offset,signal});
        for(const x of data.items){const row=el('li'), link=el('a',x.name);link.href=x.href;link.rel='noopener noreferrer';link.target='_blank';row.append(link);if(x.by)row.append(el('small',x.by));items.append(row);}
        status.textContent=items.children.length?'':'Bu bölüm boş.';
        offset=data.next;more.hidden=offset===null;
      }catch(e){
        if(signal.aborted)return;
        if(e.message==='http401'){stop('Spotify oturumu sona erdi. Yeniden bağlanabilirsin.');return;}
        status.textContent=e.message==='http403'?'Bu bölüm için Spotify hesabı veya uygulama izni uygun değil.':e.message==='http429'?'Spotify geçici olarak istekleri sınırladı. Bir süre sonra tekrar dene.':'Spotify’dan bu bölüm yüklenemedi.';
        more.hidden=offset===null;more.textContent='Tekrar dene';
      }finally{more.disabled=false;}
    };
    more.addEventListener('click',load);await load();
  }));
}
const params=new URL(location.href).searchParams;
const code=params.get('code'),state=params.get('state'),error=params.get('error');
if(code||error||state){
  let record=null;
  try{record=JSON.parse(sessionStorage.getItem(pendingKey)||'null');sessionStorage.removeItem(pendingKey);}catch{}
  history.replaceState(null,'',location.pathname);
  if(ready&&code&&!error){
    try{token=await redeem({client:CLIENT_ID,redirect,code,state,record});await paint();}
    catch{stop('Spotify bağlantısı doğrulanamadı. Yeniden bağlanmayı dene.');}
  }else stop(ready?'Spotify izni tamamlanmadı. Yeniden deneyebilirsin.':'Spotify kitaplığı bu önizlemede etkin değil.');
}else if(ready){connect.hidden=false;say('Spotify’da izin verdiğinde bu tarayıcı sekmesinde kitaplığını görebilirsin.');}
