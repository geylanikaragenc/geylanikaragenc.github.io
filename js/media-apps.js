const MediaApps = (() => {
  const svg = path => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+path+'</svg>';
  const providers = {
    google: { name:'Google', c:['#2775d9','#234b9d'], ic:svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'),
      search:q => queryURL('https://www.google.com/search','q',q),
      account:[['googleAccount','https://myaccount.google.com/']] },
    youtube: { name:'YouTube', c:['#e23d48','#9b1429'], ic:svg('<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/>'),
      search:q => queryURL('https://www.youtube.com/results','search_query',q), embed:youtube,
      account:[['youtubeHistory','https://www.youtube.com/feed/history'],['youtubeSite','https://www.youtube.com/']] },
    spotify: { name:'Spotify', c:['#138d53','#145740'], ic:svg('<circle cx="12" cy="12" r="10"/><path d="M6.8 10a10 10 0 0 1 10.2 1m-9.4 2a7.7 7.7 0 0 1 8.1.7m-7.2 2a5.5 5.5 0 0 1 6.2.5"/>'),
      search:q => 'https://open.spotify.com/search/'+encodeURIComponent(q), embed:spotify,
      account:[['spotifyLibrary','https://open.spotify.com/collection/playlists'],['spotifyAccount','https://www.spotify.com/account/overview/']] }
  };
  const tabletEntries = Object.entries(providers).map(([key,p]) => ({ id:'media-'+key,name:p.name,c:p.c,ic:p.ic }));
  const words = {
    tr: { query:'Ne aramak istiyorsun?', search:'{name}’da ara', tab:'Arama sonuçları ve hesap bağlantıları yalnızca seçtiğinde resmî sitede, yeni sekmede açılır.', back:'Ana ekran',
      searchMode:'Resmî arama bağlantısı', embedMode:'Resmî gömülü oynatıcı',
      official:'Resmî site ve hesabın', googleAccount:'Google Hesabım', youtubeHistory:'YouTube izleme geçmişim', youtubeSite:'YouTube’u aç',
      spotifyLibrary:'Spotify kitaplığım', spotifyAccount:'Spotify hesabım',
      googleNote:'Google oturumunu yalnızca resmî Google sayfası yönetir. Bu site giriş bilgilerini almaz.',
      youtubeNote:'Google hesabınla YouTube’da oturum açıp geçmişinden videoları bulabilirsin. İzleme ilerlemen kaydedildiyse YouTube’da kaldığın yerden devam edebilirsin. Bu sitenin oynatıcısı hesap geçmişini eşitlemez.',
      spotifyNote:'Kendi listelerin ve müziğin için Spotify’da oturum aç. Bu site Spotify hesabını bağlamaz veya kitaplığını içeri aktarmaz.',
      link:'{name} bağlantısı', linkHelp:'Yükle’ye bastığında oynatıcı sağlayıcıya bağlanır. Otomatik oynatma kapalıdır.',
      load:'Oynatıcıyı yükle', player:'{name} oynatıcısı', remove:'Oynatıcıyı kapat', original:'{name}’da aç',
      youtubeFormat:'youtube.com veya youtu.be video bağlantısı kullan.', spotifyFormat:'open.spotify.com parça, albüm, liste, sanatçı, podcast veya bölüm bağlantısı kullan.',
      empty:'Aramak için bir şey yaz.', bad:'Bu bağlantı biçimi desteklenmiyor.',
      resumeHelp:'Bu sitede izlediğin videoların son oynatma konumu bu tarayıcıda en çok 30 gün saklanır. YouTube hesabınla eşitlenmez.',
      resumeAt:'Bu tarayıcıdaki oynatma konumu: {time}', explicitAt:'Bağlantıdaki başlangıç konumu: {time}',
      resumeClear:'Bu tarayıcıdaki oynatma konumlarını sil', resumeCleared:'Bu tarayıcıdaki oynatma konumları silindi.', resumeUnavailable:'Oynatma konumu bu tarayıcıda kaydedilemiyor.' },
    en: { query:'What would you like to find?', search:'Search {name}', tab:'Search results and account links open on the official site in a new tab only when you choose them.', back:'Home',
      searchMode:'Official search link', embedMode:'Official embedded player',
      official:'Official site and your account', googleAccount:'My Google Account', youtubeHistory:'My YouTube watch history', youtubeSite:'Open YouTube',
      spotifyLibrary:'My Spotify library', spotifyAccount:'My Spotify account',
      googleNote:'Only Google’s official site manages your Google session. This site does not receive your sign-in details.',
      youtubeNote:'Sign in to YouTube with your Google Account to find videos in your history. If YouTube saved your progress, you can resume there. This site’s player does not sync your account history.',
      spotifyNote:'Sign in on Spotify to use your own playlists and music. This site does not connect to your Spotify account or import your library.',
      link:'{name} link', linkHelp:'Loading connects to the player provider. Autoplay is off.',
      load:'Load player', player:'{name} player', remove:'Close player', original:'Open on {name}',
      youtubeFormat:'Use a youtube.com or youtu.be video link.', spotifyFormat:'Use an open.spotify.com track, album, playlist, artist, podcast or episode link.',
      empty:'Enter a search term.', bad:'This link format is not supported.',
      resumeHelp:'Playback positions for videos watched here are kept in this browser for up to 30 days. They do not sync with your YouTube account.',
      resumeAt:'Playback position in this browser: {time}', explicitAt:'Start time from the link: {time}',
      resumeClear:'Clear playback positions in this browser', resumeCleared:'Playback positions in this browser were cleared.', resumeUnavailable:'Playback position cannot be saved in this browser.' }
  };
  function queryURL(base,k,v) {
    const u = new URL(base);
    u.searchParams.set(k, v);
    return u.href;
  }
  function link(value) {
    try {
      const u = new URL(value.trim());
      return u.protocol === 'https:' && !u.username && !u.password && !u.port ? u : null;
    } catch (_) { return null; }
  }
  const positionsKey = 'gk_youtube_positions_v1', maxTime = 86400, expiry = 30 * 86400000;
  const validId = id => /^[A-Za-z0-9_-]{11}$/.test(id || '');
  function timeParameter(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    const units = /^(?=\d)(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw);
    const value = /^\d+$/.test(raw) ? Number(raw) : units ? Number(units[1] || 0)*3600 + Number(units[2] || 0)*60 + Number(units[3] || 0) : -1;
    return Number.isInteger(value) && value >= 0 && value <= maxTime ? value : null;
  }
  function positions() {
    try {
      const data = JSON.parse(localStorage.getItem(positionsKey) || '{}');
      return Object.fromEntries(Object.entries(data || {}).filter(([id, row]) =>
        validId(id) && row && Number.isFinite(row.time) && row.time >= 5 && row.time <= maxTime &&
        Number.isFinite(row.saved) && Date.now() - row.saved <= expiry));
    } catch (_) { return {}; }
  }
  function putPosition(id,time) {
    const data = positions();
    if (time === null) delete data[id]; else data[id] = {time,saved:Date.now()};
    const latest = Object.entries(data).sort((a,b)=>b[1].saved-a[1].saved).slice(0,60);
    try {
      if (latest.length) localStorage.setItem(positionsKey,JSON.stringify(Object.fromEntries(latest)));
      else localStorage.removeItem(positionsKey);
      return true;
    } catch (_) { return false; }
  }
  function clearPositions() {
    try { localStorage.removeItem(positionsKey); return true; } catch (_) { return false; }
  }
  function formatTime(sec) {
    const mins = Math.floor(sec / 60), hours = Math.floor(mins / 60);
    const pad = n => String(n).padStart(2,'0');
    return (hours ? hours + ':' + pad(mins%60) : mins) + ':' + pad(sec%60);
  }
  function watchPosition(frame,video,notify) {
    let cleared=false;
    const clear = () => { cleared = true; };
    window.addEventListener('storage',e=>{ if (e.key===positionsKey && !e.newValue) clear(); },{signal:video.signal});
    document.addEventListener('gk:youtube-positions-cleared',clear,{signal:video.signal});
    window.addEventListener('message', e => {
      if (e.source !== frame.contentWindow || e.origin !== 'null') return;
      const data = e.data;
      if (!data || data.channel !== 'gk-youtube-player' || data.nonce !== video.nonce || data.id !== video.id) return;
      if (data.type === 'unavailable') { notify(); return; }
      if (cleared) return;
      if (data.type === 'ended') { if (!putPosition(video.id,null)) notify(); return; }
      if (data.type !== 'position' || !Number.isInteger(data.seconds) || data.seconds < 0 || data.seconds > maxTime) return;
      if (!putPosition(video.id,data.seconds < 5 ? null : data.seconds)) notify();
    },{signal:video.signal});
  }
  function youtube(u) {
    if (!u) return null;
    const parts = u.pathname.split('/').filter(Boolean);
    let id;
    if (u.hostname === 'youtu.be' && parts.length === 1) id = parts[0];
    if (['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)) {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else if (parts.length === 2 && ['shorts','live','embed'].includes(parts[0])) id = parts[1];
    }
    if (!validId(id)) return null;
    const fragment = new URLSearchParams(u.hash.slice(1));
    const explicit = timeParameter(u.searchParams.get('t') ?? u.searchParams.get('start') ?? fragment.get('t') ?? fragment.get('start'));
    return {id, explicit, original:'https://www.youtube.com/watch?v='+id};

  }
  function spotify(u) {
    if (!u || u.hostname !== 'open.spotify.com') return null;
    const matches = /^\/(?:intl-[a-zA-Z-]{2,12}\/)?(track|album|playlist|artist|show|episode)\/([A-Za-z0-9]{22})\/?$/.exec(u.pathname);
    return matches ? {
      frame:'https://open.spotify.com/embed/'+matches[1]+'/'+matches[2],
      original:'https://open.spotify.com/'+matches[1]+'/'+matches[2]
    } : null;
  }
  const el = (tag,cls,text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const button = (type,cls) => Object.assign(el('button',cls),{type});
  const external = href => Object.assign(el('a','media-external'),{href,target:'_blank',rel:'noopener noreferrer'});
  const wordsFor = root => words[root.lang === 'en' ? 'en' : 'tr'];

  function build(host,key,locale,isPhone=false) {
    const p=providers[key];
    if (!p) return () => {};
    const pane=el('div','media-pane media-'+key);
    const hero=el('header','media-hero');
    const mode=el('p','media-mode');
    const heading=el('h2','media-title',p.name);
    if (isPhone) heading.id='cp-media-title';
    const intro=el('p','media-note');
    const rows=el('div','media-cards');
    const search=el('form','media-card media-form');
    const label=el('label','media-label');
    const queryLabel=el('span');
    const query=Object.assign(el('input','media-field'),{type:'search',maxLength:350,autocomplete:'off',enterKeyHint:'search'});
    const submit=button('submit','media-action');
    const searchError=el('p','media-error');
    searchError.setAttribute('aria-live','polite');
    label.append(queryLabel,query);
    search.append(label,submit,searchError);
    rows.append(search);
    const account=el('section','media-card media-account');
    const accountHeading=el('h3','media-account-title'), accountNote=el('p','media-note');
    const accountLinks=el('div','media-account-links');
    const actions=p.account.map(([label,href])=>{
      const a=external(href);
      accountLinks.append(a);
      return [label,a];
    });
    account.append(accountHeading,accountNote,accountLinks);
    hero.append(mode,heading,intro);
    pane.append(hero,rows,account);
    host.replaceChildren(pane);
    let searchFailure=false, playerFailure=false, frame, original, display, embed, load, remove, embedLabel, help, format, embedError;
    let resumeHelp, resumeClear, resumeStatus, resumeNotice='', startLabel, abortWatch;
    function sync() {
      const t=wordsFor(locale);
      const name=k=>t[k].replace('{name}',p.name);
      intro.textContent=t.tab;
      mode.textContent=p.embed?t.embedMode:t.searchMode;
      accountHeading.textContent=t.official;
      accountNote.textContent=t[key+'Note'];
      actions.forEach(([label,a])=>{a.textContent=t[label];});
      queryLabel.textContent=t.query;
      submit.textContent=name('search');
      searchError.textContent=searchFailure?t.empty:'';
      if (!p.embed) return;
      embedLabel.textContent=name('link');
      help.textContent=t.linkHelp;
      format.textContent=t[key+'Format'];
      load.textContent=t.load;
      remove.textContent=t.remove;
      embedError.textContent=playerFailure?t.bad:'';
      if (resumeHelp) {
        resumeHelp.textContent=t.resumeHelp;
        resumeClear.textContent=t.resumeClear;
        resumeStatus.textContent=resumeNotice?t[resumeNotice]:'';
        if (startLabel) startLabel.node.textContent=startLabel.key?t[startLabel.key].replace('{time}',formatTime(startLabel.seconds)):'';
      }
      if (frame) frame.title=name('player');
      if (original) original.textContent=name('original');
    }
    search.addEventListener('submit',e=>{
      e.preventDefault();
      const value=query.value.trim();
      searchFailure=!value;
      sync();
      if (!value) {query.focus();return;}
      const a=external(p.search(value));
      search.append(a);
      a.click();
      a.remove();
    });
    query.addEventListener('input',()=>{if(searchFailure){searchFailure=false;sync();}});
    function clearPlayer(restore=false) {
      if (!frame) return;
      abortWatch?.abort();
      abortWatch=startLabel=null;
      display.replaceChildren();
      display.hidden=true;
      frame=original=null;
      if (restore) load.focus();
    }
    if(p.embed) {
      const widget=el('form','media-card media-form media-widget');
      const wrap=el('label','media-label');
      embedLabel=el('span');
      embed=Object.assign(el('input','media-field'),{type:'text',inputMode:'url',maxLength:2048,autocomplete:'off',spellcheck:false});
      load=button('submit','media-action');
      remove=button('button','media-close-player');
      display=el('div','media-display');display.hidden=true;
      help=el('p','media-note');format=el('p','media-note');embedError=el('p','media-error');embedError.setAttribute('aria-live','polite');
      wrap.append(embedLabel,embed);
      widget.append(wrap,format,load,help,embedError);
      if (key==='youtube') {
        resumeHelp=el('p','media-note media-resume-help');
        resumeClear=button('button','media-close-player media-resume-clear');
        resumeStatus=el('p','media-note media-resume-status');
        resumeStatus.setAttribute('role','status');
        resumeClear.addEventListener('click',()=>{
          const removed=clearPositions();
          if (removed) document.dispatchEvent(new Event('gk:youtube-positions-cleared'));
          resumeNotice=removed?'resumeCleared':'resumeUnavailable';
          if (startLabel?.key==='resumeAt') startLabel.key='';
          sync();
        });
        widget.append(resumeHelp,resumeClear,resumeStatus);
      }
      rows.append(widget);
      pane.append(display);
      widget.addEventListener('submit',e=>{
        e.preventDefault();
        const src=p.embed(link(embed.value));
        playerFailure=!src;
        if (!src) {sync();embed.focus();return;}
        clearPlayer();
        frame=el('iframe','media-frame');
        frame.referrerPolicy='strict-origin-when-cross-origin';
        frame.allow=key==='youtube'?'fullscreen; encrypted-media':'encrypted-media; fullscreen; picture-in-picture';
        frame.allowFullscreen=true;
        original=external(src.original);
        const actions=el('div','media-display-actions');actions.append(original,remove);
        display.append(actions);
        if (key==='youtube') {
          resumeNotice='';
          const saved=positions()[src.id]?.time, seconds=src.explicit??saved??0;
          const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)), n=>n.toString(16).padStart(2,'0')).join('');
          const u=new URL('youtube-player/',location.href);
          u.hash=new URLSearchParams({v:src.id,t:String(seconds),n:nonce}).toString();
          frame.setAttribute('sandbox','allow-scripts allow-presentation');
          frame.allow='fullscreen; encrypted-media; picture-in-picture';
          frame.referrerPolicy='origin';
          frame.src=u.href;
          const node=el('p','media-note media-resume-start');
          startLabel={node,seconds,key:src.explicit!==null?'explicitAt':saved?'resumeAt':''};
          display.append(node,frame);
          abortWatch=new AbortController();
          watchPosition(frame,{id:src.id,nonce,signal:abortWatch.signal},()=>{resumeNotice='resumeUnavailable';sync();});
        } else {
          frame.src=src.frame;
          display.append(frame);
        }
        display.hidden=false;
        sync();
        original.focus();
      });
      embed.addEventListener('input',()=>{if(playerFailure){playerFailure=false;sync();}});
      remove.addEventListener('click',()=>clearPlayer(true));
    }
    sync();
    const langObserver=new MutationObserver(sync);
    langObserver.observe(locale,{attributeFilter:['lang']});
    const scope=isPhone?host:host.closest('.tapp');
    const hideObserver=new MutationObserver(()=>{if(scope.hidden) clearPlayer();});
    hideObserver.observe(scope,{attributeFilter:['hidden']});
    return () => {clearPlayer();langObserver.disconnect();hideObserver.disconnect();};
  }

  document.querySelectorAll('[data-media-mount]').forEach(host=>build(host,host.dataset.mediaMount,host.closest('#tablet-dev')||document.documentElement));
  const phone=document.querySelector('#iletisim .cphone');
  if(phone){
    const overlay=phone.querySelector('#cp-media');
    const grid=phone.querySelector('.cp-acts');
    const screen=phone.querySelector('.cp-screen');
    let trigger,cleanup;
    const close=(restore=true)=>{
      if (!trigger) return;
      overlay.hidden=true;
      grid.inert=false;
      trigger.setAttribute('aria-expanded','false');
      cleanup();
      overlay.replaceChildren();
      if (restore) trigger.focus({preventScroll:true});
      trigger=cleanup=null;
    };
    grid.addEventListener('click',e=>{
      const key=e.target.closest('[data-phone-media]');
      if(!key || !screen.classList.contains('unlocked')) return;
      close(false);
      trigger=key;
      key.setAttribute('aria-expanded','true');
      overlay.hidden=false;
      grid.inert=true;
      cleanup=build(overlay,key.dataset.phoneMedia,phone,true);
      const back=button('button','media-back');
      const syncBack=()=>{back.textContent='‹ '+wordsFor(phone).back;};
      syncBack();
      const backLanguage=new MutationObserver(syncBack);backLanguage.observe(phone,{attributeFilter:['lang']});
      const originalCleanup=cleanup;cleanup=()=>{originalCleanup();backLanguage.disconnect();};
      overlay.prepend(back);
      back.addEventListener('click',()=>close());
      back.focus({preventScroll:true});
    });
    overlay.addEventListener('keydown',e=>{
      if(e.key !== 'Escape') return;
      e.preventDefault();e.stopPropagation();close();
    });
    phone.querySelector('#cp-home-lock').addEventListener('click',()=>close(false));
    new MutationObserver(()=>{if(!screen.classList.contains('unlocked'))close(false);}).observe(screen,{attributeFilter:['class']});
  }
  return {tabletEntries};
})();
