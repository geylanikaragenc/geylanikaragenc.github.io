/* Original exercises, no code execution, storage or auth. Only the optional tester form uses network. */
(() => {
  'use strict';
  const applicationEndpoint=window.GKCodLabApplication?.endpoint === '/api/codlab-test' ? '/api/codlab-test' : null;
  const content={
    tr:{label:'Mini deneme',heading:'QuaTro CodLab · Lite',intro:'Üç kısa alıştırmayla kodu okumayı ve ne yapacağını tahmin etmeyi dene. Bu bağımsız portföy demosu, QuaTro CodLab’ın tam sürümü değildir.',
      preview:'ALIŞTIRMA DEFTERİ',check:'Yanıtı kontrol et',retry:'Bir daha düşün.',next:'Sonraki alıştırma',finish:'Sonucu gör',done:'Tüm alıştırmaları çözdün.',repeat:'Yeniden başla',progress:'Alıştırma ilerlemesi',
      original:'QuaTro CodLab’ın tam sürümünü aç ↗',test:'Android sürümünü test etmek ister misin?',testBody:'Web sürümü yayında. Android uygulaması için test daveti planlanıyor.',gmail:'Gmail adresin',invite:'Test daveti iste',consent:'Test başvurum için Gmail adresimin iletilmesini kabul ediyorum.',privacy:'Aydınlatma metni',sent:'Test başvurun alındı.',failure:'Başvuru gönderilemedi. Biraz sonra tekrar dene.',sending:'Gönderiliyor…',closed:'Başvurular henüz açık değil. Bu önizleme Gmail adresi toplamaz ve e-posta göndermez.',
      chapters:[
        {title:'Kutuların sırası',prompt:'Ekranda hangi sayı görünür?',code:'let lamp = 2;\nlamp = lamp + 3;\nconsole.log(lamp);',options:['2','3','5'],right:2,explanation:'lamp önce 2’dir. İkinci satır 3 ekler ve sonucu yeniden lamp’e yazar.'},
        {title:'Karar kapısı',prompt:'Hangi metin yazdırılır?',code:'level = 4\nif level >= 5:\n    print("ileri")\nelse:\n    print("başla")',options:['ileri','başla','İkisi de'],right:1,explanation:'4, 5’e eşit veya büyük değildir; bu yüzden else içindeki komut çalışır.'},
        {title:'Say ve topla',prompt:'Döngü bittiğinde stars kaçtır?',code:'stars = 0\nfor step in [1, 2, 3]:\n    stars = stars + step\nprint(stars)',options:['6','3','0'],right:0,explanation:'Döngü sırayla 1, 2 ve 3 ekler: 0 + 1 + 2 + 3 = 6.'}
      ]},
    en:{label:'Mini demo',heading:'QuaTro CodLab · Lite',intro:'Read code and predict what it will do in three short exercises. This independent portfolio demo is not the full QuaTro CodLab app.',
      preview:'EXERCISE BOOK',check:'Check your answer',retry:'Think it through again.',next:'Next exercise',finish:'See results',done:'You solved all the exercises.',repeat:'Start again',progress:'Exercise progress',
      original:'Open the full QuaTro CodLab ↗',test:'Want to test the Android version?',testBody:'The web version is live. Test invitations for the Android app are planned.',gmail:'Your Gmail address',invite:'Request a test invitation',consent:'I agree to submit my Gmail address for this test application.',privacy:'Privacy notice',sent:'Your test application was received.',failure:'The application could not be sent. Please try again.',sending:'Sending…',closed:'Applications are not open yet. This preview does not collect Gmail addresses or send email.',
      chapters:[
        {title:'Order of operations',prompt:'Which number appears on the screen?',code:'let lamp = 2;\nlamp = lamp + 3;\nconsole.log(lamp);',options:['2','3','5'],right:2,explanation:'lamp starts at 2. The second line adds 3 and writes the new value back to lamp.'},
        {title:'The decision gate',prompt:'Which text is printed?',code:'level = 4\nif level >= 5:\n    print("go")\nelse:\n    print("start")',options:['go','start','Both'],right:1,explanation:'4 is not greater than or equal to 5, so the instruction inside else runs.'},
        {title:'Count and add',prompt:'What is stars after the loop ends?',code:'stars = 0\nfor step in [1, 2, 3]:\n    stars = stars + step\nprint(stars)',options:['6','3','0'],right:0,explanation:'The loop adds 1, 2, then 3: 0 + 1 + 2 + 3 = 6.'}
      ]}
  };
  let index=0, picked=-1, feedback='', finished=false;
  const make=(tag,attrs={},...items)=>{
    const node=document.createElement(tag);
    for(const [key,value]of Object.entries(attrs))if(value!=null&&value!==false)node.setAttribute(key,value===true?'':String(value));
    node.append(...items.flat().filter(x=>x!=null));return node;
  };
  const button=(label,fn,cls='')=>{
    const node=make('button',{type:'button',class:cls},label);
    node.addEventListener('click',fn);return node;
  };
  function getInvitation(L,lang) {
    const email=make('input',{type:'email',disabled:!applicationEndpoint,autocomplete:applicationEndpoint?'email':'off',
      name:'email',required:true,maxlength:254,pattern:'[^\\s@]+@[Gg][Mm][Aa][Ii][Ll]\\.[Cc][Oo][Mm]','aria-describedby':'cld-invite-disabled'});
    const send=make('button',{type:applicationEndpoint?'submit':'button',disabled:!applicationEndpoint},L.invite);
    const controls=make('div',{class:'cld-invite-field'},make('label',{},L.gmail,email),send);
    const notice=make('p',{id:'cld-invite-disabled',role:'status','aria-live':'polite'},applicationEndpoint?'':L.closed);
    const privacyLink=()=>make('a',{class:'cld-invite-policy',href:'/yasal/',target:'_blank',rel:'noopener noreferrer'},L.privacy);
    let content=controls;
    if(applicationEndpoint){
      const check=make('input',{type:'checkbox',required:true});
      content=make('form',{class:'cld-invite-form'},controls,
        make('label',{class:'cld-consent'},check,make('span',{},L.consent,' ',privacyLink())));
      content.addEventListener('submit',async e=>{
        e.preventDefault();
        if(send.disabled||!check.checked||!email.reportValidity())return;
        send.disabled=true;notice.textContent=L.sending;
        try{
          const response=await fetch(applicationEndpoint,{method:'POST',credentials:'omit',redirect:'error',
            headers:{'content-type':'application/json'},body:JSON.stringify({email:email.value.trim(),consent:true})});
          if(response.status!==200||(await response.json())?.ok!==true)throw Error('not accepted');
          notice.textContent=L.sent;content.reset();
        }catch{notice.textContent=L.failure;}
        finally{send.disabled=false;}
      });
    }
    return make('aside',{class:'cld-invite','aria-labelledby':'cld-invite-heading'},
      make('span',{class:'cld-bell','aria-hidden':'true'},'✦'),
      make('div',{},make('h3',{id:'cld-invite-heading'},L.test),make('p',{},L.testBody),content,notice,applicationEndpoint?null:privacyLink()));
  }
  function render(host,lang='tr',focus=false){
    const L=content[lang==='en'?'en':'tr'];
    const chapter=L.chapters[index];
    const step=make('b',{},finished?L.chapters.length:index+1);
    const hero=make('header',{class:'cld-hero'},make('span',{class:'cld-kicker'},'⌘  ',L.label),
      make('h2',{},L.heading),make('p',{},L.intro),
      make('a',{href:'https://geylanikaragenc.com/codlab/',target:'_blank',rel:'noopener noreferrer'},L.original));
    const invitation=getInvitation(L,lang);
    const lessonHead=make('div',{class:'cld-lesson-head'},make('span',{},L.preview),
      make('span',{'aria-label':L.progress},step,' / '+L.chapters.length));
    const heading=make('h3',{tabindex:'-1',class:'cld-focus'},finished?L.done:chapter.title);
    const lesson=make('section',{class:'cld-lesson'},lessonHead,heading);
    if(finished)lesson.append(button(L.repeat,()=>{index=0;picked=-1;feedback='';finished=false;render(host,lang,true);},'cld-main'));
    else {
      const code=make('pre',{},make('code',{},chapter.code));
      const input=make('fieldset',{},make('legend',{},chapter.prompt));
      const status=make('p',{class:'cld-feedback',role:'status','aria-live':'polite','data-result':feedback},feedback==='ok'?chapter.explanation:feedback==='wrong'?L.retry:'');
      const continuation=button(index+1===L.chapters.length?L.finish:L.next,()=>{
        if(feedback!=='ok')return;
        if(index+1===L.chapters.length)finished=true;else index++;
        feedback='';picked=-1;render(host,lang,true);
      },'cld-main');
      continuation.hidden=feedback!=='ok';
      const verify=button(L.check,()=>{
        if(picked<0)return;
        if(picked===chapter.right){
          feedback='ok';status.dataset.result='ok';status.textContent=chapter.explanation;
          input.disabled=true;verify.hidden=true;continuation.hidden=false;continuation.focus();
        } else{feedback='wrong';status.dataset.result='wrong';status.textContent=L.retry;}
      },'cld-main');
      verify.disabled=picked<0;verify.hidden=feedback==='ok';
      input.disabled=feedback==='ok';
      chapter.options.forEach((answer,i)=>{
        const radio=make('input',{type:'radio',name:'cld-answer',value:i,checked:picked===i});
        radio.addEventListener('change',()=>{picked=i;verify.disabled=false;feedback='';status.dataset.result='';status.textContent='';});
        input.append(make('label',{class:'cld-answer'},radio,make('span',{},answer)));
      });
      lesson.append(code,input,status,make('div',{class:'cld-buttons'},verify,continuation));
    }
    host.replaceChildren(make('div',{class:'cld-app',lang},hero,lesson,invitation));
    if(focus)heading.focus({preventScroll:true});
  }
  window.GKCodlabLite=Object.freeze({render});
})();
