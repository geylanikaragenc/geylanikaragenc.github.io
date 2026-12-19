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
