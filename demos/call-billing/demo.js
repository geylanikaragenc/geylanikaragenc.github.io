const lang=document.documentElement.lang;
const strings={"tr": {"No match": "Eşleşme yok", "UK Landline": "Birleşik Krallık sabit hat", "UK Mobile": "Birleşik Krallık mobil", "Spain": "İspanya", "Spain Mobile": "İspanya mobil", "France": "Fransa", "France Mobile": "Fransa mobil", "Germany": "Almanya", "USA/Canada": "ABD/Kanada", "Ireland": "İrlanda", "Turkey": "Türkiye", "Turkey Mobile": "Türkiye mobil"}, "de": {"No match": "Kein Tarif", "UK Landline": "Vereinigtes Königreich Festnetz", "UK Mobile": "Vereinigtes Königreich Mobilfunk", "Spain": "Spanien", "Spain Mobile": "Spanien Mobilfunk", "France": "Frankreich", "France Mobile": "Frankreich Mobilfunk", "Germany": "Deutschland", "USA/Canada": "USA/Kanada", "Ireland": "Irland", "Turkey": "Türkei", "Turkey Mobile": "Türkei Mobilfunk"}};
const t=key=>strings[lang]?.[key]??key;
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const number=(value,min,max=min)=>value.toLocaleString(lang,{minimumFractionDigits:min,maximumFractionDigits:max});
const SAMPLE_RATES=`destination,dial_code,rate_per_min
UK Landline,441,0.010
UK Landline,442,0.010
UK Mobile,447,0.035
Spain,34,0.040
Spain Mobile,346,0.060
France,33,0.035
France Mobile,336,0.070
Germany,49,0.030
USA/Canada,1,0.012
Ireland,353,0.032
Turkey,90,0.080
Turkey Mobile,905,0.110`;
const SAMPLE_CDR=`datetime,extension,dialled_number,duration_sec
2026-11-02 09:14,201,00349123456789,125
2026-11-02 09:40,201,07700 900123,61
2026-11-02 10:05,202,+33 1 42 68 53 00,300
2026-11-02 11:22,203,0034612345678,47
2026-11-03 14:10,202,02079460101,600
2026-11-03 15:01,201,+1 415 555 0134,180
2026-11-04 08:55,204,00905321234567,95
2026-11-04 09:30,203,0049301234567,59
2026-11-04 16:45,204,0088 1234 5678,30
2026-11-05 12:00,202,+353 1 555 0199,240
2026-11-05 12:30,201,0033612345678,15`;
const $=id=>document.getElementById(id);
$("rates").value=SAMPLE_RATES.split("\n").map((line,i)=>i?line.replace(/^[^,]+/,t):line).join("\n");$("cdr").value=SAMPLE_CDR;
function parseCSV(t){const lines=t.trim().split(/\r?\n/).filter(l=>l.trim());const head=lines.shift().split(",").map(h=>h.trim().toLowerCase());
  return lines.map(l=>{const v=l.split(",");const o={};head.forEach((h,i)=>o[h]=(v[i]??"").trim());return o})}
function normalise(num,strip){let n=num.replace(/[^\d+]/g,"");if(n.startsWith("+"))return n.slice(1);if(strip&&n.startsWith(strip))return n.slice(strip.length);
  // UK national format (0xxxx) -> 44xxxx
  if(n.startsWith("0"))return "44"+n.slice(1);return n}
let lastCalls=[],lastExt=[];
function run(){
  const rates=parseCSV($("rates").value).map(r=>({dest:r.destination,code:String(r.dial_code).replace(/\D/g,""),rate:parseFloat(r.rate_per_min)})).filter(r=>r.code&&!isNaN(r.rate)).sort((a,b)=>b.code.length-a.code.length);
  const inc=+$("inc").value, minsec=+$("minsec").value||0, cur=$("cur").value, strip=$("strip").value.trim();
  const calls=parseCSV($("cdr").value).map(c=>{
    const num=normalise(c.dialled_number||"",strip), dur=parseInt(c.duration_sec,10)||0;
    const r=rates.find(x=>num.startsWith(x.code));
    const billed=dur<=0?0:Math.max(minsec,Math.ceil(dur/inc)*inc);
    const cost=r?billed/60*r.rate:null;
    return {dt:c.datetime,ext:c.extension,raw:c.dialled_number,num,dur,billed,dest:r?r.dest:t("No match"),code:r?r.code:"",rate:r?r.rate:null,cost};
  });
  const byExt=Object.create(null);calls.forEach(c=>{const e=byExt[c.ext]||(byExt[c.ext]={ext:c.ext,calls:0,sec:0,cost:0});e.calls++;if(c.cost!==null){e.sec+=c.billed;e.cost+=c.cost}});
  const ext=Object.values(byExt).sort((a,b)=>b.cost-a.cost);
  const f=v=>v===null?"–":cur+number(v,2,4);
  $("callRows").innerHTML=calls.map(c=>`<tr><td>${esc(c.dt)}</td><td>${esc(c.ext)}</td><td>${esc(c.raw)}</td><td class="${c.cost===null?"warn":""}">${esc(c.dest)}</td><td>${esc(c.code)}</td><td class="num">${c.dur}s</td><td class="num">${c.billed}</td><td class="num">${c.rate===null?"–":cur+number(c.rate,3)}</td><td class="num">${f(c.cost)}</td></tr>`).join("");
  $("extRows").innerHTML=ext.map(e=>`<tr><td><b>${esc(e.ext)}</b></td><td class="num">${e.calls}</td><td class="num">${number(e.sec/60,1)}</td><td class="num"><b>${cur}${number(e.cost,2)}</b></td></tr>`).join("");
  const billedCalls=calls.filter(c=>c.cost!==null);
  $("kCalls").textContent=billedCalls.length;$("kMins").textContent=number(billedCalls.reduce((s,c)=>s+c.billed,0)/60,1);
  $("kTotal").textContent=cur+number(billedCalls.reduce((s,c)=>s+c.cost,0),2);
  const un=calls.length-billedCalls.length;$("kUnmatched").textContent=un;$("kUnmatched").className="n "+(un?"warn":"ok");
  lastCalls=calls;lastExt=ext;
}
function dl(name,rows){const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=name;a.click()}
$("run").onclick=run;
$("dlCalls").onclick=()=>dl("call_costs.csv",[["datetime","extension","dialled_number","destination","dial_code","duration_sec","billed_sec","rate_per_min","cost"],...lastCalls.map(c=>[c.dt,c.ext,c.raw,c.dest,c.code,c.dur,c.billed,c.rate??"",c.cost===null?"":c.cost.toFixed(4)])]);
$("dlExt").onclick=()=>dl("extension_totals.csv",[["extension","calls","billable_minutes","cost"],...lastExt.map(e=>[e.ext,e.calls,(e.sec/60).toFixed(2),e.cost.toFixed(2)])]);
function loadFile(input,target){input.onchange=()=>{const f=input.files[0];if(!f)return;f.text().then(t=>{$(target).value=t;run()})}}
loadFile($("rateFile"),"rates");loadFile($("cdrFile"),"cdr");
run();
