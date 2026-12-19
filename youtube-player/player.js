/* Opaque-origin bridge. Provider scripts run here, never in the portfolio document. */
(() => {
  if (window.parent === window || self.origin !== 'null') return;
  const p = new URLSearchParams(location.hash.slice(1));
  const id=p.get('v'), nonce=p.get('n'), starting=Number(p.get('t'));
  if (!/^[A-Za-z0-9_-]{11}$/.test(id || '') || !/^[a-f0-9]{32}$/.test(nonce || '')) return;
  const parentOrigin = (() => { try { return new URL(document.referrer).origin; } catch (_) { return null; } })();
  if (!parentOrigin) return;
  const report = (type,seconds) => parent.postMessage({channel:'gk-youtube-player',id,nonce,type,seconds},parentOrigin);
  const src=new URL('https://www.youtube-nocookie.com/embed/'+id);
  // The wrapper's origin is intentionally opaque. The trusted parent never sends any commands.
  src.searchParams.set('enablejsapi','1');
  src.searchParams.set('autoplay','0');
  src.searchParams.set('playsinline','1');
  if (Number.isInteger(starting) && starting > 0 && starting <= 86400) src.searchParams.set('start',String(starting));
  const iframe=document.createElement('iframe');
  iframe.title='YouTube';
  iframe.allow='fullscreen; encrypted-media; picture-in-picture';
  iframe.allowFullscreen=true;
  iframe.referrerPolicy='strict-origin-when-cross-origin';
  iframe.src=src.href;
  document.getElementById('player-container').append(iframe);
  let player, timer, ready=false, playing=false, last=-1;
  function matchesVideo() {
    try {
      const url=new URL(player.getVideoUrl());
      return ['www.youtube.com','youtube.com','m.youtube.com'].includes(url.hostname) &&
        (url.searchParams.get('v') === id || url.pathname === '/shorts/'+id || url.pathname === '/live/'+id);
    } catch (_) { return false; }
  }
  function save() {
    if (!ready || !playing || !matchesVideo()) return;
    try {
      const time=Math.floor(player.getCurrentTime());
      if (Number.isInteger(time) && time >= 0 && time <= 86400 && time !== last) { last=time; report('position',time); }
    } catch (_) { /* Provider disconnected. */ }
  }
  const unavailable=()=>{ if (!ready) report('unavailable'); };
  const deadline=setTimeout(unavailable,10000);
  window.onYouTubeIframeAPIReady=() => {
    try {
      player=new YT.Player(iframe,{events:{
        onReady:()=>{ready=true;clearTimeout(deadline);},
        onStateChange:e=>{
          clearInterval(timer);
          if (e.data === 1) { playing=true; save(); timer=setInterval(save,2000); }
          else {
            if (e.data === 2) save();
            if (e.data === 0 && matchesVideo()) { last=-1; report('ended'); }
            playing=false;
          }
        }
      }});
    } catch (_) { clearTimeout(deadline); unavailable(); }
  };
  window.addEventListener('pagehide',save);
  const script=document.createElement('script');
  script.src='https://www.youtube.com/iframe_api';
  script.async=true;
  script.addEventListener('error',()=>{clearTimeout(deadline);unavailable();},{once:true});
  document.head.append(script);
})();
