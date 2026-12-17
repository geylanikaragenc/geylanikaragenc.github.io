(()=>{
 const one=id=>document.getElementById(id);
 const t=(a,b)=>document.documentElement.lang==='en'?b:a;
 const clean=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
 function filterFiles(){
   const query=clean(one('file-search').value.trim());
   let count=0;
   one('files').querySelectorAll('a').forEach(a=>{
     const labels=Array.from(a.querySelectorAll('span[lang]'),s=>s.textContent);
     if(!labels.length)labels.push(a.textContent);
     a.hidden=!labels.some(label=>clean(label).includes(query));
     if(!a.hidden)count++;
   });
   one('files').querySelector('output').textContent=count+t(' sonuç',count===1?' result':' results');
 }
 one('file-search').addEventListener('input',filterFiles);
 one('fetch-projects').addEventListener('click',async e=>{
   const btn=e.currentTarget, out=one('gh-feed');btn.disabled=true;out.textContent='…';
   try{
     const r=await fetch('https://api.github.com/users/geylanikaragenc/repos?sort=pushed&per_page=6',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
     if(!r.ok)throw Error();
     const data=await r.json();
     out.replaceChildren();
     for(const repo of data){
       if(!/^[\w.-]+$/.test(repo.name))continue;
       const a=document.createElement('a');a.href='https://github.com/geylanikaragenc/'+repo.name;
       a.textContent=repo.name+' · '+new Date(repo.pushed_at).toLocaleDateString(document.documentElement.lang)+' ↗';out.append(a);
     }
     if(!out.childElementCount)throw Error();
   }catch{out.textContent=t('Liste alınamadı. Profili doğrudan açabilirsin.','List unavailable. Open the profile below.')}
   finally{btn.disabled=false}
 });
 const answers=[
  ['sql|codlab|veritaban|database|postgres','CodLab için profil kaydı ve erişim yetkileri üzerinde çalıştım.','I worked on profile persistence and permissions in CodLab.','projeler/codlab/'],
  ['cv|ozgecmis|resume|egitim|education|okul','İstanbul Aydın Üniversitesi’nde siber güvenlik okuyorum.','I study cybersecurity at Istanbul Aydın University.','cv/'],
  ['staj|is basvur|is firsat|is teklif|is ariyor|basvuru|kariyer|intern|job|hiring|career|vacanc','Staj ve giriş seviyesi pozisyonlara açığım.','I am open to internships and entry-level roles.','mailto:geylani.karagenc34@gmail.com'],
  ['oyun|cyber|simulator|game|siber','Cyber Simulator, kararlarla ilerleyen bir siber güvenlik oyunu.','Cyber Simulator is a choice-driven cybersecurity game.','projeler/cyber-simulator/'],
  ['tablepay|odeme|payment','TablePay ile masadan ödeme sürecini inceleyebilirsin.','Explore table payments with TablePay.','projeler/tablepay/'],
  ['iletisim|iletisime|ulasab|ulasir|ulasmak|mail|posta|irtibat|contact|reach you|get in touch','Bana e-posta gönderebilirsin.','You can reach me by email.','mailto:geylani.karagenc34@gmail.com'],
  ['restoran|restaurant|menu','Restoran sitelerimi ve mobil menü çalışmalarımı inceleyebilirsin.','Explore my restaurant websites and mobile menus.','projeler/restoran-siteleri/'],
  ['quatro store|magaza','QuaTro Store projesini inceleyebilirsin.','Explore the QuaTro Store project.','projeler/quatro-store/']
 ];
 let lastAnswer=null;
 function renderAnswer(row){
   const out=one('answer');
   if(!row){out.textContent=t('CV, staj, iletişim, CodLab, oyun veya TablePay hakkında sorabilirsin.','Try CV, internships, contact, CodLab, games or TablePay.');return}
   const link=document.createElement('a');
   link.href=row[3]+(row[3].endsWith('/')?t('','en.html'):'');
   link.textContent=row[3].startsWith('mailto:')?row[3].slice(7):t('Aç','Open')+' ↗';
   out.replaceChildren(t(row[1],row[2])+' ',link);
 }
 async function answer(){
   const query=one('ask').value.trim();const out=one('answer');out.textContent='';
   lastAnswer=null;
   if(!query)return;
   const normalized=clean(query).replace(/[^a-z0-9]+/g,' ').trim();
   let row=[answers[5],answers[2],...answers].find(a=>new RegExp(a[0]).test(normalized));
   if(!row && document.documentElement.lang==='en' && window.LanguageModel){
     let session;
     try{
       if(await LanguageModel.availability()==='available'){
         session=await LanguageModel.create();
         const id=await session.prompt('Classify the portfolio question. Reply with one digit only. 0: CodLab SQL; 1: CV, education; 2: internships or jobs; 3: cyber game; 4: payments; 5: contact; 6: restaurant websites; 7: QuaTro Store; 8: other. Question: '+query);
         if(/^[0-7]$/.test(id.trim()))row=answers[Number(id.trim())];
       }
     }catch{}finally{session?.destroy()}
   }
   if(query!==one('ask').value.trim())return;
   lastAnswer={row};
   renderAnswer(row);
 }
 new MutationObserver(()=>{
   filterFiles();
   if(lastAnswer)renderAnswer(lastAnswer.row);
 }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 filterFiles();
 one('reply').onclick=answer;one('ask').onkeydown=e=>{if(e.key==='Enter')answer()};
})();
{
 const track=document.getElementById('tick-track');
 function uniqueHeadlines(){
   const seen=new Set();
   track.querySelectorAll('.tick-set:first-child .tick-it').forEach(item=>{
     item.hidden=seen.has(item.textContent);seen.add(item.textContent);
   });
 }
 new MutationObserver(uniqueHeadlines).observe(track,{childList:true});
 uniqueHeadlines();
}
