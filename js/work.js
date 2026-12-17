(()=>{
 const one=id=>document.getElementById(id);
 const t=(a,b)=>document.documentElement.lang==='en'?b:a;
 const clean=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
 one('file-search').addEventListener('input',e=>{
   let count=0;
   one('files').querySelectorAll('a').forEach(a=>{
     a.hidden=!clean(a.textContent).includes(clean(e.target.value.trim()));
     if(!a.hidden)count++;
   });
   one('files').querySelector('output').textContent=count+t(' sonuç',' results');
 });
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
  ['staj|contact|iş başvurusu|iletisim|intern|mail|job','Staj ve giriş seviyesi pozisyonlara açığım.','I am open to internships and entry-level roles.','mailto:geylani.karagenc34@gmail.com'],
  ['oyun|cyber|simulator|game|siber','Cyber Simulator, kararlarla ilerleyen bir siber güvenlik oyunu.','Cyber Simulator is a choice-driven cybersecurity game.','projeler/cyber-simulator/'],
  ['tablepay|odeme|payment','TablePay ile masadan ödeme sürecini inceleyebilirsin.','Explore table payments with TablePay.','projeler/tablepay/']
 ];
 async function answer(){
   const query=one('ask').value.trim();const out=one('answer');out.textContent='';
   if(!query)return;
   let row=answers.find(a=>new RegExp(a[0]).test(clean(query)));
   if(!row && document.documentElement.lang==='en' && window.LanguageModel){
     let session;
     try{
       if(await LanguageModel.availability()==='available'){
         session=await LanguageModel.create();
         const id=await session.prompt('Classify the portfolio question. Reply with one digit only. 0: CodLab SQL; 1: CV, education; 2: contact or internships; 3: cyber game; 4: payments; 5: other. Question: '+query);
         if(/^[0-4]$/.test(id.trim()))row=answers[Number(id.trim())];
       }
     }catch{}finally{session?.destroy()}
   }
   if(query!==one('ask').value.trim())return;
   if(!row){out.textContent=t('CV, staj, CodLab, oyun veya TablePay hakkında sorabilirsin.','Try CV, internships, CodLab, games or TablePay.');return}
   const link=document.createElement('a');link.href=row[3]+(row[3].endsWith('/')?t('','en.html'):'');
   link.textContent=t('Aç','Open')+' ↗';out.replaceChildren(t(row[1],row[2])+' ',link);
 }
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
