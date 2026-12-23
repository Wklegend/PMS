/* PMS — الإعدادات: الدخول، لوحة المشرف، فريقي، طلب مساعدة (نسخة تجريبية)
   Trial build: everything runs in the browser. For production, verify the
   Google token and filter the data on a server (see README). */
(function(){
const C=window.PMS_CONFIG||{};
const LL=(a,e)=>{try{return window.PMSX.L(a,e)}catch(_){return a}};const UI=()=>{try{return window.PMSX.ui()}catch(_){return 'ar'}};const TSX=()=>window.PMSX&&window.PMSX.TS;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const low=s=>String(s||'').trim().toLowerCase();
const SRV=(C.APPS_SCRIPT_URL&&/^https:\/\//.test(C.APPS_SCRIPT_URL))?C.APPS_SCRIPT_URL:null;
async function api(action,extra){
  if(!SRV||!me||!me.token)return null;
  try{const r=await fetch(SRV,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({token:me.token,action:action},extra||{}))});
    if(!r.ok)return null;const j=await r.json();return (j&&j.ok)?j:null}catch(_){return null}
}
async function serverSync(){ // بعد الدخول: الصلاحية والصفوف من الخادم (الحارس الفعلي)
  const m=await api('me');if(m){me.srole=m.role;put('pms-user',me)}
  const s=await api('staff');if(s&&s.rows){roster=s.rows.map(x=>({name:x.name,email:low(x.email),title:x.title,dept:x.dept,mgr:low(x.mgr)}));demo=false}
}
const DEMO=[
 ['عبدالله الراشد','ceo@example.com','Chief Executive Officer','الإدارة التنفيذية',''],
 ['نورة السالم','hr@example.com','HR Manager','الموارد البشرية','ceo@example.com'],
 ['خالد المشرف','admin@example.com','PMS Administrator','الموارد البشرية','hr@example.com'],
 ['سعد الأحمد','saad@example.com','Head of Technical Training','الشؤون الأكاديمية','ceo@example.com'],
 ['فلان بن فلان','fulan@example.com','ELM Instructor','الشؤون الأكاديمية','saad@example.com'],
 ['محمد علي','m.ali@example.com','Trainer / Instructor','الشؤون الأكاديمية','saad@example.com'],
 ['سارة خالد','sara@example.com','Business Development Manager','تطوير الأعمال','ceo@example.com'],
 ['ريم عمر','reem@example.com','Business Development Officer','تطوير الأعمال','sara@example.com'],
 ['فهد ناصر','fahad@example.com','Operations Officer','العمليات','hr@example.com']
].map(r=>({name:r[0],email:r[1],title:r[2],dept:r[3],mgr:r[4]}));
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(_){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
let roster=get('pms-roster',null),me=get('pms-user',null),demo=!roster;
if(!roster)roster=DEMO;

/* ---------- data ---------- */
function parse(text){
  const rows=[],t=String(text||'').replace(/\r/g,'');const sep=t.split('\n')[0].includes('\t')?'\t':',';
  let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===sep){row.push(f);f=''}else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else f+=c}
  if(f||row.length){row.push(f);rows.push(row)}
  const out=rows.filter(r=>r.some(x=>x.trim())).map(r=>({name:(r[0]||'').trim(),email:low(r[1]),title:(r[2]||'').trim(),dept:(r[3]||'').trim(),mgr:low(r[4])}));
  if(out.length&&!/@/.test(out[0].email))out.shift(); // header row
  return out.filter(r=>/@/.test(r.email));
}
async function loadSheet(){
  if(!C.SHEET_CSV_URL||!/^https:\/\//.test(C.SHEET_CSV_URL))return;
  try{const r=await fetch(C.SHEET_CSV_URL,{cache:'no-store'});if(r.ok){const d=parse(await r.text());if(d.length){roster=d;demo=false}}}catch(_){}
}
const isIn=(list,e)=>(list||[]).map(low).includes(low(e));
function role(e){
  if(!e)return 'none';
  if(SRV&&me&&low(e)===low(me.email)&&me.srole)return me.srole;
  if(isIn(C.SUPER_ADMINS,e))return 'super';
  if(isIn(C.ALL_ACCESS,e))return 'all';
  if(roster.some(r=>r.mgr===low(e)))return 'manager';
  if(roster.some(r=>r.email===low(e)))return 'employee';
  return 'unknown';
}
function team(e){ // direct and indirect reports
  const out=[],seen=new Set([low(e)]);let q=[low(e)];
  while(q.length){const n=[];roster.forEach(r=>{if(q.includes(r.mgr)&&!seen.has(r.email)){seen.add(r.email);out.push(r);n.push(r.email)}});q=n}
  return out;
}
function visible(){
  const r=role(me&&me.email);
  if(SRV&&me&&me.srole)return roster; // الخادم أعاد الصفوف المسموح بها فقط
  if(r==='super'||r==='all')return roster;
  if(r==='manager')return team(me.email);
  if(r==='employee')return roster.filter(x=>x.email===low(me.email));
  return [];
}
const RN={super:['المشرف العام','Super admin'],all:['صلاحية كاملة (الإدارة التنفيذية / الموارد البشرية)','Full access (Executive / HR)'],manager:['مدير','Manager'],employee:['موظف','Employee'],unknown:['غير مسجّل في البيانات','Not in the staff list'],none:['','']};

/* ---------- UI ---------- */
const ctl=document.getElementById('ctl');if(!ctl)return;
const gb=document.createElement('button');gb.id='gear';gb.setAttribute('aria-haspopup','true');
const ICON='<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e8eef7"/><circle cx="12" cy="9.2" r="4" fill="#5f7aa8"/><path d="M4.6 19.2c1.6-3 4.3-4.6 7.4-4.6s5.8 1.6 7.4 4.6A10.9 10.9 0 0 1 12 23a10.9 10.9 0 0 1-7.4-3.8z" fill="#5f7aa8"/></svg>';
function paintGb(){if(me&&me.pic&&/^https:\/\//.test(me.pic)){gb.innerHTML='';const im=document.createElement('img');im.src=me.pic;im.alt='';im.referrerPolicy='no-referrer';im.onerror=()=>{gb.innerHTML=me&&me.email?'<span class="ini">'+E(me.email[0].toUpperCase())+'</span>':ICON};gb.appendChild(im)}else if(me&&me.email){gb.innerHTML='<span class="ini">'+E(me.email[0].toUpperCase())+'</span>'}else gb.innerHTML=ICON;gb.dataset.tip=me?me.email:LL('تسجيل الدخول','Sign in');gb.removeAttribute('title');gb.setAttribute('aria-label',gb.dataset.tip)}
const anchor=document.getElementById('jump')||document.getElementById('ui');ctl.insertBefore(gb,anchor);paintGb();
const menu=document.createElement('div');menu.id='gm';menu.hidden=true;menu.setAttribute('role','menu');document.body.appendChild(menu);
const dlg=document.createElement('div');dlg.id='adm';dlg.hidden=true;dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');
dlg.innerHTML='<div class="ab"><button class="ax" aria-label="Close">×</button><div class="ac"></div></div>';document.body.appendChild(dlg);
const body=dlg.querySelector('.ac');
dlg.addEventListener('click',e=>{if(e.target===dlg)close()});dlg.querySelector('.ax').onclick=close;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.hidden){e.stopPropagation();close()}},true);
['click','keydown','pointerdown'].forEach(t=>dlg.addEventListener(t,e=>e.stopPropagation()));
function open(html){body.innerHTML=html;dlg.hidden=false;menu.hidden=true}
function close(){dlg.hidden=true;pending=null}


function buildMenu(){
  const r=role(me&&me.email),it=[],hasPanel=['super','all','manager','employee'].includes(r);
  if(!me)it.push(['login','🔐',LL('تسجيل الدخول','Sign in')]);
  else{
    it.push(`<div class="gh">${me.pic?`<img src="${E(me.pic)}" alt="" referrerpolicy="no-referrer">`:''}<div><b>${E(me.email)}</b><small>${E(LL('الصلاحية: ','Role: ')+LL(RN[r][0],RN[r][1]))}</small></div></div>`);
    if(hasPanel)it.push(['panel','🗂',LL({super:'لوحة المشرف',all:'جميع الموظفين',manager:'فريقي',employee:'بياناتي'}[r],{super:'Admin panel',all:'All staff',manager:'My team',employee:'My details'}[r])]);
    it.push(['logout','↩',LL('تسجيل الخروج','Sign out')]);
  }
  menu.innerHTML=it.map(x=>typeof x==='string'?x:`<button role="menuitem" data-a="${x[0]}"><span>${x[1]}</span>${E(x[2])}</button>`).join('');
  menu.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();act(b.dataset.a)});
}
gb.addEventListener('click',e=>{e.stopPropagation();if(menu.hidden){buildMenu();menu.hidden=false;const b=menu.querySelector('button');b&&b.focus()}else menu.hidden=true});
menu.addEventListener('click',e=>e.stopPropagation());
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==gb)menu.hidden=true});

function act(a){
  if(a==='login')return login();
  if(a==='logout'){me=null;put('pms-user',null);try{google.accounts.id.disableAutoSelect()}catch(_){}menu.hidden=true;paintGb();return}
  if(a==='panel')return panel();
  if(a==='data')return dataPanel();
  if(a==='help')return help();
}

/* ---------- sign in ---------- */
let pending=null;
async function setUser(email,name,src,pic,token){me={email:low(email),name:name||'',src,pic:pic||'',token:token||''};put('pms-user',me);paintGb();
  if(SRV&&token){try{await serverSync()}catch(_){}}
  if(pending){const f=pending;pending=null;close();prefill();f()}else panel()}
function prefill(){try{const TS=TSX(),r=roster.find(x=>x.email===low(me.email));if(TS&&r&&(!TS.name||TS.name==='Fulan bin Fulan'))TS.name=r.name}catch(_){}}
window.PMS_BEFORE_TRY=f=>{if(me){prefill();f()}else{pending=f;login(true)}};
window.PMS_SUBMIT=async(T,R)=>{
  if(SRV&&me&&me.token){
    const data={name:T.name,email:me.email,total:Math.round(R.T*100)/100,band:R.band[0],
      core:Math.round(R.A*100)/100,job:Math.round(R.B*100)/100,obj:Math.round(R.C*100)/100,
      refl:T.refl||'',emp:T.emp||'',ev:T.ev||'',dev:T.dev||''};
    const res=await api('submit',{data});
    if(res&&res.saved)return LL('تم إرسال النموذج وحفظه في جوجل شيت.','The form was submitted and saved to Google Sheets.');
    return LL('تعذّر الحفظ في الخادم. حاول مرة أخرى.','Could not save to the server. Please try again.');
  }
  const r=me?roster.find(x=>x.email===low(me.email)):null,to=(r&&r.mgr)||C.HELP_EMAIL||'';
  const subs=get('pms-submissions',[]);subs.push({at:new Date().toISOString(),email:me?me.email:'',name:T.name,total:Math.round(R.T*100)/100,band:R.band[0],to});put('pms-submissions',subs);
  const nl='\n',body=['Employee: '+T.name+' <'+(me?me.email:'')+'>','Total: '+(Math.round(R.T*100)/100)+'%  ('+R.band[0]+')','Core: '+(Math.round(R.A*100)/100)+' / '+R.W.c,'Job: '+(Math.round(R.B*100)/100)+' / '+R.W.j,'Objectives: '+(Math.round(R.C*100)/100)+' / '+R.W.o,'','Self-reflection:',T.refl||'','','Employee comments:',T.emp||''].join(nl);
  setTimeout(()=>{location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent('PMS appraisal: '+T.name)+'&body='+encodeURIComponent(body)},300);
  return LL('تم حفظ النموذج، وفُتحت رسالة بريد جاهزة إلى ','The form is saved, and a ready email to ')+to+LL(' لإرسالها.',' has opened for you to send.');
};
function login(fromTry){
  const g=!!C.GOOGLE_CLIENT_ID;
  const chips=[['admin@example.com','المشرف العام','Super admin'],['ceo@example.com','المدير التنفيذي','CEO'],['hr@example.com','الموارد البشرية','HR'],['saad@example.com','مدير قسم','Manager'],['fulan@example.com','موظف','Employee']];
  open(`<h3>🔐 ${E(LL('تسجيل الدخول','Sign in'))}</h3>`+(fromTry?`<p>${E(LL('سجّل الدخول لبدء تعبئة نموذج التقييم.','Sign in to start filling in the appraisal form.'))}</p>`:'')+
   `<div class="loginbox">
      <div class="arrowhint"><span class="ah">👇</span><span>${E(LL('الرجاء تسجيل الدخول بحساب المعهد','Please sign in with your institute account'))}</span></div>
      <div id="gsi"></div>`+
      (g?'':`<button class="gbtn" id="gdemo"><span class="gg">G</span>${E(LL('الدخول بحساب المعهد (Google)','Sign in with your institute account (Google)'))}</button>
       <p class="mut gnote" hidden>${E(LL('سيعمل الدخول بجوجل بعد إضافة معرّف العميل في الإعدادات. استخدم الآن الدخول التجريبي بالأسفل.','Google sign-in works once the client ID is added in settings. For now use the trial sign-in below.'))}</p>`)+
   `</div>
    <div class="ordiv"><span>${E(LL('أو','or'))}</span></div>
    <div class="trialbox">
      <p class="mut" style="margin:0 0 8px">${E(LL('الدخول التجريبي (دون تحقق — لا تستخدم بيانات حقيقية):','Trial sign-in (no verification — do not use real data):'))}</p>
      <div class="row2"><input type="email" id="lem" placeholder="name@example.com" autocomplete="off" style="flex:1"><button class="pb sec" id="lgo">${E(LL('دخول تجريبي','Trial'))}</button></div>
      <div class="chips2" style="margin-top:10px">${chips.map(x=>`<button data-e="${x[0]}">${E(LL(x[1],x[2]))}</button>`).join('')}</div>
    </div>`);
  if(g){
    const init=()=>{try{google.accounts.id.initialize({client_id:C.GOOGLE_CLIENT_ID,hd:C.ALLOWED_DOMAIN||undefined,callback:r=>{try{const p=JSON.parse(decodeURIComponent(escape(atob(r.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))));const dom=low(C.ALLOWED_DOMAIN);if(p.email&&p.email_verified!==false&&(!dom||low(p.email).endsWith('@'+dom)))setUser(p.email,p.name,'google',p.picture,r.credential);else{const gg=document.getElementById('gsi');if(gg)gg.insertAdjacentHTML('afterend',`<p class="warn">${E(LL('يجب الدخول بحساب المعهد','Please sign in with your institute account'))} (@${E(dom)})</p>`)}}catch(_){}}});google.accounts.id.renderButton(document.getElementById('gsi'),{theme:'outline',size:'large',locale:UI()==='ar'?'ar':'en'})}catch(_){}};
    if(window.google&&google.accounts)init();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=init;document.head.appendChild(s)}
  }else{const gd=document.getElementById('gdemo');if(gd)gd.onclick=()=>{const n=body.querySelector('.gnote');if(n)n.hidden=false}}
  const go=()=>{const v=document.getElementById('lem').value;if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))setUser(v,'','trial');else document.getElementById('lem').focus()};
  document.getElementById('lgo').onclick=go;document.getElementById('lem').onkeydown=e=>{if(e.key==='Enter')go()};
  body.querySelectorAll('.chips2 button').forEach(b=>b.onclick=()=>setUser(b.dataset.e,'','trial'));
}

/* ---------- panels ---------- */
function table(rows){
  if(!rows.length)return `<p class="mut">${E(LL('لا توجد بيانات تظهر لك.','No records to show.'))}</p>`;
  const nm=e=>{const r=roster.find(x=>x.email===e);return r?r.name:e};
  return `<input class="flt" placeholder="${E(LL('بحث بالاسم أو المسمى أو القسم','Search name, title or department'))}"><div class="tw"><table class="rt"><thead><tr><th>${E(LL('الاسم','Name'))}</th><th>${E(LL('المسمى الوظيفي','Job title'))}</th><th>${E(LL('القسم','Department'))}</th><th>${E(LL('المدير المباشر','Line manager'))}</th><th>${E(LL('البريد','Email'))}</th></tr></thead><tbody>`+
   rows.map(r=>`<tr><td>${E(r.name)}</td><td>${E(r.title)}</td><td>${E(r.dept)}</td><td>${E(r.mgr?nm(r.mgr):'—')}</td><td dir="ltr">${E(r.email)}</td></tr>`).join('')+`</tbody></table></div>`;
}
function wireFilter(){const f=body.querySelector('.flt');if(!f)return;f.oninput=()=>{const q=low(f.value);body.querySelectorAll('.rt tbody tr').forEach(tr=>tr.hidden=q&&!low(tr.textContent).includes(q))}}
async function panel(){
  if(!me)return login();
  if(SRV&&me.token){try{await serverSync()}catch(_){}}
  const r=role(me.email),v=visible();
  const ttl={super:['لوحة المشرف: جميع الموظفين','Admin panel: all staff'],all:['جميع الموظفين','All staff'],manager:['فريقي','My team'],employee:['بياناتي','My details'],unknown:['لا توجد صلاحية','No access']}[r];
  let subs='';
  if(r==='super'||r==='all'){
    if(SRV){const sr=await api('submissions');subs=subsTableRows((sr&&sr.rows||[]),true)}
    else subs=subsTableRows(get('pms-submissions',[]).slice().reverse(),false);
  }
  open(`<h3>${E(LL(ttl[0],ttl[1]))}</h3><p class="mut">${E(me.email)} · ${E(LL(RN[r][0],RN[r][1]))} · ${v.length} ${E(LL('سجل','records'))}</p>`+
   (demo?`<div class="warn">${E(LL('تعرض اللوحة بيانات تجريبية بأسماء وهمية حتى تُضاف بيانات الموظفين.','Showing fictional demo data until staff data is added.'))}</div>`:'')+
   (r==='unknown'?`<p>${E(LL('بريدك غير موجود في بيانات الموظفين. تواصل مع الموارد البشرية.','Your email is not in the staff list. Contact HR.'))}</p>`:table(v))+
   subs+((r==='super'&&!SRV)?`<button class="pb sec" id="tod">📥 ${E(LL('تحديث بيانات الموظفين','Update staff data'))}</button>`:'')+
   (r==='super'&&SRV?`<p class="mut">${E(LL('تُدار بيانات الموظفين في ملف جوجل شيت المرتبط بالخادم.','Staff data is managed in the Google Sheet linked to the server.'))}</p>`:''));
  wireFilter();const b=document.getElementById('tod');if(b)b.onclick=dataPanel;
}
function subsTableRows(S,server){if(!S.length)return '';
  return `<h4>${E(LL('النماذج المرسلة','Submitted forms'))}${server?'':' '+E(LL('(من هذا المتصفح)','(this browser)'))}</h4><div class="tw"><table class="rt"><thead><tr><th>${E(LL('التاريخ','Date'))}</th><th>${E(LL('الموظف','Employee'))}</th><th>${E(LL('الإجمالي','Total'))}</th><th>${E(LL('الفئة','Band'))}</th><th>${E(LL('البريد','Email'))}</th></tr></thead><tbody>`+S.map(x=>`<tr><td dir="ltr">${E(String(x.at||'').slice(0,16).replace('T',' '))}</td><td>${E(x.name)}</td><td>${E(x.total)}%</td><td>${E(x.band)}</td><td dir="ltr">${E(x.email||x.to||'')}</td></tr>`).join('')+`</tbody></table></div>`}
function dataPanel(){
  if(role(me&&me.email)!=='super')return panel();
  open(`<h3>📥 ${E(LL('بيانات الموظفين من جوجل شيت','Staff data from Google Sheet'))}</h3>
   <ol class="mut"><li>${E(LL('رتّب الأعمدة في الشيت: الاسم، البريد، المسمى الوظيفي، القسم، بريد المدير المباشر.','Arrange the sheet columns: Name, Email, Job title, Department, Line manager email.'))}</li><li>${E(LL('حدّد الصفوف وانسخها (Ctrl+C) ثم الصقها هنا.','Select the rows, copy (Ctrl+C) and paste them here.'))}</li></ol>
   <textarea id="paste" rows="7" dir="ltr" placeholder="Name&#9;Email&#9;Job title&#9;Department&#9;Manager email"></textarea>
   <div class="row2"><button class="pb" id="prev">${E(LL('معاينة','Preview'))}</button><button class="pb sec" id="rst">${E(LL('العودة للبيانات التجريبية','Back to demo data'))}</button></div><div id="pv"></div>
   <p class="mut">${E(LL('في النسخة التجريبية تُحفظ البيانات في هذا المتصفح فقط. ويمكن بدلاً من اللصق وضع رابط CSV منشور من جوجل شيت في config.js.','In this trial the data is kept in this browser only. Instead of pasting, you can set a published Google Sheet CSV link in config.js.'))}</p>`);
  document.getElementById('prev').onclick=()=>{const d=parse(document.getElementById('paste').value);const pv=document.getElementById('pv');
    if(!d.length){pv.innerHTML=`<p class="warn">${E(LL('لم أجد صفوفاً فيها بريد إلكتروني في العمود الثاني.','No rows with an email in the second column.'))}</p>`;return}
    const mg=new Set(d.map(x=>x.mgr).filter(Boolean)),miss=[...mg].filter(m=>!d.some(x=>x.email===m));
    pv.innerHTML=`<p><b>${d.length}</b> ${E(LL('موظفاً','staff'))} · <b>${mg.size}</b> ${E(LL('مديراً','managers'))}</p>`+(miss.length?`<p class="warn">${E(LL('مدراء غير موجودين كصفوف:','Managers missing as rows:'))} <span dir="ltr">${E(miss.join(', '))}</span></p>`:'')+`<button class="pb" id="sv">${E(LL('حفظ','Save'))}</button>`;
    document.getElementById('sv').onclick=()=>{roster=d;demo=false;put('pms-roster',d);panel()}};
  document.getElementById('rst').onclick=()=>{roster=DEMO;demo=true;try{localStorage.removeItem('pms-roster')}catch(_){}panel()};
}

/* ---------- help ---------- */
function help(){
  const r=me?roster.find(x=>x.email===low(me.email)):null;
  open(`<h3>💬 ${E(LL('طلب مساعدة','Request help'))}</h3><p class="mut">${E(LL('تُفتح رسالة بريد جاهزة إلى فريق الدعم لترسلها من بريدك.','A ready email to the support team opens for you to send.'))}</p>
   <label class="af">${E(LL('الاسم','Name'))}<input id="hn" value="${E(r?r.name:(me&&me.name)||'')}"></label>
   <label class="af">${E(LL('الموضوع','Topic'))}<select id="ht">${[['استفسار عن نموذج التقييم','Question about the appraisal form'],['الأهداف والكفاءات','Objectives and competencies'],['مشكلة تقنية في العرض','Technical issue'],['أخرى','Other']].map(x=>`<option>${E(LL(x[0],x[1]))}</option>`).join('')}</select></label>
   <label class="af">${E(LL('رسالتك','Your message'))}<textarea id="hm" rows="4"></textarea></label>
   <button class="pb" id="hs">${E(LL('إنشاء الرسالة','Create email'))}</button>`);
  document.getElementById('hs').onclick=()=>{const to=C.HELP_EMAIL||'';const sub='PMS: '+document.getElementById('ht').value;
    const bodyT=document.getElementById('hn').value+(me?' <'+me.email+'>':'')+'\n\n'+document.getElementById('hm').value;
    location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(bodyT)};
}

loadSheet();
})();
