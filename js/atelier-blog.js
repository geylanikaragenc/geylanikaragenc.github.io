/* The active article's reading position is display-only and never persisted. */
(() => {
  const blog=document.getElementById('blog'), list=document.getElementById('post-list');
  const bar=document.getElementById('bl-reader-nav'), view=document.getElementById('tb-view');
  if (!blog || !list || !bar || !view) return;
  const widget=document.createElement('div');
  widget.className='bl-progress';
  widget.setAttribute('role','progressbar');
  widget.setAttribute('aria-valuemin','0');
  widget.setAttribute('aria-valuemax','100');
  widget.hidden=true;
  const track=document.createElement('span'), fill=document.createElement('span'), number=document.createElement('span');
  track.className='bl-progress-track'; fill.className='bl-progress-fill'; number.className='bl-progress-number';
  track.setAttribute('aria-hidden','true'); number.setAttribute('aria-hidden','true');
  track.append(fill); widget.append(track,number); bar.append(widget);

  let reader, frame=0;
  function sync() {
    frame=0;
    if (!reader || blog.hidden || bar.hidden) { widget.hidden=true; return; }
    const bounds=reader.getBoundingClientRect(), viewport=view.getBoundingClientRect();
    if (!bounds.height || !viewport.height) { widget.hidden=true; return; }
    const surface=view.clientHeight;
    const range=Math.max(0,bounds.height-surface+bar.offsetHeight);
    const passed=Math.max(0,viewport.top+bar.offsetHeight-bounds.top);
    const progress=range ? Math.max(0,Math.min(100,Math.round(100*passed/range))) : 100;
    const english=(blog.closest('[lang]')?.lang || document.documentElement.lang).startsWith('en');
    const label=english?'Article reading progress':'Yazının okuma ilerlemesi';
    const value=new Intl.NumberFormat(english?'en':'tr',{style:'percent'}).format(progress/100);
    widget.hidden=false;
    widget.style.setProperty('--bl-progress',String(progress/100));
    if (widget.getAttribute('aria-label')!==label) widget.setAttribute('aria-label',label);
    if (widget.getAttribute('aria-valuenow')!==String(progress)) widget.setAttribute('aria-valuenow',String(progress));
    if (number.textContent!==value) number.textContent=value;
  }
  const queue=()=>{if(!frame) frame=requestAnimationFrame(sync);};
  const geometry=typeof ResizeObserver==='function'?new ResizeObserver(queue):null;
  geometry?.observe(view);
  function findReader() {
    const next=list.querySelector('.bl-reader');
    if (reader!==next) {
      if (reader) geometry?.unobserve(reader);
      reader=next;
      if(reader)geometry?.observe(reader);
    }
    queue();
  }
  new MutationObserver(findReader).observe(list,{childList:true});
  const visibility=new MutationObserver(queue);
  visibility.observe(blog,{attributes:true,attributeFilter:['hidden','lang']});
  visibility.observe(bar,{attributes:true,attributeFilter:['hidden']});
  const locale=blog.closest('#tablet-dev')||document.documentElement;
  visibility.observe(locale,{attributes:true,attributeFilter:['lang']});
  if (locale!==document.documentElement) visibility.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  view.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  findReader();
})();
