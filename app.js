const KEY='lms_v1',DAY=864e5;
let S,U=null,lang='en',view='dash',armed='',rep=null,rcpt='',sres=null;
const L={ar:{dash:'الرئيسية',search:'بحث',books:'الكتب',members:'الأعضاء',circ:'الإعارة',fines:'الغرامات',alerts:'التنبيهات',reports:'التقارير',settings:'الإعدادات',out:'خروج',login:'تسجيل الدخول'}};
const t=k=>(lang==='ar'&&L.ar[k])||({dash:'Dashboard',search:'Search',books:'Books',members:'Members',circ:'Circulation',fines:'Fines',alerts:'Alerts',reports:'Reports',settings:'Settings',out:'Log out',login:'Log in'})[k];
const $=s=>document.querySelector(s),v=id=>($('#'+id)?.value||'').trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.toISOString().slice(0,10),fmt=s=>s?s.split('-').reverse().join('/'):'—';
const T=()=>iso(new Date(Date.now()+S.cfg.offset*DAY));
const add=(s,n)=>iso(new Date(new Date(s).getTime()+n*DAY)),diff=(a,b)=>Math.round((new Date(a)-new Date(b))/DAY);
function seed(){const d=iso(new Date());return{
 cfg:{period:14,rate:5,limits:{Student:3,Doctor:6,Staff:4},offset:0},seq:{loan:3,fine:2,rc:1000},
 users:[{u:'manager',p:'admin123',role:'Manager'},{u:'librarian',p:'lib123',role:'Librarian'}],
 books:[['9780132350884','Clean Code','Robert C. Martin','Software','A1-01',3,3],['9780596007126','Head First Design Patterns','Eric Freeman','Software','A1-02',2,2],['9780134685991','Effective Java','Joshua Bloch','Software','A1-03',2,1],['9780321125217','Domain-Driven Design','Eric Evans','Software','A2-01',1,1],['9780133594140','Systems Analysis and Design','Dennis, Wixom, Roth','Information Systems','B1-01',4,3],['9780073523323','Database System Concepts','Silberschatz','Databases','B2-01',3,3],['9781119826040','تحليل وتصميم النظم','محمد عاشور','Information Systems','B1-05',2,2],['9780262033848','Introduction to Algorithms','Cormen','Algorithms','C1-01',2,2],['9780135166307','Computer Networking','Kurose','Networks','C2-04',2,2],['9780134093413','Campbell Biology','Urry','Biology','D1-02',1,1]].map(b=>({isbn:b[0],title:b[1],author:b[2],cat:b[3],loc:b[4],total:b[5],avail:b[6]})),
 members:[{id:'F000',name:'TA.Merona',type:'Doctor',dept:'cs',phone:'',email:'merona@ecu.edu',st:'Active'},{id:'F001',name:'Nour Abdelaziz',type:'Student',dept:'cs',phone:'',email:'nour@ecu.edu',st:'Active'},{id:'F002',name:'Shaimaa Hany',type:'Student',dept:'cs',phone:'',email:'shaimaa@ecu.edu',st:'Active'},{id:'F003',name:'Haidy Fakher',type:'Student',dept:'cs',phone:'',email:'Haidy@ecu.edu',st:'Active'},{id:'F004',name:'Nouran Mohamed',type:'Student',dept:'cs',phone:'',email:'nouran@ecu.edu',st:'Active'},{id:'F005',name:'Mohamed Khaled',type:'Staff',dept:'cs',phone:'',email:'Mohamed@ecu.edu',st:'Active'},{id:'F006',name:'Abdallah Sayed',type:'Student',dept:'cs',phone:'',email:'abdallah@ecu.edu',st:'Suspended'},{id:'F007',name:'Loay Samir',type:'Staff',dept:'cs',phone:'',email:'loay@ecu.edu',st:'Active'}],
loans:[{id:1,mid:'F001',isbn:'9780134685991',bd:add(d,-20),due:add(d,-6),rd:null,ren:0,st:'Open'},{id:2,mid:'F002',isbn:'9780133594140',bd:add(d,-12),due:add(d,2),rd:null,ren:0,st:'Open'}],
 fines:[],alerts:[],logs:[]}}
function load(){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!S)S=seed()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function msg(m,bad){const e=$('#toast');e.textContent=m;e.className=bad?'bad':'';e.style.display='block';clearTimeout(msg.t);msg.t=setTimeout(()=>e.style.display='none',3800)}
const log=a=>{S.logs.unshift({d:T(),u:U.u,a});S.logs=S.logs.slice(0,60);save()};
const book=i=>S.books.find(b=>b.isbn===i),mem=i=>S.members.find(m=>m.id.toLowerCase()===i.toLowerCase());
const unpaid=m=>S.fines.some(f=>f.st==='Unpaid'&&S.loans.find(l=>l.id===f.loan)?.mid===m);
const open=m=>S.loans.filter(l=>l.mid===m&&l.st==='Open');
const isM=()=>U.role==='Manager';

/* FR-01 login */
let fails={},lockUntil={};
function login(){const u=v('lu'),p=v('lp');
 if(lockUntil[u]>Date.now())return msg('Account locked for 30 seconds after 3 failed attempts.',1);
 const a=S.users.find(x=>x.u===u&&x.p===p);
 if(!a){fails[u]=(fails[u]||0)+1;if(fails[u]>=3){lockUntil[u]=Date.now()+3e4;fails[u]=0;return msg('3 failed attempts. Account locked for 30 seconds.',1)}return msg('Wrong user name or password.',1)}
 U=a;fails={};view='dash';draw()}
function guest(){U={u:'member',role:'Member'};view='search';draw()}
function out(){U=null;draw()}
function setLang(){lang=lang==='en'?'ar':'en';document.documentElement.dir=lang==='ar'?'rtl':'ltr';draw()}

/* FR-02 books */
function saveBook(){const o={isbn:v('bi'),title:v('bt'),author:v('ba'),cat:v('bc'),loc:v('bl'),total:+v('bn')};
 if(!o.isbn||!o.title||!o.author||!(o.total>0))return msg('ISBN, title, author and copies (1 or more) are required.',1);
 const ex=book(o.isbn),edit=$('#bi').dataset.edit;
 if(ex&&!edit)return msg('Duplicate ISBN. Nothing was saved.',1);
 if(ex){const out=ex.total-ex.avail;if(o.total<out)return msg('Copies cannot be fewer than the '+out+' on loan.',1);Object.assign(ex,o,{avail:o.total-out});log('Updated book '+o.isbn)}
 else{S.books.push({...o,avail:o.total});log('Added book '+o.isbn)}
 save();msg('Book saved.');draw()}
function editBook(i){const b=book(i);view='books';draw();const m={bi:b.isbn,bt:b.title,ba:b.author,bc:b.cat,bl:b.loc,bn:b.total};for(const k in m)$('#'+k).value=m[k];$('#bi').dataset.edit=1;$('#bi').readOnly=true;scrollTo(0,0)}
function del(kind,id){const k=kind+id;if(armed!==k){armed=k;return msg('Click Delete again to confirm.')}armed='';
 if(kind==='b'){if(S.loans.some(l=>l.isbn===id&&l.st==='Open'))return msg('This book has open loans and cannot be deleted.',1);S.books=S.books.filter(b=>b.isbn!==id);log('Deleted book '+id)}
 else{if(open(id).length||unpaid(id))return msg('Member has unreturned books or unpaid fines. Suspend instead.',1);S.members=S.members.filter(m=>m.id!==id);log('Deleted member '+id)}
 save();msg('Deleted.');draw()}

/* FR-03 members */
function saveMember(){const o={id:v('mi'),name:v('mn'),type:v('mt'),dept:v('md'),phone:v('mp'),email:v('me')};
 if(!o.id||!o.name)return msg('Member ID and name are required.',1);
 const ex=mem(o.id),edit=$('#mi').dataset.edit;
 if(ex&&!edit)return msg('Duplicate member ID. Nothing was saved.',1);
 if(ex)Object.assign(ex,o);else S.members.push({...o,st:'Active'});
 save();msg('Member saved.');draw()}
function editMember(i){const m=mem(i);view='members';draw();const x={mi:m.id,mn:m.name,mt:m.type,md:m.dept,mp:m.phone,me:m.email};for(const k in x)$('#'+k).value=x[k];$('#mi').dataset.edit=1;$('#mi').readOnly=true;scrollTo(0,0)}
function toggleMember(i){const m=mem(i);m.st=m.st==='Active'?'Suspended':'Active';log(m.st+' member '+i);save();draw()}

/* FR-04 search */
function doSearch(){const q={t:v('st').toLowerCase(),a:v('sa').toLowerCase(),c:v('sc').toLowerCase(),i:v('si'),v:v('sv')};
 if(!q.t&&!q.a&&!q.c&&!q.i&&!q.v)return msg('Enter at least one search criterion.',1);
 sres=S.books.filter(b=>b.title.toLowerCase().includes(q.t)&&b.author.toLowerCase().includes(q.a)&&b.cat.toLowerCase().includes(q.c)&&b.isbn.includes(q.i)&&(!q.v||(q.v==='yes'?b.avail>0:b.avail===0)));draw();
 ['st','sa','sc','si'].forEach((k,j)=>$('#'+k).value=[q.t,q.a,q.c,q.i][j])}

/* FR-05 borrow */
function borrow(){const m=mem(v('lm')),b=book(v('lb'));
 if(!m)return msg('Member not found.',1);if(!b)return msg('Book not found (use ISBN).',1);
 if(m.st!=='Active')return msg('Refused: member is suspended.',1);
 if(unpaid(m.id))return msg('Refused: member has unpaid fines.',1);
 const lim=S.cfg.limits[m.type];if(open(m.id).length>=lim)return msg('Refused: loan limit of '+lim+' reached for '+m.type+'.',1);
 if(b.avail<1)return msg('No copy of this book is available.',1);
 if(open(m.id).some(l=>l.isbn===b.isbn))return msg('Member already has this book.',1);
 const due=add(T(),S.cfg.period);S.loans.push({id:S.seq.loan++,mid:m.id,isbn:b.isbn,bd:T(),due,rd:null,ren:0,st:'Open'});b.avail--;save();msg('Loan created. Due date: '+fmt(due));draw()}
/* FR-06 return + FR-08 fine calc */
function ret(){const i=v('rb'),l=S.loans.find(x=>x.isbn===i&&x.st==='Open');
 if(!l)return msg('No open loan found for this ISBN.',1);
 l.st='Closed';l.rd=T();book(i).avail++;let m='Returned on time.';
 if(l.rd>l.due){const days=diff(l.rd,l.due),amt=days*S.cfg.rate;S.fines.push({id:S.seq.fine++,loan:l.id,days,amt,st:'Unpaid',pd:null,rc:null,why:''});m='Returned '+days+' day(s) late. Fine: '+amt+' EGP (see Fines).'}
 save();msg(m,l.rd>l.due);draw()}
/* FR-07 renew */
function renew(){const m=mem(v('nm')),l=m&&S.loans.find(x=>x.mid===m.id&&x.isbn===v('nb')&&x.st==='Open');
 if(!l)return msg('No open loan found for this member and ISBN.',1);
 if(l.due<T())return msg('Refused: the loan is overdue.',1);
 if(l.ren>=2)return msg('Refused: maximum of 2 renewals reached.',1);
 if(unpaid(m.id))return msg('Refused: member has unpaid fines.',1);
 l.due=add(l.due,S.cfg.period);l.ren++;log('Renewed loan '+l.id);save();msg('Renewed. New due date: '+fmt(l.due));draw()}
/* FR-08 pay / waive */
function pay(id){const f=S.fines.find(x=>x.id===id);f.st='Paid';f.pd=T();f.rc='R-'+(++S.seq.rc);save();rcpt=f.id;draw()}
function waive(id){if(!isM())return;const w=v('w'+id);if(!w)return msg('Enter the reason for the waiver.',1);const f=S.fines.find(x=>x.id===id);f.st='Waived';f.why=w;log('Waived fine '+id+': '+w);save();msg('Fine waived.');draw()}
/* FR-09 alerts */
function runAlerts(){let n=0;const send=(to,ch,text)=>{if(S.alerts.some(a=>a.d===T()&&a.to===to&&a.text===text))return;S.alerts.unshift({d:T(),to,ch,text,st:'Sent'});n++};
 S.loans.filter(l=>l.st==='Open').forEach(l=>{const m=mem(l.mid),b=book(l.isbn),k=diff(l.due,T());
  if(k===2)send(m.email,'Email','Reminder: "'+b.title+'" is due on '+fmt(l.due));
  else if(k<0)send(m.email,'Email','Overdue: "'+b.title+'" was due on '+fmt(l.due))});
 S.books.filter(b=>b.avail===0).forEach(b=>send('library.manager','Email','No copies available: "'+b.title+'"'));
 S.alerts=S.alerts.slice(0,80);save();msg(n+' new alert(s) sent.');draw()}
/* FR-10 reports */
function runReport(){const ty=v('rt'),a=v('rf')||'0000-01-01',z=v('rz')||'9999-12-31',inn=d=>d>=a&&d<=z;let h,r;
 const bt=i=>esc(book(i)?.title||i),mn=i=>esc(mem(i)?.name||i);
 if(ty==='borrowed'){h=['Loan','Member','Book','Borrowed','Due','Status'];r=S.loans.filter(l=>inn(l.bd)).map(l=>[l.id,mn(l.mid),bt(l.isbn),fmt(l.bd),fmt(l.due),l.st])}
 if(ty==='overdue'){h=['Loan','Member','Book','Due','Days late'];r=S.loans.filter(l=>l.st==='Open'&&l.due<T()).map(l=>[l.id,mn(l.mid),bt(l.isbn),fmt(l.due),diff(T(),l.due)])}
 if(ty==='top'){h=['Book','Times borrowed'];const c={};S.loans.filter(l=>inn(l.bd)).forEach(l=>c[l.isbn]=(c[l.isbn]||0)+1);r=Object.entries(c).sort((x,y)=>y[1]-x[1]).map(([i,n])=>[bt(i),n])}
 if(ty==='members'){h=['Member','Type','Loans in period'];r=S.members.map(m=>[esc(m.name),m.type,S.loans.filter(l=>l.mid===m.id&&inn(l.bd)).length]).sort((x,y)=>y[2]-x[2])}
 if(ty==='fines'){h=['Receipt','Member','Days','Amount (EGP)','Paid on'];r=S.fines.filter(f=>f.st==='Paid'&&inn(f.pd)).map(f=>[f.rc,mn(S.loans.find(l=>l.id===f.loan).mid),f.days,f.amt,fmt(f.pd)]);if(r.length)r.push(['Total','','',r.reduce((s,x)=>s+x[3],0),''])}
 if(ty==='inv'){h=['ISBN','Title','Location','Total','Available','On loan'];r=S.books.map(b=>[b.isbn,esc(b.title),b.loc,b.total,b.avail,b.total-b.avail])}
 rep={ty,h,r};draw();$('#rt').value=ty;$('#rf').value=v('rf')}

/* UI */
const tbl=(h,r)=>r.length?`<div class="tw"><table><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr>${r.map(x=>'<tr>'+x.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</table></div>`:'<p class="mut">No data for this period.</p>';
const inp=(id,l,x='')=>`<label>${l}<input id="${id}" ${x}></label>`;
const tag=(s)=>`<span class="tag ${['Active','Paid','Closed'].includes(s)?'ok':['Suspended','Unpaid','Overdue'].includes(s)?'bad':''}">${s}</span>`;
const views={
dash(){const od=S.loans.filter(l=>l.st==='Open'&&l.due<T());
 return`<div class="stats"><div><b>${S.books.length}</b><span>Book titles</span></div><div><b>${S.members.filter(m=>m.st==='Active').length}</b><span>Active members</span></div><div><b>${S.loans.filter(l=>l.st==='Open').length}</b><span>Open loans</span></div><div><b style="color:var(--warn)">${od.length}</b><span>Overdue</span></div><div><b>${S.fines.filter(f=>f.st==='Unpaid').reduce((s,f)=>s+f.amt,0)}</b><span>Unpaid fines (EGP)</span></div></div>
 <div class="card"><h3>Open loans</h3>${tbl(['Loan','Member','Book','Due','Status'],S.loans.filter(l=>l.st==='Open').map(l=>[l.id,esc(mem(l.mid)?.name),esc(book(l.isbn)?.title),fmt(l.due),tag(l.due<T()?'Overdue':'Open')]))}</div><p class="mut">System date: ${fmt(T())}</p>`},
search(){const r=sres;return`<div class="card"><div class="row">${inp('st','Title')}${inp('sa','Author')}${inp('sc','Category')}${inp('si','ISBN')}<label>Availability<select id="sv"><option value="">Any</option><option value="yes">Available</option><option value="no">Not available</option></select></label><button class="btn" onclick="doSearch()">Search</button></div></div>
 ${r?`<div class="card">${r.length?tbl(['ISBN','Title','Author','Category','Shelf','Available'],r.map(b=>[b.isbn,esc(b.title),esc(b.author),esc(b.cat),b.loc,b.avail+' / '+b.total])):'<p>No books found.</p>'}</div>`:''}`},
books(){return`<div class="card"><h3>Add or edit a book</h3><div class="row">${inp('bi','ISBN')}${inp('bt','Title')}${inp('ba','Author')}${inp('bc','Category')}${inp('bl','Shelf location')}${inp('bn','Copies','type="number" min="1"')}<button class="btn" onclick="saveBook()">Save book</button><button class="btn g" onclick="draw()">Clear</button></div></div>
 <div class="card">${tbl(['ISBN','Title','Author','Category','Shelf','Available',''],S.books.map(b=>[b.isbn,esc(b.title),esc(b.author),esc(b.cat),b.loc,b.avail+' / '+b.total,`<button class="btn g s" onclick="editBook('${b.isbn}')">Edit</button> <button class="btn r s" onclick="del('b','${b.isbn}')">Delete</button>`]))}</div>`},
members(){return`<div class="card"><h3>Register or edit a member</h3><div class="row">${inp('mi','Member ID')}${inp('mn','Name')}<label>Type<select id="mt">${Object.keys(S.cfg.limits).map(x=>'<option>'+x+'</option>').join('')}</select></label>${inp('md','Department')}${inp('mp','Phone')}${inp('me','Email')}<button class="btn" onclick="saveMember()">Save member</button><button class="btn g" onclick="draw()">Clear</button></div></div>
 <div class="card">${tbl(['ID','Name','Type','Dept','Email','Status',''],S.members.map(m=>[m.id,esc(m.name),m.type,esc(m.dept),esc(m.email),tag(m.st),`<button class="btn g s" onclick="editMember('${m.id}')">Edit</button> <button class="btn g s" onclick="toggleMember('${m.id}')">${m.st==='Active'?'Suspend':'Activate'}</button> <button class="btn r s" onclick="del('m','${m.id}')">Delete</button>`]))}</div>`},
circ(){return`<div class="card"><h3>Borrow a book</h3><div class="row">${inp('lm','Member ID')}${inp('lb','Book ISBN')}<button class="btn" onclick="borrow()">Borrow</button></div></div>
 <div class="card"><h3>Return a book</h3><div class="row">${inp('rb','Book ISBN')}<button class="btn" onclick="ret()">Return</button></div></div>
 <div class="card"><h3>Renew a loan</h3><div class="row">${inp('nm','Member ID')}${inp('nb','Book ISBN')}<button class="btn" onclick="renew()">Renew</button></div></div>
 <div class="card"><h3>Open loans</h3>${tbl(['Member','ISBN','Book','Borrowed','Due','Renewals'],S.loans.filter(l=>l.st==='Open').map(l=>[l.mid+' '+esc(mem(l.mid)?.name),l.isbn,esc(book(l.isbn)?.title),fmt(l.bd),fmt(l.due),l.ren]))}</div>`},
fines(){const f=rcpt&&S.fines.find(x=>x.id===rcpt);
 return`${f?`<div class="card"><div class="rcpt"><b>Library Receipt ${f.rc}</b><br>Date: ${fmt(f.pd)}<br>Member: ${esc(mem(S.loans.find(l=>l.id===f.loan).mid)?.name)}<br>Overdue days: ${f.days}<br><b>Paid: ${f.amt} EGP</b></div><p class="noprint"><button class="btn" onclick="print()">Print receipt</button> <button class="btn g" onclick="rcpt='';draw()">Close</button></p></div>`:''}
 <div class="card"><h3>Fines (${S.cfg.rate} EGP per overdue day)</h3>${tbl(['#','Member','Book','Days','Amount','Status','Action'],S.fines.map(x=>{const l=S.loans.find(y=>y.id===x.loan);return[x.id,esc(mem(l.mid)?.name),esc(book(l.isbn)?.title),x.days,x.amt+' EGP',tag(x.st)+(x.why?' '+esc(x.why):''),x.st==='Unpaid'?`<button class="btn s" onclick="pay(${x.id})">Record payment</button>`+(isM()?` <input id="w${x.id}" placeholder="Waiver reason" style="width:140px"><button class="btn g s" onclick="waive(${x.id})">Waive</button>`:''):x.rc||'']}))}<p class="mut">Waivers can only be approved by the Library Manager.</p></div>`},
alerts(){return`<div class="card"><div class="row"><div><h3>Daily check</h3><span class="mut">Finds loans due in 2 days, overdue loans and titles with no copies, then sends them through the Notification Service (simulated).</span></div><button class="btn" onclick="runAlerts()">Run daily check</button></div></div><div class="card">${tbl(['Date','To','Channel','Message','Status'],S.alerts.map(a=>[fmt(a.d),esc(a.to),a.ch,esc(a.text),tag('Sent')]))}</div>`},
reports(){const o=[['borrowed','Borrowed books'],['overdue','Overdue books'],['top','Most requested titles'],['members','Active members'],['fines','Fines collected'],['inv','Inventory']];
 return`<div class="card noprint"><div class="row"><label>Report<select id="rt">${o.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</select></label><label>From<input id="rf" type="date"></label><label>To<input id="rz" type="date"></label><button class="btn" onclick="runReport()">Show report</button></div></div>
 ${rep?`<div class="card"><h3>${o.find(x=>x[0]===rep.ty)[1]}</h3>${tbl(rep.h,rep.r)}<p class="noprint"><button class="btn g" onclick="print()">Print / Save as PDF</button></p></div>`:''}`},
settings(){const c=S.cfg;return`<div class="card"><h3>Library rules</h3><div class="row">${inp('cp','Loan period (days)',`type="number" value="${c.period}"`)}${inp('cr','Fine per day (EGP)',`type="number" value="${c.rate}"`)}${Object.keys(c.limits).map(k=>inp('cl'+k,k+' loan limit',`type="number" value="${c.limits[k]}"`)).join('')}<button class="btn" onclick="saveCfg()">Save rules</button></div></div>
 <div class="card"><h3>Demo tools</h3><p class="mut">Move the system date forward to test overdue loans, fines and alerts. Today in the system: ${fmt(T())}</p><div class="row"><button class="btn g" onclick="skip(1)">+1 day</button><button class="btn g" onclick="skip(7)">+7 days</button><button class="btn g" onclick="skip(-S.cfg.offset)">Back to today</button><button class="btn r" onclick="del('x','reset')">Reset all data</button></div></div>
 <div class="card"><h3>Audit log</h3>${tbl(['Date','User','Action'],S.logs.map(x=>[fmt(x.d),x.u,esc(x.a)]))}</div>`}};
function saveCfg(){const c=S.cfg;c.period=+v('cp')||14;c.rate=+v('cr')||0;Object.keys(c.limits).forEach(k=>c.limits[k]=+v('cl'+k)||1);log('Changed library rules');save();msg('Rules saved.');draw()}
function skip(n){S.cfg.offset+=n;save();draw()}
const _del=del;del=function(k,i){if(k==='x'){if(armed!=='xr'){armed='xr';return msg('Click again to erase everything.')}armed='';localStorage.removeItem(KEY);S=seed();save();msg('Demo data restored.');return draw()}return _del(k,i)};
function draw(){const r=$('#root');
 if(!U){r.innerHTML=`<div class="login"><h1>Library Management System</h1><p class="mut">Egyptian Chinese University</p><label>User name<input id="lu" value="librarian"></label><br><label>Password<input id="lp" type="password" value="lib123" onkeydown="event.key==='Enter'&&login()"></label><br><button class="btn" style="width:100%" onclick="login()">${t('login')}</button> <button class="btn g" style="width:100%;margin-top:8px" onclick="guest()">Search as member</button><p class="mut" style="font-size:13px">Demo: librarian / lib123 &nbsp; manager / admin123</p><button class="btn g s" onclick="setLang()">عربي / EN</button></div>`;return}
 const nav=U.role==='Member'?['search']:isM()?['dash','search','books','members','circ','fines','alerts','reports','settings']:['dash','search','books','members','circ','fines','alerts','reports'];
 if(!nav.includes(view))view=nav[0];
 r.innerHTML=`<div class="app"><nav><b>📚 Library</b>${nav.map(k=>`<button class="${k===view?'on':''}" onclick="view='${k}';sres=null;armed='';draw()">${t(k)}</button>`).join('')}<button onclick="setLang()">عربي / EN</button><button onclick="out()">${t('out')}</button></nav><main><div class="top"><h2>${t(view)}</h2><span class="mut">${esc(U.u)} (${U.role}) · ${fmt(T())}</span></div>${views[view]()}</main></div>`}
load();draw();