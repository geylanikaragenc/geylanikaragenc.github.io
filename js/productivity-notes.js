/* Device-local Notes and Reminders. No sync, tracking, network requests or HTML input. */
(function () {
  'use strict';
  const dict = {
    tr:{notes:'Notlar',todo:'Yapılacaklar',local:'Yalnızca bu tarayıcıda saklanır',newNote:'Yeni not',search:'Notlarda ara',notesEmpty:'Henüz not yok.',searchEmpty:'Eşleşen not yok.',choose:'Bir not seç veya yeni bir not oluştur.',untitled:'Başlıksız not',title:'Başlık',body:'Not',noteHint:'Aklından geçenleri yaz…',save:'Kaydet',cancel:'Vazgeç',edit:'Düzenle',remove:'Sil',confirm:'Silmek istediğine emin misin?',yes:'Evet, sil',attach:'Fotoğraf ekle',attachments:'Ekli fotoğraflar',attachment:'Not fotoğrafı',detach:'Fotoğrafı kaldır',fileError:'En çok 4 JPEG, PNG, WebP, GIF veya AVIF ekleyebilirsin. Her biri en çok 6 MB olmalı.',badImage:'Bu dosya bir fotoğraf olarak açılamadı.',required:'Başlık, not veya fotoğraf ekle.',storageError:'Tarayıcı depolamasına erişilemedi veya yer kalmadı. Değişiklik kaydedilmedi.',loading:'Yükleniyor…',busy:'Kaydediliyor…',success:'Kaydedildi.',deleted:'Silindi.',taskLabel:'Yeni görev',taskPlace:'Yapılacak bir şey yaz…',add:'Görev ekle',all:'Tümü',active:'Açık',done:'Tamamlanan',filters:'Görev filtresi',tasksEmpty:'Bu listede görev yok.',count:'tamamlandı'},
    en:{notes:'Notes',todo:'To-Do',local:'Stored only in this browser',newNote:'New note',search:'Search notes',notesEmpty:'No notes yet.',searchEmpty:'No matching notes.',choose:'Choose a note or start a new one.',untitled:'Untitled note',title:'Title',body:'Note',noteHint:'Write what is on your mind…',save:'Save',cancel:'Cancel',edit:'Edit',remove:'Delete',confirm:'Are you sure you want to delete it?',yes:'Yes, delete',attach:'Add photo',attachments:'Attached photos',attachment:'Note photo',detach:'Remove photo',fileError:'Add up to 4 JPEG, PNG, WebP, GIF or AVIF photos, up to 6 MB each.',badImage:'This file could not be opened as an image.',required:'Add a title, note, or photo.',storageError:'Browser storage is unavailable or full. Your change was not saved.',loading:'Loading…',busy:'Saving…',success:'Saved.',deleted:'Deleted.',taskLabel:'New task',taskPlace:'Write something to do…',add:'Add task',all:'All',active:'Active',done:'Completed',filters:'Task filter',tasksEmpty:'There are no tasks in this list.',count:'completed'}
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
      tx.oncomplete=()=>resolve(request?.result);
      tx.onerror=tx.onabort=()=>reject(tx.error || request?.error || new Error('transaction'));
      request=work(tx.objectStore(store));
    });
  }
  const list=id=>transact(id,'readonly',store=>store.getAll());
  const save=(id,value)=>transact(id,'readwrite',store=>store.put(value));
  const del=(id,key)=>transact(id,'readwrite',store=>store.delete(key));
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
    const L=dict[locale==='en'?'en':'tr'];
    const notice=el('div',{class:'gkp-status',role:'status','aria-live':'polite'});
    const panel=el('div',{class:'gkp-pane'});
    const shell=el('section',{class:'gkp-app gkp-'+id,'aria-label':L[id],lang:locale==='en'?'en':'tr'},
      el('header',{class:'gkp-head'},el('div',{},el('h2',{},L[id]),prompt(L.local))),notice,panel);
    root.replaceChildren(shell);
    let data=[], version=0, chosen=null, edit=null, query='', filter='all', taskEdit=null, confirmTarget=null;
    let memoUrls=[];
    function freePictures() { memoUrls.forEach(URL.revokeObjectURL);memoUrls=[]; }
    const state={dispose(){version++;freePictures();unobserve.disconnect();}};
    const live=()=>renders.get(root)===state && shell.parentNode===root && shell.isConnected;
    const unobserve=new MutationObserver(()=>{if(!shell.isConnected)state.dispose();});
    unobserve.observe(document,{childList:true,subtree:true});
    renders.set(root,state);
    const setNotice=txt=>{if(live())notice.textContent=txt;};
    const sorted=()=>data.slice().sort((a,b)=>b.updated-a.updated || b.id-a.id);
    async function refresh() {
      const now=++version;
      try {
        const result=await list(id);
        if(live() && now===version){data=result;draw();}
      } catch { if(live() && now===version){panel.replaceChildren(prompt(L.storageError),button(L[id],refresh));setNotice('');} }
    }
    async function change(b, op, after, message=L.success) {
      if (b.disabled)return;
      b.disabled=true;setNotice(L.busy);
      try {
        const result=await op();
        if(!live())return;
        after(result);
        await refresh();
        setNotice(message);
      } catch {setNotice(L.storageError);}
      finally {if(b.isConnected)b.disabled=false;}
    }
    function aside() {
      const search=el('input',{type:'search',class:'gkp-search','aria-label':L.search,maxlength:120,placeholder:L.search});
      search.value=query;
      const entries=el('div',{class:'gkp-note-list'});
      const populate=()=>{
        const needle=query.trim().toLocaleLowerCase(locale==='en'?'en':'tr');
        const matches=sorted().filter(note=>!needle || (note.title+'\n'+note.body).toLocaleLowerCase(locale==='en'?'en':'tr').includes(needle));
        entries.replaceChildren(...(matches.length?matches.map(note=>{
          const title=note.title||L.untitled;
          const item=button(el('span',{},el('strong',{},title),el('small',{},new Date(note.updated).toLocaleDateString(locale==='en'?'en':'tr'))),()=>{
            if(edit)return;
            chosen=note.id;confirmTarget=null;draw();
            panel.querySelector('.gkp-note-title')?.focus();
          },'gkp-note-choice');
          item.setAttribute('aria-pressed',String(chosen===note.id));
          item.disabled=!!edit;
          return item;
        }):[prompt(query?L.searchEmpty:L.notesEmpty)]));
      };
      search.disabled=!!edit;
      search.addEventListener('input',()=>{query=search.value;populate();});
      populate();
      const add=button('+ '+L.newNote,()=>{
        edit={base:null,title:'',body:'',images:[]}; confirmTarget=null; draw(); panel.querySelector('.gkp-input-title')?.focus();
      },'gkp-major');
      add.disabled=!!edit;
      return el('aside',{class:'gkp-note-side'},add,search,entries);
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
        change(submit,()=>save(id,fields),key=>{chosen=key;edit=null;});
      });
      form.append(el('label',{},L.title,title),el('label',{},L.body,body),file);
      const gallery=photos(draft.images,true);if(gallery)form.append(gallery);
      form.append(row(lookup,submit,button(L.cancel,()=>{edit=null;setNotice('');draw();})));
      return form;
    }
    function noteMain() {
      if(edit)return noteEditor();
      const note=data.find(n=>n.id===chosen);
      if(!note)return el('div',{class:'gkp-empty'},el('span',{'aria-hidden':'true'},'▤'),prompt(L.choose));
      return el('article',{class:'gkp-note-body'},el('h3',{tabindex:'-1',class:'gkp-note-title'},note.title||L.untitled),
        note.body?el('p',{class:'gkp-note-text'},note.body):null,
        photos(note.images||[],false),
        confirmTarget===note.id?confirmRow(note.title||L.untitled,()=>del(id,note.id)):
          row(button(L.edit,()=>{edit={base:note.id,title:note.title,body:note.body,images:[...(note.images||[])]};draw();panel.querySelector('.gkp-input-title')?.focus();}),button(L.remove,()=>{confirmTarget=note.id;draw();},'gkp-danger')));
    }
    function drawNotes() {
      panel.replaceChildren(el('div',{class:'gkp-split'},aside(),el('div',{class:'gkp-note-main'},noteMain())));
    }
    function taskForm(task) {
      const editing=!!task;
      const input=el('input',{type:'text',placeholder:L.taskPlace,maxlength:220,required:true,'aria-label':editing?L.edit:L.taskLabel});
      if(editing)input.value=task.text;
      const submit=el('button',{type:'submit',class:'gkp-major'},editing?L.save:'+ '+L.add);
      const form=el('form',{class:'gkp-task-form'},input,submit,editing?button(L.cancel,()=>{taskEdit=null;draw();}):null);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        const text=input.value.trim();
        if(!text){input.focus();return;}
        const fields=editing?{...task,text,updated:Date.now()}:{text,done:false,updated:Date.now()};
        change(submit,()=>save(id,fields),()=>{taskEdit=null;});
      });
      return form;
    }
    function taskItem(task) {
      const item=el('li',{class:'gkp-task-item'+(task.done?' gkp-done':'')});
      if(task.id===taskEdit){item.append(taskForm(task));return item;}
      const check=el('input',{type:'checkbox',checked:task.done});
      check.addEventListener('change',()=>{const done=check.checked;check.checked=task.done;change(check,()=>save(id,{...task,done,updated:Date.now()}),()=>{});});
      item.append(el('label',{class:'gkp-task-check'},check,el('span',{},task.text)));
      if(confirmTarget===task.id){item.append(confirmRow(task.text,()=>del(id,task.id)));return item;}
      item.append(row(button(L.edit,()=>{taskEdit=task.id;confirmTarget=null;draw();panel.querySelector('li .gkp-task-form input')?.focus();}),button(L.remove,()=>{confirmTarget=task.id;draw();},'gkp-danger')));
      return item;
    }
    function drawTodo() {
      const done=data.filter(task=>task.done).length;
      const pills=el('div',{class:'gkp-actions gkp-filters',role:'group','aria-label':L.filters});
      for(const key of ['all','active','done']){
        const pill=button(L[key],()=>{filter=key;taskEdit=null;confirmTarget=null;draw();panel.querySelector('[data-gkp-selected=true]')?.focus();});
        pill.setAttribute('aria-pressed',String(key===filter));pill.dataset.gkpSelected=String(key===filter);pills.append(pill);
      }
      const visible=sorted().filter(task=>filter==='all'||(filter==='done'?task.done:!task.done));
      panel.replaceChildren(taskForm(null),el('div',{class:'gkp-task-top'},pills,prompt(done+'/'+data.length+' '+L.count)),visible.length?el('ul',{class:'gkp-task-list'},visible.map(taskItem)):prompt(L.tasksEmpty));
    }
    function draw() {if(!live())return;freePictures();id==='notes'?drawNotes():drawTodo();}
    panel.append(prompt(L.loading));refresh();return true;
  }
  window.GKProductivityNotes={render};
}());
