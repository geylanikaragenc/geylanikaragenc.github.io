const lang=document.documentElement.lang;
const translations={"tr": {"Email": "E-posta", "Name": "Ad", "Phone": "Telefon", "Status": "Durum", "Notes": "Notlar", "Updated": "Güncellenme", "Active": "Aktif", "Lead": "Potansiyel", "Pending": "Beklemede", "Inactive": "Pasif", "Wrong email or password.": "E-posta veya şifre yanlış.", "Edit": "Düzenle", "Delete": "Sil", "Edit client": "Müşteriyi düzenle", "Add client": "Müşteri ekle", "Admin": "Yönetici", "Manager": "Sorumlu", "Delete %s?": "«%s» silinsin mi?", "Weekly bread order, prefers email.": "Haftalık ekmek siparişi. E-postayı tercih ediyor.", "Asked for a quote on the premium plan.": "Premium plan için teklif istedi.", "Contract renewal in March.": "Sözleşme mart ayında yenilenecek.", "Waiting for signed agreement.": "İmzalı sözleşme bekleniyor.", "Paused service over winter.": "Hizmete kış boyunca ara verdi.", "Referred by Harbor Dental.": "Harbor Dental'in yönlendirmesiyle geldi.", "Two locations, billing to HQ.": "İki şube var. Faturalar merkeze gönderiliyor."}, "de": {"Email": "E-Mail", "Name": "Name", "Phone": "Telefon", "Status": "Status", "Notes": "Notizen", "Updated": "Aktualisiert", "Active": "Aktiv", "Lead": "Interessent", "Pending": "Ausstehend", "Inactive": "Inaktiv", "Wrong email or password.": "E-Mail-Adresse oder Passwort ist falsch.", "Edit": "Bearbeiten", "Delete": "Löschen", "Edit client": "Kunde bearbeiten", "Add client": "Kunde hinzufügen", "Admin": "Admin", "Manager": "Teamleitung", "Delete %s?": "„%s“ löschen?", "Weekly bread order, prefers email.": "Wöchentliche Brotbestellung. Bevorzugt E-Mail.", "Asked for a quote on the premium plan.": "Bat um ein Angebot für den Premium-Tarif.", "Contract renewal in March.": "Vertragsverlängerung im März.", "Waiting for signed agreement.": "Wartet auf den unterschriebenen Vertrag.", "Paused service over winter.": "Der Dienst pausierte über den Winter.", "Referred by Harbor Dental.": "Auf Empfehlung von Harbor Dental.", "Two locations, billing to HQ.": "Zwei Standorte. Rechnungen gehen an die Zentrale."}};
const t=key=>translations[lang]?.[key]??key;
const USERS={"admin@demo.com":{pw:"admin123",role:"admin",name:"Admin"},"manager@demo.com":{pw:"manager123",role:"manager",name:"Manager"}};
const SEED=[
 {name:"Northwind Bakery",phone:"+44 20 7946 0101",email:"orders@northwind.example",notes:"Weekly bread order, prefers email.",status:"Active"},
 {name:"Lena Fischer",phone:"+49 30 901820",email:"lena.f@example.com",notes:"Asked for a quote on the premium plan.",status:"Lead"},
 {name:"Harbor Dental",phone:"+1 415 555 0134",email:"office@harbordental.example",notes:"Contract renewal in March.",status:"Active"},
 {name:"Marco Bianchi",phone:"+39 06 555 0199",email:"marco.b@example.com",notes:"Waiting for signed agreement.",status:"Pending"},
 {name:"Green Leaf Café",phone:"+44 161 555 0175",email:"hello@greenleaf.example",notes:"Paused service over winter.",status:"Inactive"},
 {name:"Aylin Demir",phone:"+90 212 555 0142",email:"aylin.d@example.com",notes:"Referred by Harbor Dental.",status:"Lead"},
 {name:"Summit Fitness",phone:"+1 303 555 0188",email:"team@summitfit.example",notes:"Two locations, billing to HQ.",status:"Active"}
];
let mem={clients:null,session:null};
const store={
  get(k,d){try{const v=localStorage.getItem("crm_"+k);return v?JSON.parse(v):d}catch(e){return mem[k]??d}},
  set(k,v){mem[k]=v;try{localStorage.setItem("crm_"+k,JSON.stringify(v))}catch(e){}}
};
let clients=store.get("clients",null);
if(!clients){const now=Date.now();clients=SEED.map((c,i)=>({id:crypto.randomUUID?crypto.randomUUID():String(now+i),...c,updated:now-i*86400000*3}));store.set("clients",clients)}
let session=store.get("session",null), sortKey="updated", sortDir=-1, editingId=null, originalNote="";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showApp(){$("login").style.display="none";$("app").style.display="block";$("whoami").textContent=`${t(USERS[session].name)}`;render()}
function showLogin(){$("app").style.display="none";$("login").style.display="grid"}
$("loginForm").onsubmit=e=>{e.preventDefault();const em=$("email").value.trim().toLowerCase(),u=USERS[em];
  if(!u||u.pw!==$("pw").value){$("loginErr").textContent=t("Wrong email or password.");return}
  $("loginErr").textContent="";session=em;store.set("session",session);showApp()};
$("logout").onclick=()=>{session=null;store.set("session",null);showLogin()};
function render(){
  const q=$("search").value.trim().toLocaleLowerCase(lang),f=$("filter").value;
  let list=clients.filter(c=>(!f||c.status===f)&&(!q||[c.name,c.phone,c.email,t(c.notes),c.notes].join(" ").toLocaleLowerCase(lang).includes(q)));
  list.sort((a,b)=>{const x=a[sortKey],y=b[sortKey];return (x>y?1:x<y?-1:0)*sortDir});
  const isAdmin=USERS[session].role==="admin";
  $("rows").innerHTML=list.map(c=>`<tr>
    <td><b>${esc(c.name)}</b></td><td>${esc(c.phone)}</td><td>${esc(c.email)}</td><td class="notes">${esc(t(c.notes))}</td>
    <td><span class="pill ${esc(c.status)}">${esc(t(c.status))}</span></td>
    <td>${new Date(c.updated).toLocaleDateString(lang)}</td>
    <td><div class="row-actions"><button class="btn ghost" data-edit="${c.id}">${esc(t("Edit"))}</button>${isAdmin?`<button class="btn danger" data-del="${c.id}">${esc(t("Delete"))}</button>`:""}</div></td></tr>`).join("");
  $("empty").style.display=list.length?"none":"block";
  const n=s=>clients.filter(c=>c.status===s).length;
  $("sTotal").textContent=clients.length;$("sActive").textContent=n("Active");$("sLead").textContent=n("Lead");$("sPending").textContent=n("Pending");
}
$("search").oninput=render;$("filter").onchange=render;
document.querySelectorAll("th[data-k]").forEach(th=>th.onclick=()=>{const k=th.dataset.k;sortDir=sortKey===k?-sortDir:1;sortKey=k;render()});
function openForm(c){editingId=c?c.id:null;$("modalTitle").textContent=t(c?"Edit client":"Add client");
  $("fName").value=c?.name||"";$("fPhone").value=c?.phone||"";$("fEmail").value=c?.email||"";$("fStatus").value=c?.status||"Lead";originalNote=c?.notes||"";$("fNotes").value=t(originalNote);
  $("overlay").classList.add("open");$("fName").focus()}
$("addBtn").onclick=()=>openForm(null);
$("cancel").onclick=()=>$("overlay").classList.remove("open");
$("overlay").onclick=e=>{if(e.target.id==="overlay")$("overlay").classList.remove("open")};
$("clientForm").onsubmit=e=>{e.preventDefault();
  const data={name:$("fName").value.trim(),phone:$("fPhone").value.trim(),email:$("fEmail").value.trim(),status:$("fStatus").value,notes:editingId&&$("fNotes").value.trim()===t(originalNote)?originalNote:$("fNotes").value.trim(),updated:Date.now()};
  if(!data.name)return;
  if(editingId){clients=clients.map(c=>c.id===editingId?{...c,...data}:c)}else{clients.unshift({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),...data})}
  store.set("clients",clients);$("overlay").classList.remove("open");render()};
$("rows").onclick=e=>{const ed=e.target.dataset.edit,del=e.target.dataset.del;
  if(ed)openForm(clients.find(c=>c.id===ed));
  if(del&&USERS[session].role==="admin"){const c=clients.find(x=>x.id===del);if(c&&window.confirm?confirmSafe(c.name):true){clients=clients.filter(x=>x.id!==del);store.set("clients",clients);render()}}};
function confirmSafe(name){try{return confirm(t("Delete %s?").replace("%s",()=>name))}catch(e){return true}}
$("exportBtn").onclick=()=>{const head=["Name","Phone","Email","Status","Notes","Updated"].map(t).map(v=>`"${v.replace(/"/g,'""')}"`);
  const rows=clients.map(c=>[c.name,c.phone,c.email,t(c.status),t(c.notes),new Date(c.updated).toISOString()].map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(","));
  const blob=new Blob([[head.join(","),...rows].join("\n")],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="clients.csv";a.click()};
if(session&&USERS[session])showApp();else showLogin();
