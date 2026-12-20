/* Notes and Reminders: attachment bytes never sync; temporary sessions keep them in memory. */
(function () {
  'use strict';
  const dict = {
    tr:{notes:'Notlar',todo:'Yapılacaklar',local:'Yalnızca bu tarayıcıda saklanır',newNote:'Yeni not',search:'Notlarda ara',notesEmpty:'Henüz not yok.',searchEmpty:'Eşleşen not yok.',choose:'Bir not seç veya yeni bir not oluştur.',untitled:'Başlıksız not',title:'Başlık',body:'Not',noteHint:'Aklından geçenleri yaz…',save:'Kaydet',cancel:'Vazgeç',edit:'Düzenle',remove:'Sil',confirm:'Silmek istediğine emin misin?',yes:'Evet, sil',attach:'Fotoğraf ekle',attachments:'Ekli fotoğraflar',attachment:'Not fotoğrafı',detach:'Fotoğrafı kaldır',fileError:'En çok 4 JPEG, PNG, WebP, GIF veya AVIF ekleyebilirsin. Her biri en çok 6 MB olmalı.',badImage:'Bu dosya bir fotoğraf olarak açılamadı.',required:'Başlık, not veya fotoğraf ekle.',storageError:'Tarayıcı depolamasına erişilemedi veya yer kalmadı. Değişiklik kaydedilmedi.',loading:'Yükleniyor…',busy:'Kaydediliyor…',success:'Kaydedildi.',deleted:'Silindi.',taskLabel:'Yeni görev',taskPlace:'Yapılacak bir şey yaz…',add:'Görev ekle',all:'Tümü',active:'Açık',done:'Tamamlanan',filters:'Görev filtresi',tasksEmpty:'Bu listede görev yok.',count:'tamamlandı',desk:'Kişisel not defteri',taskDesk:'Günlük plan',backNotes:'Notlara dön',newNoteHint:'Bir fikir, bir hatırlatma ya da bir fotoğrafla başla.',emptyTasksHint:'Küçük bir adımla başla.',searchClose:'Aramayı kapat',notebook:'Not defteri',progress:'Tamamlanma durumu',previewEmpty:'',today:'Bugün'},
    en:{notes:'Notes',todo:'To-Do',local:'Stored only in this browser',newNote:'New note',search:'Search notes',notesEmpty:'No notes yet.',searchEmpty:'No matching notes.',choose:'Choose a note or start a new one.',untitled:'Untitled note',title:'Title',body:'Note',noteHint:'Write what is on your mind…',save:'Save',cancel:'Cancel',edit:'Edit',remove:'Delete',confirm:'Are you sure you want to delete it?',yes:'Yes, delete',attach:'Add photo',attachments:'Attached photos',attachment:'Note photo',detach:'Remove photo',fileError:'Add up to 4 JPEG, PNG, WebP, GIF or AVIF photos, up to 6 MB each.',badImage:'This file could not be opened as an image.',required:'Add a title, note, or photo.',storageError:'Browser storage is unavailable or full. Your change was not saved.',loading:'Loading…',busy:'Saving…',success:'Saved.',deleted:'Deleted.',taskLabel:'New task',taskPlace:'Write something to do…',add:'Add task',all:'All',active:'Active',done:'Completed',filters:'Task filter',tasksEmpty:'There are no tasks in this list.',count:'completed',desk:'Personal notebook',taskDesk:'Daily plan',backNotes:'Back to notes',newNoteHint:'Start with an idea, a reminder or a photo.',emptyTasksHint:'Start with one small step.',searchClose:'Close search',notebook:'Notebook',progress:'Completion progress',previewEmpty:'',today:'Today'}
  };
  const renders = new WeakMap();
  let dbPromise;
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve,reject)=>{
        if (!window.indexedDB) { reject(new Error('unavailable')); return; }
        const request=indexedDB.open('gk-local-productivity',1);
        request.onupgradeneeded=()=>{
          for(const store of ['notes','todo']) if(!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store,{ keyPath:'id', autoIncrement:true });
        };
        request.onerror=()=>reject(request.error);
        request.onblocked=()=>reject(new Error('blocked'));
        request.onsuccess=()=>{
          const connection=request.result;
          connection.onversionchange=()=>{connection.close();dbPromise=null;};
          resolve(connection);
        };
      }).catch(error=>{dbPromise=null;throw error;});
    }
    return dbPromise;
  }
  async function transact(store,mode,work) {
    const connection=await db();
    return new Promise((resolve,reject)=>{
      const tx=connection.transaction(store,mode);
      let request;
      tx.oncomplete=()=>{
        resolve(request?.result);
        if(mode==='readwrite')document.dispatchEvent(new Event('gk:productivity-changed'));
      };
      tx.onerror=tx.onabort=()=>reject(tx.error || request?.error || new Error('transaction'));
      request=work(tx.objectStore(store));
    });
  }
  // No account ever inherits legacy device data. Media is stored separately, by member and note ID.
  const scope=()=>window.GKAccountState?window.GKAccountState.scope():'device';
  const member=value=>typeof value==='string'&&value!==''&&value!=='device'&&value!=='loading'&&value!=='unknown';
  const memoryMode=value=>(typeof value==='string'&&value.startsWith('volatile:'))||(value!=='device'&&window.GKAccountState?.storageMode?.()==='memory');
  const volatilePictures=new Map();
  const activeMediaTransactions=new Set();
  const memoryBudget=64*1024*1024;
  let lastScope=scope(),lastMemory=memoryMode(lastScope),epoch=0,mediaDB;
  function snapshot(){
    const value=scope(), memory=memoryMode(value);
    if(value!==lastScope||memory!==lastMemory){
      lastScope=value;lastMemory=memory;epoch++;
      volatilePictures.clear();
      for(const tx of activeMediaTransactions)try{tx.abort();}catch(_){}
      activeMediaTransactions.clear();
    }
    return {value,memory,epoch};
  }
  const current=token=>{const now=snapshot();return now.epoch===token.epoch&&now.value===token.value&&now.memory===token.memory;};
  document.addEventListener('gk:account-state',snapshot);
  function mediaTransaction(token,mode,work) {
    if(token.memory||!member(token.value)||!current(token))return Promise.reject(Error('scope'));
    if(!mediaDB)mediaDB=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('unavailable'));return;}
      const request=indexedDB.open('gk-member-note-media-v1',1);
      request.onupgradeneeded=()=>{
        const tx=request.transaction;
        if(!current(token)){try{tx.abort();}catch(_){}return;}
        if(!request.result.objectStoreNames.contains('media'))request.result.createObjectStore('media');
      };
      request.onblocked=()=>reject(new Error('blocked'));
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{const connection=request.result;connection.onversionchange=()=>{connection.close();mediaDB=null;};resolve(connection);};
    }).catch(error=>{mediaDB=null;throw error;});
    return mediaDB.then(connection=>new Promise((resolve,reject)=>{
      if(!current(token))throw Error('scope');
      const tx=connection.transaction('media',mode);
      activeMediaTransactions.add(tx);
      tx.oncomplete=()=>{activeMediaTransactions.delete(tx);resolve(Array.isArray(request)?request.map(r=>r.result):request.result);};
      tx.onabort=tx.onerror=()=>{activeMediaTransactions.delete(tx);reject(tx.error||new Error('media'));};
      let request;
      try{request=work(tx.objectStore('media'));}
      catch(error){try{tx.abort();}catch(_){}activeMediaTransactions.delete(tx);reject(error);}
    }));
  }
  const str=(value,max)=>typeof value==='string'?value.slice(0,max):'';
  function record(kind,value) {
    if(!value||typeof value.id!=='string'||!/^[-a-z0-9]{16,60}$/i.test(value.id))return null;
    const base={id:value.id,updated:Number.isFinite(value.updated)?value.updated:0};
    return kind==='todo'?{...base,text:str(value.text,220),done:value.done===true}
      :{...base,title:str(value.title,140),body:str(value.body,12000)};
  }
  function readSynced(kind,token) {
    if(!member(token.value)||!current(token))return [];
    const result=window.GKAccountState.get(kind,'data',[]);
    return Array.isArray(result)?result.map(v=>record(kind,v)).filter(Boolean):[];
  }
  const mediaKey=(token,id)=>[token.value,id];
  function pictures(list){return Array.isArray(list)?list.filter(blob=>blob instanceof Blob&&photoFormat(blob)&&blob.size<=6*1024*1024).slice(0,4):[];}
  async function list(kind,token=snapshot()) {
    if(token.value==='device')return transact(kind,'readonly',store=>store.getAll());
    const items=readSynced(kind,token);
    if(kind==='todo'||!items.length)return items;
    if(token.memory)return items.map(note=>({...note,images:pictures(volatilePictures.get(note.id))}));
    // One readonly transaction with only the current member's exact keys.
    const loaded=await mediaTransaction(token,'readonly',store=>items.map(note=>store.get(mediaKey(token,note.id)))).catch(()=>[]);
    return current(token)?items.map((note,index)=>({...note,images:pictures(loaded[index])})):[];
  }
  function changed(){document.dispatchEvent(new Event('gk:productivity-changed'));}
  function saveSynced(kind,values,token) {
    if(!member(token.value)||!current(token)||window.GKAccountState.set(kind,'data',values)===false)throw Error('storage');
  }
  async function save(kind,value,token) {
    if(!current(token))throw Error('scope');
    let key;
    if(token.value==='device')key=await transact(kind,'readwrite',store=>store.put(value));
    else {
      if(!member(token.value))throw Error('scope');
      key=value.id??crypto.randomUUID();
      const payload=record(kind,{...value,id:key});
      if(!payload)throw Error('record');
      const images=kind==='notes'?pictures(value.images):[];
      if(token.memory&&images.length){
        let bytes=images.reduce((n,blob)=>n+blob.size,0);
        for(const [id,blobs] of volatilePictures)if(id!==key)bytes+=blobs.reduce((n,blob)=>n+blob.size,0);
        if(bytes>memoryBudget)throw Error('storage');
      }
      if(!token.memory&&images.length)await mediaTransaction(token,'readwrite',store=>store.put(images,mediaKey(token,key)));
      if(!current(token))throw Error('scope');
      const items=readSynced(kind,token),index=items.findIndex(entry=>entry.id===key);
      if(index<0)items.push(payload);else items[index]=payload;
      // Payload is explicitly projected by record(), never the original object with blobs.
      saveSynced(kind,items,token);
      if(kind==='notes'&&current(token)){
        if(token.memory){if(images.length)volatilePictures.set(key,images);else volatilePictures.delete(key);}
        else if(!images.length)void mediaTransaction(token,'readwrite',store=>store.delete(mediaKey(token,key))).catch(()=>{});
      }
      changed();
    }
    if(current(token)&&kind==='notes'&&value.id==null)window.Achv?.unlock('quick_note');
    if(current(token)&&kind==='todo'&&value.done)window.Achv?.unlock('check_off');
    return key;
  }
  async function del(kind,key,token) {
    if(!current(token))throw Error('scope');
    if(token.value==='device')return transact(kind,'readwrite',store=>store.delete(key));
    saveSynced(kind,readSynced(kind,token).filter(item=>item.id!==key),token);
    if(kind==='notes'&&current(token)){
      if(token.memory)volatilePictures.delete(key);
      else void mediaTransaction(token,'readwrite',store=>store.delete(mediaKey(token,key))).catch(()=>{});
    }
    changed();
  }
  function el(tag, attrs={}, ...items) {
    const node=document.createElement(tag);
    for(const [k,v] of Object.entries(attrs)) if(v!==null&&v!==false&&v!==undefined)node.setAttribute(k,v===true?'':v);
    for(const item of items.flat(Infinity))if(item!==null&&item!==undefined)node.append(item);
    return node;
  }
  const button=(name,fn,cls='gkp-minor')=>{
    const b=el('button',{type:'button',class:cls},name);
    b.addEventListener('click',fn);return b;
  };
  const prompt=txt=>el('p',{class:'gkp-muted'},txt);
  const row=(...children)=>el('div',{class:'gkp-actions'},children);
  function photoFormat(file) {
    return ['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(file.type);
  }
  function decodeFile(file) {
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(file);
      const picture=new Image();
      const finish=(ok)=>{URL.revokeObjectURL(url);ok?resolve():reject(new Error('invalid image'));};
      picture.onload=()=>finish(picture.naturalWidth>0 && picture.naturalHeight>0 && picture.naturalWidth*picture.naturalHeight<=40e6);
      picture.onerror=()=>finish(false);
      picture.src=url;
    });
  }
  function render(id, root, locale) {
    if(id!=='notes' && id!=='todo')return false;
    const old=renders.get(root);
    if(old)old.dispose();
    const token=snapshot(),en=locale==='en',L=dict[en?'en':'tr'];
    const notice=el('div',{class:'gkp-status',role:'status','aria-live':'polite'});
    const panel=el('div',{class:'gkp-pane'});
    const shell=el('section',{class:'gkp-app gkp-'+id,'aria-label':L[id],lang:locale==='en'?'en':'tr'},
      el('header',{class:'gkp-head'},el('div',{},el('p',{class:'gkp-eyebrow'},id==='notes'?L.desk:L.taskDesk),el('h2',{},L[id])),el('small',{class:'gkp-local'},token.value==='device'?L.local:token.memory?(en?'Kept only in this session':'Yalnızca bu oturumda kalır'):(en?'Saved to your account':'Hesabına kaydedilir'))),
      member(token.value)&&id==='notes'?el('p',{class:'gkp-local gkp-media-disclosure'},token.memory?(en?'Photos disappear when you leave this session.':'Fotoğraflar bu oturum bitince silinir.'):(en?'Photos stay in this browser and do not sync.':'Fotoğraflar yalnızca bu tarayıcıda kalır, eşitlenmez.')):null,notice,panel);
    root.replaceChildren(shell);
    let data=[], version=0, chosen=null, edit=null, query='', filter='all', taskEdit=null, confirmTarget=null, showSearch=false, addingTask=false;
    let memoUrls=[], ordered=[], searchIndex=new Map(), pendingSearch;
    function freePictures() { memoUrls.forEach(URL.revokeObjectURL);memoUrls=[]; }
    // The mount controller always disposes before it removes/replaces a panel.
    const state={dispose(){version++;cancelAnimationFrame(pendingSearch);freePictures();}};
    const live=()=>current(token)&&renders.get(root)===state&&shell.parentNode===root&&shell.isConnected;
    renders.set(root,state);
    const setNotice=txt=>{if(live())notice.textContent=txt;};
    const sorted=()=>ordered;
    async function refresh() {
      const now=++version;
      try {
        const result=await list(id,token);
        if(live()&&now===version){
          data=result;
          ordered=data.slice().sort((a,b)=>b.updated-a.updated||String(b.id).localeCompare(String(a.id)));
          if(id==='notes')searchIndex=new Map(ordered.map(note=>[note.id,(note.title+'\n'+note.body).toLocaleLowerCase(en?'en':'tr')]));
          draw();
        }
      } catch { if(live() && now===version){panel.replaceChildren(prompt(L.storageError),button(L[id],refresh));setNotice('');} }
    }
    async function change(b, op, after, message=L.success, target) {
      if (b.disabled)return;
      b.disabled=true;setNotice(L.busy);
      try {
        const result=await op();
        if(!live())return;
        after(result);
        await refresh();
        setNotice(message);
        if(target)panel.querySelector(target)?.focus({preventScroll:true});
      } catch {setNotice(L.storageError);}
      finally {if(b.isConnected)b.disabled=false;}
    }
    function emptyScene(icon, title, description, action) {
      return el('div',{class:'gkp-empty'},el('span',{class:'gkp-empty-art','aria-hidden':'true'},icon),
        el('h3',{},title),description?prompt(description):null,action);
    }
    function newNote() {
      return button('+ '+L.newNote,()=>{
        edit={base:null,title:'',body:'',images:[]};confirmTarget=null;draw();
        panel.querySelector('.gkp-input-title')?.focus();
      },'gkp-major gkp-new-note');
    }
    function gallery() {
      const entries=el('div',{class:'gkp-note-list','aria-label':L.notebook}), thumbUrls=new WeakMap();
      const stamp=new Intl.DateTimeFormat(en?'en':'tr',{day:'numeric',month:'short'});
      function populate(){
        const needle=query.trim().toLocaleLowerCase(locale==='en'?'en':'tr');
        const notes=needle?sorted().filter(note=>searchIndex.get(note.id)?.includes(needle)):sorted();
        entries.replaceChildren(...(notes.length?notes.map(note=>{
          const picture=note.images?.[0];
          let thumb=null;
          if(picture instanceof Blob&&photoFormat(picture)){
            let uri=thumbUrls.get(picture);
            if(!uri){uri=URL.createObjectURL(picture);thumbUrls.set(picture,uri);memoUrls.push(uri);}
            thumb=el('img',{src:uri,alt:'',loading:'lazy',decoding:'async',class:'gkp-note-thumb'});
          }
          const day=stamp.format(new Date(Math.abs(note.updated)<=8640000000000000?note.updated:0));
          return button([thumb,el('span',{class:'gkp-note-tease'},
            el('small',{},day),el('strong',{},note.title||L.untitled),
            note.body?el('span',{class:'gkp-excerpt'},note.body.length>360?note.body.slice(0,360)+'…':note.body):null)],
          ()=>{chosen=note.id;confirmTarget=null;draw();panel.querySelector('.gkp-note-title')?.focus();},
          'gkp-note-choice'+(thumb?' gkp-note-pictured':''));
        }):[emptyScene('▤',query?L.searchEmpty:L.notesEmpty,query?null:L.newNoteHint,null)]));
      }
      const search=el('input',{type:'search','aria-label':L.search,maxlength:120,placeholder:L.search});
      search.value=query;
      search.addEventListener('input',()=>{
        query=search.value;cancelAnimationFrame(pendingSearch);
        pendingSearch=requestAnimationFrame(()=>{if(live()&&entries.isConnected)populate();});
      });
      const toggle=button(showSearch?L.searchClose:'⌕ '+L.search,()=>{
        showSearch=!showSearch;
        if(!showSearch)query='';
        draw();panel.querySelector(showSearch?'.gkp-search-rail input':'.gkp-search-toggle')?.focus();
      },'gkp-search-toggle');
      toggle.setAttribute('aria-expanded',String(showSearch));
      populate();
      return el('div',{class:'gkp-gallery'},
        el('div',{class:'gkp-gallery-top'},toggle,newNote()),
        showSearch?el('div',{class:'gkp-search-rail'},search):null,entries);
    }
    function goNotes(){
      chosen=null;edit=null;confirmTarget=null;setNotice('');draw();
      panel.querySelector('.gkp-new-note')?.focus();
    }
    function photos(files, editable) {
      if(!files.length)return null;
      const gallery=el('div',{class:'gkp-photos','aria-label':L.attachments});
      files.forEach((blob,index)=>{
        if(!(blob instanceof Blob)||!photoFormat(blob))return;
        const url=URL.createObjectURL(blob);memoUrls.push(url);
        const picture=el('img',{src:url,alt:L.attachment+' '+(index+1),decoding:'async'});
        const remove=editable?button('×',()=>{
          if(edit?.receiving)return;
          edit.images.splice(index,1);draw();panel.querySelector('.gkp-attach')?.focus();
        },'gkp-photo-remove'):null;
        remove?.setAttribute('aria-label',L.detach+' '+(index+1));
        gallery.append(el('figure',{},picture,remove));
      });
      return gallery;
    }
    function confirmRow(label, operation) {
      const yes=button(L.yes,()=>change(yes,operation,()=>{ chosen=null; confirmTarget=null; taskEdit=null; },L.deleted),'gkp-danger');
      return el('div',{class:'gkp-confirm',role:'group','aria-label':label},prompt(L.confirm),row(yes,button(L.cancel,()=>{confirmTarget=null;draw();})));
    }
    function noteEditor() {
      const draft=edit;
      const form=el('form',{class:'gkp-note-editor'});
      const title=el('input',{type:'text',class:'gkp-input-title',maxlength:140,placeholder:L.title}), body=el('textarea',{maxlength:12000,rows:8,placeholder:L.noteHint});
      title.value=draft.title;body.value=draft.body;
      title.addEventListener('input',()=>{draft.title=title.value;});
      body.addEventListener('input',()=>{draft.body=body.value;});
      const file=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp,image/gif,image/avif',multiple:true,hidden:true});
      const lookup=button('+ '+L.attach,()=>file.click(),'gkp-minor gkp-attach');
      file.addEventListener('change',async()=>{
        const files=Array.from(file.files||[]); file.value='';
        if(!files.length || draft.receiving)return;
        if(draft.images.length+files.length>4 || files.some(f=>!photoFormat(f)||f.size>6*1024*1024))return setNotice(L.fileError);
        draft.receiving=true;lookup.disabled=submit.disabled=true;
        try {
          await Promise.all(files.map(decodeFile));
          if(!live()||edit!==draft)return;
          draft.images.push(...files);setNotice('');draw();panel.querySelector('.gkp-attach')?.focus();
        } catch {setNotice(L.badImage);}
        finally {draft.receiving=false;if(live() && lookup.isConnected){lookup.disabled=submit.disabled=false;}}
      });
      const submit=el('button',{type:'submit',class:'gkp-major'},L.save);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(draft.receiving)return;
        const fields={title:title.value.trim(),body:body.value.trim(),images:draft.images.slice(),updated:Date.now()};
        if(!fields.title&&!fields.body&&!fields.images.length)return setNotice(L.required);
        if(draft.base!==null)fields.id=draft.base;
        change(submit,()=>save(id,fields,token),key=>{chosen=key;edit=null;},L.success,'.gkp-note-title');
      });
      form.append(el('label',{class:'gkp-paper-title'},el('span',{class:'gkp-visually-hidden'},L.title),title),
        el('label',{class:'gkp-paper-body'},el('span',{class:'gkp-visually-hidden'},L.body),body),file);
      const gallery=photos(draft.images,true);if(gallery)form.append(gallery);
      form.append(el('div',{class:'gkp-paper-tools'},row(lookup,button(L.cancel,()=>{edit=null;setNotice('');draw();panel.querySelector(chosen?'.gkp-note-title':'.gkp-new-note')?.focus();})),submit));
      return form;
    }
    function readNote(note){
      return el('article',{class:'gkp-note-body'},
        el('div',{class:'gkp-page-meta'},el('small',{},new Date(note.updated).toLocaleDateString(locale==='en'?'en':'tr',{dateStyle:'medium'}))),
        el('h3',{tabindex:'-1',class:'gkp-note-title'},note.title||L.untitled),
        note.body?el('p',{class:'gkp-note-text'},note.body):null,photos(note.images||[],false),
        confirmTarget===note.id?confirmRow(note.title||L.untitled,()=>del(id,note.id,token)):
          el('div',{class:'gkp-paper-tools'},row(button('← '+L.backNotes,goNotes,'gkp-back'),button(L.remove,()=>{confirmTarget=note.id;draw();panel.querySelector('.gkp-confirm button')?.focus();},'gkp-danger')),
          button(L.edit,()=>{edit={base:note.id,title:note.title,body:note.body,images:[...(note.images||[])]};draw();panel.querySelector('.gkp-input-title')?.focus();},'gkp-major')));
    }
    function drawNotes(){
      const note=data.find(n=>n.id===chosen);
      panel.replaceChildren(edit?el('div',{class:'gkp-paper-outer'},noteEditor()):note?el('div',{class:'gkp-paper-outer'},readNote(note)):gallery());
    }
    function taskForm(task) {
      const editing=!!task;
      const input=el('input',{type:'text',placeholder:L.taskPlace,maxlength:220,required:true,'aria-label':editing?L.edit:L.taskLabel});
      if(editing)input.value=task.text;
      const submit=el('button',{type:'submit',class:'gkp-major'},editing?L.save:'+ '+L.add);
      const close=button(L.cancel,()=>{taskEdit=null;addingTask=false;draw();panel.querySelector('.gkp-add-task')?.focus();});
      const form=el('form',{class:'gkp-task-form'},el('label',{class:'gkp-task-write'},el('span',{class:'gkp-visually-hidden'},editing?L.edit:L.taskLabel),input),row(close,submit));
      form.addEventListener('submit',event=>{
        event.preventDefault();
        const text=input.value.trim();
        if(!text){input.focus();return;}
        const fields=editing?{...task,text,updated:Date.now()}:{text,done:false,updated:Date.now()};
        change(submit,()=>save(id,fields,token),()=>{taskEdit=null;addingTask=false;},L.success,'.gkp-add-task');
      });
      return form;
    }
    function taskItem(task) {
      const item=el('li',{class:'gkp-task-item'+(task.done?' gkp-done':''),'data-task-id':task.id});
      if(task.id===taskEdit){item.append(taskForm(task));return item;}
      const check=el('input',{type:'checkbox',checked:task.done});
      check.addEventListener('change',()=>{const done=check.checked;check.checked=task.done;change(check,()=>save(id,{...task,done,updated:Date.now()},token),()=>{},L.success,'[data-task-id="'+task.id+'"] input');});
      item.append(el('label',{class:'gkp-task-check'},check,el('span',{},task.text)));
      if(confirmTarget===task.id){item.append(confirmRow(task.text,()=>del(id,task.id,token)));return item;}
      item.append(row(button(L.edit,()=>{taskEdit=task.id;confirmTarget=null;draw();panel.querySelector('li .gkp-task-form input')?.focus();}),button(L.remove,()=>{confirmTarget=task.id;draw();},'gkp-danger')));
      return item;
    }
    function drawTodo(){
      const done=data.filter(task=>task.done).length,total=data.length, fraction=total?done/total:0;
      const ring=el('span',{class:'gkp-ring','aria-hidden':'true'},el('span',{},String(done)));
      ring.style.setProperty('--gkp-total',Math.round(fraction*100)+'%');
      const progress=el('div',{class:'gkp-task-progress'},ring,
        el('div',{},el('p',{class:'gkp-eyebrow'},L.progress),
          el('p',{class:'gkp-progress-text'},done+' / '+total+' '+L.count)));
      const open=button('+ '+L.taskLabel,()=>{addingTask=true;taskEdit=null;confirmTarget=null;draw();panel.querySelector('.gkp-task-tray input')?.focus();},'gkp-major gkp-add-task');
      const pills=el('div',{class:'gkp-actions gkp-filters',role:'group','aria-label':L.filters});
      for(const key of ['all','active','done']){
        const pill=button(L[key],()=>{filter=key;taskEdit=null;confirmTarget=null;draw();panel.querySelector('[data-gkp-selected=true]')?.focus();});
        pill.setAttribute('aria-pressed',String(key===filter));pill.dataset.gkpSelected=String(key===filter);pills.append(pill);
      }
      const visible=sorted().filter(task=>filter==='all'||(filter==='done'?task.done:!task.done));
      const tray=addingTask?el('div',{class:'gkp-task-tray'},el('h3',{},L.taskLabel),taskForm(null)):open;
      const checklist=visible.length?el('ul',{class:'gkp-task-list'},visible.map(taskItem)):emptyScene('✓',L.tasksEmpty,total?null:L.emptyTasksHint,null);
      panel.replaceChildren(el('div',{},el('div',{class:'gkp-task-summary'},progress,addingTask?null:open),addingTask?tray:null,pills,checklist));
    }
    function draw() {if(!live())return;cancelAnimationFrame(pendingSearch);freePictures();id==='notes'?drawNotes():drawTodo();}
    panel.append(prompt(L.loading));
    if(token.value==='device'||member(token.value))refresh();
    return ()=>{state.dispose();if(renders.get(root)===state)renders.delete(root);};
  }
  async function widgetSummary(){
    const token=snapshot();
    if(token.value!=='device'){
      if(!member(token.value))return {};
      const tasks=readSynced('todo',token),notes=readSynced('notes',token);
      return {notes:notes.length,todo:tasks.filter(task=>!task.done).length,todoTotal:tasks.length};
    }
    const [notesCount,tasks]=await Promise.all([transact('notes','readonly',store=>store.count()),list('todo',token)]);
    return current(token)?{notes:notesCount,todo:tasks.filter(task=>!task.done).length,todoTotal:tasks.length}:{};
  }
  window.GKProductivityNotes={render,widgetSummary};
}());
