'use strict';
const $=q=>document.querySelector(q);
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ic=(n,size=18)=>'<svg aria-hidden="true" class="ic" width="'+size+'" height="'+size+'"><use href="#i-'+n+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const asDate=s=>new Date(s+'T12:00:00');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const shift=(s,n)=>{const d=asDate(s);d.setDate(d.getDate()+Number(n));return iso(d)};
const format=(s,options)=>asDate(s).toLocaleDateString('en-US',options);
const md=s=>format(s,{month:'short',day:'numeric'});
const full=s=>format(s,{month:'long',day:'numeric',year:'numeric'});
const weekday=s=>format(s,{weekday:'long'});
const monthTitle=s=>format(s,{month:'long',year:'numeric'});
const time=v=>{if(!v)return '';let [h,m]=v.split(':');return (+h%12||12)+':'+m+(+h<12?' AM':' PM')};
const first=s=>s.slice(0,7)+'-01';
function nextMonth(s,n){const d=asDate(first(s));d.setMonth(d.getMonth()+n);return iso(d)}
const uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
const cats={
 ward:['Ward 6','#8059e8','#f0ebff','#6540bf','users'],
 eq:['EQ','#119ba2','#e0f5f5','#096970','users'],
 rs:['Relief Society','#e36c9a','#fce7f1','#a32b67','users'],
 yw:['Young Women','#ee973f','#fff0dd','#a95814','users'],
 youth:['Youth','#458df4','#e5f0ff','#255db7','users'],
 ysa:['YSA','#22b18b','#dcf7ee','#0e735a','users'],
 sacrament:['Sacrament','#7380b2','#eaeefa','#495886','book-open'],
 calling:['Calling','#8a62ed','#f0eaff','#6946cc','user-round-check'],
 audit:['Members Audit','#208c78','#e0f5ef','#116959','clipboard-list'],
 ordinance:['Ordinance','#c88328','#fff0db','#995615','book-marked'],
 baptism:['Baptism','#369fea','#e3f3ff','#1875bd','droplets']
};
const labels={calendar:'Calendar',sacrament:'Sacrament',calling:'Callings',baptism:'Baptisms',ordinance:'Ordinances',audit:'Members Audit'};
const kinds={activity:'Activity',sacrament:'Sacrament meeting',calling:'Calling',baptism:'Baptism',ordinance:'Ordinance'};
const groups=['ward','rs','eq','yw','youth','ysa'];
const visibleCats=[...groups,'sacrament'];
const key='clerkcalendar.ward6.v1';
const dialog=$('#dialog');
let minute=new Date().getMinutes();
let today=iso(new Date()), month=first(today),selected=today,view='calendar',mode='month',filter='all',messageTimeout,volatile=false;
const dateOf=n=>shift(today,n);
const privateItem=e=>!['activity','sacrament'].includes(e.type);
const cat=e=>e.type==='activity'?e.org:e.type;
const label=c=>c==='eq'?'EQ · Elders Quorum':c==='ysa'?'Young Single Adults':cats[c][0];
const tint=c=>'--dot:'+cats[c][1]+';--soft:'+cats[c][2]+';--ink:'+cats[c][3]+';';
const nameOf=e=>e.type==='ordinance'?e.ordinance:e.type==='calling'?e.role:e.type==='baptism'?'Baptism':e.type==='sacrament'?'Sacrament Meeting':e.title;
const cmp=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time);
const due=e=>shift(e.date,-(e.lead||0));
const pending=()=>events.filter(e=>privateItem(e)&&e.type!=='audit'&&!e.done).sort((a,b)=>due(a).localeCompare(due(b))||cmp(a,b));
const alerts=()=>pending().filter(e=>due(e)<=today);
const shown=()=>events.filter(e=>e.type!=='audit'&&(filter==='all'||cat(e)===filter));
const find=id=>events.find(e=>e.id===id);
function seed(){
 const list=[];
 const add=(type,date,time,more)=>list.push({id:uid(),type,date,time,duration:60,sample:true,notes:'',place:'',...more});
 for(let k=-1;k<=1;k++){
  let f=nextMonth(today,k),last=shift(nextMonth(f,1),-1);
  for(let s=shift(f,(7-asDate(f).getDay())%7);s<=last;s=shift(s,7))
   add('sacrament',s,'09:00',{place:'Chapel',conduct:'Bro. Miguel Santos',prayer:'Sis. Liza Cruz',speakers:'Bro. Leo Ramos, Sis. Eva Tan',hymns:'2, 193, 85',closing:'Bro. Ben Flores'});
  const sample=[
   [2,'youth','Youth Night','18:00','Cultural Hall'],[4,'rs','RS Workshop','15:00','RS Room'],[6,'ysa','YSA Social','17:00','Cultural Hall'],
   [7,'eq','EQ Service','08:00','Ward Court'],[8,'yw','YW Activity','16:00','Young Women Room'],[10,'ward','Ward Council','18:30','Clerk’s Office'],[12,'youth','Sports Fest','08:00','Ward Court'],
   [15,'rs','Service Day','10:00','Barangay Hall'],[17,'ysa','YSA Institute','18:30','Classroom 2'],[19,'ward','Ward Social','17:00','Cultural Hall'],
   [22,'youth','Youth Day','16:00','Ward Court'],[23,'yw','Craft Night','17:30','Classroom 1'],[26,'rs','RS Meetup','15:00','RS Room'],
   [28,'ward','Family Night','18:00','Cultural Hall'],[30,'ysa','YSA Forum','18:30','Chapel']
  ];
  for(const [n,org,title,t,p] of sample){
   let dt=shift(f,n-1); if(dt<=last&&dt!==today&&dt!==dateOf(1)&&dt!==dateOf(2))add('activity',dt,t,{org,title,place:p});
  }
 }
 const examples=[
 [0,'youth','Youth Night','18:00','Cultural Hall'],
 [1,'rs','RS Activity','15:00','RS Room'],
 [2,'ysa','YSA Meetup','18:30','Cultural Hall']
 ];
 for(const [n,org,title,t,p] of examples)add('activity',dateOf(n),t,{org,title,place:p});
 add('calling',today,'10:00',{member:'Ana Reyes',role:'Primary Teacher',lead:0,duration:30});
 add('baptism',dateOf(1),'14:00',{member:'Carlo Mendoza',place:'Baptismal Font',lead:1});
 add('calling',dateOf(5),'10:30',{member:'Paolo Garcia',role:'Ward Music Leader',lead:1,duration:30});
 add('baptism',dateOf(12),'15:00',{member:'Sofia Lim',place:'Baptismal Font',lead:1});
 add('calling',dateOf(-19),'11:00',{member:'Maria Flores',role:'Relief Society Teacher',lead:0,called:true,setApart:true,setApartDate:dateOf(-18),performedBy:'Bro. Luis Tan',done:true,duration:30});
 add('baptism',dateOf(-12),'14:00',{member:'Marco Santos',place:'Baptismal Font',lead:1,done:true});
 add('ordinance',dateOf(6),'11:00',{member:'Leo Cruz',ordinance:'Confirmation',place:'Chapel',lead:1});
 add('audit',today,'',{member:'Lia Ramos',items:[{label:'Email',value:'',checked:true},{label:'Phone number',value:'',checked:false},{label:'Address',value:'',checked:false}]});
 return list.sort(cmp)
}
let events;
try{const data=localStorage.getItem(key);events=data?JSON.parse(data):seed();if(!data)localStorage.setItem(key,JSON.stringify(events))}catch{events=events||seed();volatile=true}
const phone=window.WardAndroid;
function syncClock(){
 if(!phone)return;
 const scheduled=events.filter(e=>!e.sample&&!e.done&&e.type!=='audit'&&e.alarm!==false&&e.date>=today);
 phone.sync(JSON.stringify(scheduled.map(e=>({id:e.id,date:e.date,time:e.time,title:privateItem(e)?'Ward 6 · Clerk appointment':nameOf(e)}))))
}
function clockStatus(){return JSON.parse(phone.status())}
function clockStrip(){
 if(!phone)return '';
 const s=clockStatus(),ready=s.enabled&&s.exact&&s.notify;
 return '<button class="clockstrip" data-act="clock">'+ic('bell-ring',18)+'<span>'+(ready?'Alarms on · 1 hour before':s.enabled?'Set up Android alarms':'Android alarms off')+'</span>'+ic('chevron-right',17)+'</button>'
}
function clockSettings(){
 if(!phone)return;
 const s=clockStatus();
 const perm=(key,text,yes)=>'<button class="perm" data-act="permission" data-id="'+key+'">'+text+'<span class="'+(yes?'ok':'')+'">'+(yes?'Allowed':'Allow')+ic('chevron-right',16)+'</span></button>';
 const ready=s.enabled&&s.exact&&s.notify;
 modal('Android alarms','<label class="tick"><input id="masterAlarm" type="checkbox" '+(s.enabled?'checked':'')+'>Ring 1 hour before events</label><p>Real schedules only. If you add an event less than an hour ahead, it rings at the start time.</p>'+
 perm('notify','Notifications',s.notify)+perm('exact','Alarms &amp; reminders',s.exact)+perm('screen','Full-screen alerts',s.screen)+
 '<p>Use your phone’s alarm volume. Dismiss or snooze for 5 minutes. Ringing stops after 10 minutes.</p>'+
 note('bell-ring',ready?(s.next?'Next alarm · '+esc(s.next):'No upcoming alarms. Add a schedule or test the sound.'):'Enable alarms, notifications and Alarms &amp; reminders first.')+
 '<button class="btn primary fullbutton" id="testClock" '+(!ready?'disabled':'')+'>'+ic('bell-ring',18)+'Test alarm in 10 seconds</button>'+
 '<p class="small" id="clockNotice" role="status"></p>'+button('transfer','','Import schedule','calendar-plus','fullbutton'),'clockdialog');
 $('#masterAlarm').onchange=ev=>{phone.enable(ev.target.checked);clockSettings()};
 $('#testClock').onclick=()=>{$('#clockNotice').textContent=phone.test()?'Alarm set. Wait 10 seconds.':'Check alarm permissions first.'};
}
window.refreshClock=()=>{if(!phone)return;refreshDate();syncClock();const s=$('.clockstrip');if(s)s.outerHTML=clockStrip();if(dialog.open&&dialog.classList.contains('clockdialog'))clockSettings()};
// Local transfer. Only explicit public fields cross the device boundary.
const normalize=v=>String(v||'').trim().replace(/\s+/g,' ').toLowerCase();
function conflict(a,b){
 if(a.id===b.id||a.type==='audit'||b.type==='audit')return '';
 const same=(x,y)=>!!normalize(x)&&normalize(x)===normalize(y);
 const t=e=>Date.parse(e.date+'T'+e.time+':00');
 const start=t(a),other=t(b);
 if(!(start<other+(b.duration||60)*60000&&other<start+(a.duration||60)*60000))return '';
 const person=same(a.member,b.member),venue=same(a.place,b.place),group=cat(a)===cat(b)&&!privateItem(a);
 if(start===other&&a.type===b.type&&(privateItem(a)?person:group)&&same(nameOf(a),nameOf(b)))return 'Duplicate schedule';
 if(person)return 'Same member';
 if(venue)return 'Same location';
 if(group)return 'Same group';
 return 'Overlapping time'
}
function previewImport(incoming,asQR=false){
 const accepted=[],seen=new Set(),warnings=[];
 for(const item of incoming){
  const old=find(item.id);
  if((old&&(privateItem(old)||old.type!==item.type))||seen.has(item.id))continue;
  seen.add(item.id);
  const conflicts=[...events,...accepted].map(e=>conflict(e,item)).filter(Boolean);
  if(conflicts.includes('Duplicate schedule')){warnings.push(esc(nameOf(item))+' · duplicate skipped');continue}
  if(conflicts.length)warnings.push(esc(nameOf(item))+' · overlaps another schedule');
  accepted.push(item)
 }
 const update=accepted.filter(e=>find(e.id)).length;
 modal(asQR?'Review QR schedule':'Review schedule','<p>'+accepted.length+' events · '+update+' to update</p>'+
 (warnings.length?note('triangle-alert',warnings.join('<br>')):'')+
 '<div class="transferlist">'+accepted.map(e=>'<div><b>'+esc(nameOf(e))+'</b><p>'+esc(label(cat(e)))+' · '+md(e.date)+' · '+time(e.time)+'<br>'+esc(e.place)+'</p>'+(e.sharedNote?'<p class="received">'+esc(e.sharedNote)+'</p>':'')+'</div>').join('')+'</div>'+
 (phone?'<label class="tick"><input id="incomingAlarm" type="checkbox" checked>Enable alarms for new schedules</label>':'')+
 '<div class="formfoot">'+button('close','','Cancel')+'<button class="btn primary" id="acceptFile" '+(!accepted.length?'disabled':'')+'>Import</button></div>');
 $('#acceptFile').onclick=()=>{
  for(const item of accepted){
   const old=find(item.id);
   if(old)Object.assign(old,{...item,sample:!!(old.sample&&item.sample)});
   else events.push({...item,alarm:$('#incomingAlarm')?.checked??true})
  }
  dialog.close();if(accepted[0]){selected=accepted[0].date;month=first(selected);view='calendar';filter='all'}
  save();notify('Schedule imported')
 }
}
function chooseQR(items){
 const safe=items.filter(e=>!privateItem(e));
 modal('Share by QR',note('shield-check','Anyone who scans can read the selected events. Notes are off by default. Avoid including personal information.')+
 '<div class="sectionhead"><label class="tick"><input type="checkbox" id="pickAll" checked>Select all</label><small id="pickCount"></small></div>'+
 '<div class="transferlist">'+safe.map((e,i)=>'<div><label class="tick"><input type="checkbox" checked class="pick" value="'+i+'"><span>'+esc(nameOf(e))+'<small>'+md(e.date)+' · '+time(e.time)+' · '+esc(e.place)+'</small></span></label>'+
 (e.notes?'<label class="tick includeNote"><input type="checkbox" class="sendNote">Include note · '+esc(e.notes)+'</label>':'')+'</div>').join('')+'</div>'+
 '<label class="field"><span>Add a shared note (optional)</span><textarea maxlength="400" id="extraNote" rows="2" placeholder="e.g. Please bring a water bottle."></textarea></label>'+
 '<div id="qrError" role="alert"></div><div class="formfoot">'+button('close','','Cancel')+'<button class="btn primary" id="buildQR">'+ic('qr-code')+'Show QR</button></div>');
 const inputs=[...dialog.querySelectorAll('.pick')];
 const selectedRows=()=>inputs.filter(b=>b.checked);
 function counts(){
  const n=selectedRows().length;$('#pickCount').textContent=n+' selected';$('#buildQR').disabled=!n;$('#pickAll').checked=n===inputs.length;$('#pickAll').indeterminate=n>0&&n!==inputs.length;
  for(const b of inputs){const note=b.closest('div').querySelector('.sendNote');if(note){note.disabled=!b.checked;if(!b.checked)note.checked=false}}
 }
 $('#pickAll').onchange=ev=>{for(const b of inputs)b.checked=ev.target.checked;counts()};
 for(const b of inputs)b.onchange=counts;counts();
 $('#buildQR').onclick=()=>{
  try{
   const rows=selectedRows().map(b=>{
    const e=safe[Number(b.value)],note=b.closest('div').querySelector('.sendNote')?.checked?e.notes:'';
    return [e.id,cat(e),e.date,e.time,e.duration,nameOf(e),e.place,note,e.sample?1:0]
   });
   const raw=QR.strToU8(JSON.stringify([rows,$('#extraNote').value.trim()]));
   if(raw.length>60000)throw Error();
   const payload=btoa(String.fromCharCode(...QR.deflateSync(raw)));
   const parts=payload.match(/.{1,520}/g);
   if(parts.length>32)throw Error();
   const id=uid().slice(0,8);
   displayQR(parts.map((chunk,i)=>'CC1:'+id+':'+i+':'+parts.length+':'+chunk),rows.length)
  }catch{$('#qrError').textContent='Select fewer events or use a shorter note.'}
 }
}
function displayQR(parts,count){
 let index=0;
 modal('Scan to import','<p>'+count+' events · '+(parts.length>1?'Scan all codes in order.':'Open Scan QR on the other phone.')+'</p><canvas id="qrOutput" aria-label="Schedule QR code"></canvas><div class="qrmoves"><button class="btn" id="qrPrev">Previous</button><b id="qrCount"></b><button class="btn" id="qrNext">Next</button></div><div class="formfoot">'+button('close','','Done','check','primary')+'</div>');
 const draw=()=>{
  const code=QR.encode(0,'M');code.addData(parts[index]);code.make();
  const c=$('#qrOutput'),n=code.getModuleCount(),size=8;c.width=c.height=(n+8)*size;
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#15142d';
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(code.isDark(r,k))ctx.fillRect((k+4)*size,(r+4)*size,size,size);
  $('#qrPrev').disabled=!index;$('#qrNext').disabled=index===parts.length-1;
  $('#qrCount').textContent=(index+1)+' of '+parts.length;
  if(parts.length===1)$('.qrmoves').hidden=true
 };
 $('#qrPrev').onclick=()=>{index--;draw()};$('#qrNext').onclick=()=>{index++;draw()};draw()
}
function parseQR(encoded){
 const data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const [rows,extra]=JSON.parse(QR.strFromU8(QR.inflateSync(data,{out:new Uint8Array(60001)})));
 if(!Array.isArray(rows)||!rows.length||rows.length>600||typeof extra!=='string'||extra.length>400)throw Error();
 return rows.map(([id,group,date,time,duration,title,place,note,sample])=>{
  if(![id,group,date,time,title,place,note].every(v=>typeof v==='string')||!/^[A-Za-z0-9-]{8,80}$/.test(id)||!visibleCats.includes(group)||!/^\d{4}-\d\d-\d\d$/.test(date)||date<'1900-01-01'||date>'2200-12-31'||iso(asDate(date))!==date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||![30,60,90,120,180,240].includes(duration)||!title.trim()||title.length>100||place.length>100||note.length>1200)throw Error();
  return {id,org:group,type:group==='sacrament'?'sacrament':'activity',date,time,duration,title,place,sharedNote:[note,extra].filter(Boolean).join('\n'),sample:sample===1}
 })
}
var videoStream=null,scanTimer;
function stopScan(){clearTimeout(scanTimer);videoStream?.getTracks().forEach(t=>t.stop());videoStream=null}
dialog.addEventListener('close',stopScan);
function scanQR(){
 stopScan();
 modal('Scan QR','<p>Scan a ClerkCalendar code or choose an image of it.</p><video id="camera" autoplay playsinline muted hidden></video><p id="scannerHint" aria-live="polite">Starting camera…</p><button id="selectPhoto" class="btn fullbutton">'+ic('qr-code')+'Choose QR image</button><input type="file" id="qrImage" accept="image/*" hidden><div class="formfoot">'+button('transfer','','Import .ics file')+button('close','','Cancel')+'</div>');
 const video=$('#camera'),hint=$('#scannerHint'),canvas=document.createElement('canvas'),cx=canvas.getContext('2d',{willReadFrequently:true});
 let parts=[],key='',count=0;
 function receive(text){
  const match=/^CC1:([a-zA-Z0-9-]{8}):(\d{1,2}):(\d{1,2}):([A-Za-z0-9+/=]{1,520})$/.exec(text);
  if(!match||Number(match[3])>32||Number(match[2])>=Number(match[3])){hint.textContent='Use a QR code created by ClerkCalendar.';return}
  if(key&&(key!==match[1]||count!==Number(match[3]))){hint.textContent='This is a different set. Reopen Scan QR to start over.';return}
  key=match[1];count=Number(match[3]);parts[Number(match[2])]=match[4];
  const n=parts.filter(Boolean).length;
  hint.textContent=n+' of '+count+' scanned. Show the next code.';
  if(n===count){
   try{const items=parseQR(parts.join(''));stopScan();previewImport(items,true)}
   catch{key='';parts=[];hint.textContent='Invalid schedule. Ask the sender for a new QR code.'}
  }
 }
 function read(img,w,h,max){
  if(!w||!h)return false;
  const scale=Math.min(1,max/Math.max(w,h));
  canvas.width=Math.floor(w*scale);canvas.height=Math.floor(h*scale);cx.drawImage(img,0,0,canvas.width,canvas.height);
  const pixels=cx.getImageData(0,0,canvas.width,canvas.height);
  const found=QR.decode(pixels.data,pixels.width,pixels.height,{inversionAttempts:'dontInvert'});
  if(found)receive(found.data);
  return !!found
 }
 function tick(){
  if(!video.isConnected||!dialog.open)return stopScan();
  if(video.readyState>=2)try{read(video,video.videoWidth,video.videoHeight,1050)}catch{}
  if(videoStream)scanTimer=setTimeout(tick,360)
 }
 $('#selectPhoto').onclick=()=>$('#qrImage').click();
 $('#qrImage').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{const img=await createImageBitmap(file);if(!read(img,img.width,img.height,1800))hint.textContent='No code found. Try a clearer photo.';img.close()}catch{hint.textContent='Unable to read that image.'}
 };
 (async()=>{
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
   if(!video.isConnected||!dialog.open){stream.getTracks().forEach(t=>t.stop());return}
   videoStream=stream;video.srcObject=stream;video.hidden=false;await video.play();hint.textContent='Keep the whole QR code in view.';tick()
  }catch{hint.textContent='Camera unavailable. Allow camera access or choose a saved QR image.'}
 })()
}

function transfer(){
 modal('Import schedule',note('calendar-days','Manual transfer only. On the other device, choose Share schedule, then Calendar file. Select the ClerkCalendar .ics file here.')+
 '<p>Only activities and sacrament schedules are imported. Matching event IDs update existing dates. Events missing from the file stay on this device.</p>'+
 '<input id="importFile" type="file" aria-label="Choose a calendar file" accept=".ics,text/calendar"><div id="importResult" aria-live="polite"></div><div class="formfoot">'+button('close','','Cancel')+'<button id="acceptFile" disabled class="btn primary">Import</button></div>');
 const apply=$('#acceptFile'),result=$('#importResult');apply.hidden=true;
 $('#importFile').onchange=async ev=>{
  apply.disabled=true;result.textContent='';
  try{
   const file=ev.target.files[0];
   if(!file||file.size>2000000)throw Error();
   const items=readCalendar(await file.text());
   if(!items.length)throw Error();
   previewImport(items);
  }catch{result.textContent='Choose a ClerkCalendar schedule file (.ics) under 2 MB.'}
 }
}
function readCalendar(data){
 const text=data.replace(/\r?\n[ \t]/g,'');
 if(!text.includes('PRODID:-//ClerkCalendar//Ward 6//EN'))return [];
 const entries=new Map();
 const decode=s=>(s||'').replace(/\\([,;\\n])/g,(_,c)=>c==='n'?' ':c).trim().slice(0,100);
 for(const match of text.matchAll(/BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g)){
  const fields=Object.fromEntries(match[1].split(/\r?\n/).filter(l=>l.includes(':')).map(l=>[l.slice(0,l.indexOf(':')),l.slice(l.indexOf(':')+1)]));
  const id=fields.UID?.match(/^([a-zA-Z0-9-]{8,80})@clerkcalendar\.local$/)?.[1];
  const category=fields['X-CLERK-GROUP']||visibleCats.find(c=>fields.DESCRIPTION==='Ward 6 · '+label(c));
  const dt=fields.DTSTART?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})00$/);
  if(!id||!dt||!visibleCats.includes(category)||!fields.SUMMARY||fields.CLASS==='PRIVATE')continue;
  const date=dt[1]+'-'+dt[2]+'-'+dt[3],time=dt[4]+':'+dt[5];
  if(date<'1900-01-01'||date>'2200-12-31'||iso(asDate(date))!==date||+dt[4]>23||+dt[5]>59)continue;
  const duration=Number(fields['X-CLERK-MINUTES']);
  entries.set(id,{id,date,time,duration:[30,60,90,120,180,240].includes(duration)?duration:60,org:category,type:category==='sacrament'?'sacrament':'activity',title:decode(fields.SUMMARY),place:decode(fields.LOCATION),sample:fields['X-CLERK-SAMPLE']==='1'})
 }
 return [...entries.values()].sort(cmp)
}

function save(){events.sort(cmp);try{localStorage.setItem(key,JSON.stringify(events));volatile=false}catch{volatile=true}syncClock();render()}
function notify(text){
 clearTimeout(messageTimeout);const el=$('#toast');el.textContent=text;el.classList.add('show');messageTimeout=setTimeout(()=>el.classList.remove('show'),3100)
}
function header(){
 return '<div class="wrap top"><button class="brand" data-act="home">'+logo+'ClerkCalendar</button><nav aria-label="Main">'+Object.keys(labels).map(k=>'<button data-act="nav" data-id="'+k+'" '+(view===k?'aria-current="page"':'')+'>'+ic(cats[k]?.[4]||'calendar-days',19)+'<span>'+labels[k]+'</span>'+(k==='audit'||k==='sacrament'?'<span class="compactnav">'+(k==='audit'?'Audit':'Meetings')+'</span>':'')+'</button>').join('')+'</nav><div class="account"><button class="bell icon" data-act="alerts" aria-label="Clerk reminders, '+alerts().length+' due">'+ic('bell',22)+(alerts().length?'<b></b>':'')+'</button><span class="divider"></span><button class="profile" data-act="profile" aria-label="Ward Clerk settings"><span class="avatar">WC</span><span>Ward Clerk</span>'+ic('chevron-down',15)+'</button></div></div>'
}
function render(){
 $('#top').innerHTML=header();
 const title={calendar:'Ward 6 Activity Calendar',sacrament:'Sacrament Meetings',calling:'Callings',baptism:'Baptisms',ordinance:'Ordinances',audit:'Members Audit'}[view];
 const pub=['calendar','sacrament'].includes(view);
 $('main').innerHTML='<div class="wrap">'+(volatile?'<div class="warning">Browser storage is unavailable. Changes will only last until you close or reload this page.</div>':'')+
 clockStrip()+'<div class="headline"><h1>'+title+'</h1><div class="actions">'+(pub?'<button class="btn scan" data-act="scan" aria-label="Scan QR">'+ic('scan-qr-code',19)+'<span>Scan QR</span></button><button class="btn" data-act="share">'+ic('share-2')+'Share<span class="wide"> schedule</span></button>':'')+'<button class="btn primary" data-act="new">'+ic('plus',20)+'Add '+({calendar:'event',baptism:'baptism',calling:'calling',sacrament:'meeting',ordinance:'ordinance',audit:'member'}[view])+'</button></div></div>'+
 '<div class="layout"><div class="left">'+(view==='calendar'?calendar():records())+'</div><aside>'+sidebar()+'</aside></div></div>';
 $('footer').innerHTML='<div class="wrap foot"><span>'+ic('shield-check',16)+(events.some(e=>e.sample)?'Sample data included · ':'')+(volatile?'Temporary session':phone?'Saved on this phone':'Saved in this browser')+'</span><button class="link" data-act="profile">Settings &amp; guide</button></div>';
 if(view!=='calendar'){const search=$('#search');search.oninput=recordList;$('#status').onchange=recordList;recordList()}
}
function calendar(){
 const controls='<div class="tools"><div class="monthmove"><button class="month" data-act="jump">'+monthTitle(month)+ic('chevron-down',16)+'</button><div class="arrows"><button class="icon" data-act="prev" aria-label="Previous month">'+ic('chevron-left')+'</button><button class="icon" data-act="next" aria-label="Next month">'+ic('chevron-right')+'</button></div><button class="btn today" data-act="today">Today</button></div><div class="switch">'+['month','list'].map((m,i)=>'<button data-act="mode" data-id="'+m+'" aria-label="'+(i?'List':'Month')+' view" aria-pressed="'+(m===mode)+'">'+ic(i?'list':'calendar-days',16)+'<span>'+(i?'List':'Month')+'</span></button>').join('')+'</div></div>';
 const filters='<div class="filters" role="group" aria-label="Filter activities">'+['all',...visibleCats].map(c=>'<button data-act="filter" data-id="'+c+'" title="'+(c==='all'?'All activities':label(c))+'" aria-pressed="'+(filter===c)+'" style="'+(c==='all'?'':tint(c))+'">'+(c==='all'?'All':'<i></i>'+cats[c][0])+'</button>').join('')+'</div>';
 return '<section class="panel cal">'+controls+filters+(mode==='month'?grid():agenda(shown().filter(e=>first(e.date)===month)))+'</section>'+(mode==='month'?'<section class="mobile-day panel">'+dayBody(selected)+'</section>':'')
}
function grid(){
 const start=shift(month,-asDate(month).getDay());
 const count=Math.max(35,Math.ceil((asDate(month).getDay()+asDate(shift(nextMonth(month,1),-1)).getDate())/7)*7);
 let html='<div class="week">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w=>'<span>'+w+'</span>').join('')+'</div><div class="grid" style="--rows:'+count/7+'">';
 const data=shown();
 for(let n=0;n<count;n++){
  let dt=shift(start,n),other=first(dt)!==month,items=data.filter(e=>e.date===dt);
  html+='<div class="day '+(other?'out ':'')+(dt===today?'current ':'')+(dt===selected?'sel':'')+'"><button data-act="day" data-id="'+dt+'" class="daynum" aria-label="'+full(dt)+', '+items.length+' events"><span>'+asDate(dt).getDate()+'</span></button><div class="events">';
  for(const e of items.slice(0,2)){
   const c=cat(e),title=(e.type==='sacrament'?'Sacrament':e.type==='calling'?'Calling':nameOf(e));
   html+='<button data-act="detail" data-id="'+e.id+'" class="chip" style="'+tint(c)+'" title="'+esc(nameOf(e))+' · '+time(e.time)+'">'+(privateItem(e)?ic('lock-keyhole',12):'<i></i>')+'<span>'+esc(title)+'</span></button>'
  }
  if(items.length>2)html+='<button class="extra" data-act="day" data-id="'+dt+'">+'+(items.length-2)+' more</button>';
  html+='</div><div class="mobile-dots">'+items.slice(0,4).map(e=>'<i style="'+tint(cat(e))+'"></i>').join('')+'</div></div>'
 }
 return html+'</div>'
}
function statusText(e){
 if(e.done)return 'Completed';
 if(e.date===today)return 'Today';
 if(e.date===dateOf(1))return 'Tomorrow';
 if(e.date<today)return 'Overdue';
 return md(e.date)
}
function reminderRow(e){
 return '<button class="rem" style="'+tint(e.type)+'" data-act="detail" data-id="'+e.id+'"><span class="typeicon">'+ic(cats[e.type][4],20)+'</span><span class="rembody"><b>'+cats[e.type][0]+' <em>·</em> '+statusText(e)+'</b><small>'+esc(e.member)+'</small><small>'+esc(e.type==='calling'?(e.called?'Set apart pending · ':'')+e.role:e.type==='ordinance'?e.ordinance+' · '+time(e.time):time(e.time)+' · '+e.place)+'</small></span>'+ic('chevron-right',16)+'</button>'
}
function when(e){return time(e.time)+(e.place?' <span class="mid">·</span> '+esc(e.place):'')}
function upcomingOnly(){
 const now=new Date();
 return shown().filter(e=>!privateItem(e)&&new Date(e.date+'T'+e.time+':00')>=now)
}
function upcomingRow(e){
 return '<button data-act="detail" data-id="'+e.id+'" class="soon" style="'+tint(cat(e))+'"><span class="datebox">'+format(e.date,{month:'short'})+'<strong>'+asDate(e.date).getDate()+'</strong></span><span class="soonbody"><b>'+esc(nameOf(e))+'</b><small>'+when(e)+'</small></span></button>'
}
function sidebar(){
 const active=alerts(),list=(active.length?active:pending()).slice(0,2);
 const upcoming=upcomingOnly().slice(0,3);
 return '<section class="panel remind"><div class="scenery"><span>TODAY</span><h2>'+weekday(today)+'</h2><p>'+full(today)+'</p></div>'+
 '<div class="inside"><div class="sectionhead"><h3>Clerk reminders</h3>'+(active.length?'<span class="counter">'+active.length+'</span>':'')+'<button class="link" data-act="alerts">View all</button></div>'+
 (list.length?list.map(reminderRow).join(''):'<p class="empty small">No pending reminders.</p>')+'</div></section>'+
 '<section class="panel inside upcoming"><div class="sectionhead"><h3>Upcoming events</h3><button data-act="upcoming" class="link">View all</button></div>'+
 (upcoming.length?upcoming.map(upcomingRow).join(''):'<p class="empty small">No upcoming events in this view.</p>')+'</section>'
}
function row(e){
 if(e.type==='audit')return auditRow(e);
 const c=cat(e),priv=privateItem(e);
 return '<button class="row" data-act="detail" data-id="'+e.id+'" style="'+tint(c)+'"><span class="typeicon">'+ic(cats[c][4],20)+'</span><span class="rowbody"><b>'+esc(priv?e.member:nameOf(e))+'</b><small>'+esc(e.type==='calling'?e.role+' · ':e.type==='ordinance'?e.ordinance+' · ':e.type==='activity'?label(c)+' · ':'')+when(e)+'</small></span><span class="rdate">'+md(e.date)+', '+e.date.slice(0,4)+(priv?'<small class="state">'+esc(stage(e))+'</small>':'')+'</span>'+ic('chevron-right',16)+'</button>'
}
function agenda(items){return '<div class="agenda">'+(items.map(row).join('')||'<p class="empty">No events in this view.</p>')+'</div>'}
function records(){
 const priv=view!=='sacrament';
 const titles={calling:'Calling register',sacrament:'Meeting planner',baptism:'Baptism schedule',ordinance:'Ordinance register'};
 const placeholders={calling:'Search by name, calling or officiator',sacrament:'Search by speaker or location',baptism:'Search by name',ordinance:'Search by name or ordinance',audit:'Search by member or field'};
 const intro=view==='audit'?auditSummary():'<div class="recintro"><h2>'+titles[view]+'</h2><p>'+ic(priv?'lock-keyhole':'book-open',16)+(priv?'Clerk only · Excluded from shared schedules.':'Only the meeting date, time, and place are shared.')+'</p></div>';
 return '<section class="panel records">'+intro+'<div class="recordtools"><label>'+ic('search',18)+'<input type="search" id="search" placeholder="'+placeholders[view]+'" aria-label="Search records"></label><select id="status" aria-label="Filter records"><option value="all">All '+(view==='audit'?'members':priv?'records':'meetings')+'</option><option value="active">'+(view==='audit'?'Incomplete':priv?'Pending':'Upcoming')+'</option>'+(view==='calling'?'<option value="uncalled">Awaiting call</option><option value="called">Called only</option>':'')+'<option value="done">'+(priv?'Completed':'Past')+'</option></select></div><div id="rows"></div></section>'
}
function recordList(){
 const q=$('#search').value.trim().toLowerCase(),status=$('#status').value;
 const items=events.filter(e=>e.type===view&&[e.member,e.place,e.role,e.ordinance,e.performedBy,e.speakers,e.conduct,e.prayer,e.closing,e.date,full(e.date),e.items?.map(i=>i.label).join(' ')].join(' ').toLowerCase().includes(q));
 const past=e=>view==='sacrament'?new Date(e.date+'T'+e.time+':00').getTime()+e.duration*60000<Date.now():!!e.done;
 const current=items.filter(e=>!past(e)&&(status!=='called'||e.called)&&(status!=='uncalled'||!e.called)),history=items.filter(past).reverse();
 const empty={audit:'Add a member to start a checklist of missing information.',ordinance:'Add an ordinance to schedule it and record who performed it.'};
 $('#rows').innerHTML=(current.length&&status!=='done'?'<h4>'+(view==='sacrament'?'Upcoming':view==='audit'?'Needs information':'Pending')+'</h4>'+agenda(current):'')+(history.length&&['all','done'].includes(status)?'<h4>'+(view==='sacrament'?'Past':'Completed')+'</h4>'+agenda(history):'')||'<p class="empty">'+(!q&&status==='all'&&empty[view]?empty[view]:'No matching records.')+'</p>'
}
function dayBody(s){
 const list=shown().filter(e=>e.date===s);
 return '<div class="sectionhead"><h3>'+weekday(s)+', '+md(s)+'</h3><button class="link" data-act="newdate" data-id="'+s+'">'+ic('plus',16)+'Add event</button></div>'+(list.length?agenda(list):'<p class="empty small">No events for this day'+(filter==='all'?'':' in this filter')+'.</p>')
}
function modal(title,body,cls=''){
 stopScan();
 dialog.className=cls;
 dialog.innerHTML='<div class="dhead"><h2 id="dialogTitle">'+esc(title)+'</h2><button class="icon" aria-label="Close" data-act="close">'+ic('x',21)+'</button></div><div class="dbody">'+body+'</div>';
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
const button=(act,id,text,ico='',cls='')=>'<button type="button" class="btn '+cls+'" data-act="'+act+'" data-id="'+id+'">'+(ico?ic(ico,17):'')+text+'</button>';
const option=(v,k,val)=>'<option value="'+esc(v)+'" '+(String(v)===String(val)?'selected':'')+'>'+esc(k)+'</option>';
function field(n,title,v='',type='text',required=false,placeholder=''){
 return '<label class="field"><span>'+title+'</span><input name="'+n+'" value="'+esc(v)+'" type="'+type+'" '+(required?'required ':'')+(type==='date'?'min="1900-01-01" max="2200-12-31" ':type==='text'?'maxlength="100" ':'')+'placeholder="'+esc(placeholder)+'"></label>'
}
const select=(n,title,opts,v)=>'<label class="field"><span>'+title+'</span><select name="'+n+'">'+Object.keys(opts).map(k=>option(k,opts[k],v)).join('')+'</select></label>';
const note=(icon,txt)=>'<div class="note">'+ic(icon,17)+'<span>'+txt+'</span></div>';
function stage(e){
 if(e.type==='calling'){
  if(e.done&&!e.setApart)return 'Previously completed';
  if(e.setApart)return 'Set apart / Blessed';
  return e.called?'Called · Awaiting set apart':'Awaiting call'
 }
 return e.done?'Completed':due(e)<=today?'Reminder due':'Scheduled'
}
function statusOptions(e){
 const calling=e.type==='calling',legacy=calling&&e.done&&e.called===undefined;
 const check=(n,title,v)=>'<label class="tick"><input type="checkbox" name="'+n+'" '+(v?'checked':'')+'><span>'+title+'</span></label>';
 return '<fieldset class="progressbox"><legend>'+(calling?'Calling progress':'Ordinance status')+'</legend>'+
 (legacy?'<p class="hint">Previously marked done. Confirm the steps below when you know the details.</p>':'')+
 (calling?check('called','Called',e.called)+check('setApart','Set apart / Blessed',e.setApart):check('performed','Ordinance completed',e.done))+
 '<div class="byfields" hidden>'+field('performedBy',calling?'Who set apart or blessed the member?':'Performed by (optional)',e.performedBy,'text',calling,'Full name')+
 (calling?field('setApartDate','Date set apart / blessed',e.setApartDate||today,'date',true):'')+'</div></fieldset>'
}
function wireStatus(form,e){
 const c=form.elements.called,finish=form.elements.setApart||form.elements.performed;
 const fields=form.querySelector('.byfields'),date=form.elements.setApartDate;
 function update(ev){
  if(c&&ev?.target===c&&!c.checked)finish.checked=false;
  if(c&&finish.checked)c.checked=true;
  fields.hidden=!finish.checked;
  for(const f of fields.querySelectorAll('input'))f.disabled=fields.hidden;
  if(date){
   const calledOn=form.elements.date?.value||e.date;
   date.min=calledOn;
   if(finish.checked&&!date.dataset.manual&&!e.setApartDate)date.value=calledOn>today?calledOn:today
  }
 }
 if(date)date.oninput=()=>date.dataset.manual='yes';
 if(c)c.addEventListener('change',update);
 form.elements.date?.addEventListener('change',update);
 finish.addEventListener('change',update);
 update()
}
function readStatus(form,e){
 const f=form.elements;
 if(e.type==='calling'&&e.done&&e.called===undefined&&!f.called.checked&&!f.setApart.checked)return {done:true};
 const done=(f.setApart||f.performed).checked;
 const status={done,performedBy:done?f.performedBy.value.trim():''};
 if(f.called)Object.assign(status,{called:f.called.checked,setApart:done,setApartDate:done?f.setApartDate.value:''});
 return status
}
function statusForm(e){
 const form=$('#progress');
 wireStatus(form,e);
 form.onsubmit=ev=>{
  ev.preventDefault();
  const by=form.elements.performedBy;
  if(!by.disabled&&by.required&&!by.value.trim()){by.value='';by.reportValidity();return}
  Object.assign(e,readStatus(form,e),{sample:false});
  dialog.close();save();notify(e.done?'Completed · Reminder closed':'Progress saved · Reminder pending')
 }
}
function removeButton(id){
 return '<button type="button" class="icon danger" data-act="remove" data-id="'+id+'" aria-label="Delete">'+ic('trash-2')+'</button>'
}
function auditSummary(){
 const all=events.filter(e=>e.type==='audit');
 const missing=all.reduce((n,e)=>n+e.items.filter(item=>!item.checked).length,0);
 return '<div class="auditintro"><div class="recintro"><h2>Member information</h2><p>'+ic('lock-keyhole',16)+'Clerk only · Excluded from shared schedules.</p></div><div class="totals">'+
 [[all.length,'Members'],[missing,'Missing items'],[all.filter(e=>e.done).length,'Complete']].map(([v,label])=>'<div><strong>'+v+'</strong><span>'+label+'</span></div>').join('')+'</div></div>'
}
function auditRow(e){
 const open=e.items.filter(i=>!i.checked),count=e.items.length-open.length;
 return '<button class="row auditrow" data-act="detail" data-id="'+e.id+'" style="'+tint('audit')+'"><span class="typeicon">'+ic(e.done?'circle-check':'clipboard-list',20)+'</span><span class="rowbody"><b>'+esc(e.member)+'</b><small>'+esc(open.length?'Missing · '+open.map(i=>i.label).join(', '):'All information checked')+'</small></span><span class="auditcount"><span>'+count+' of '+e.items.length+'</span><progress max="'+e.items.length+'" value="'+count+'"></progress></span>'+ic('chevron-right',16)+'</button>'
}
function auditInput(item={}){
 const box=document.createElement('div');box.className='audititem';
 box.innerHTML='<div class="auditline"><input class="itemname" aria-label="Information needed" maxlength="80" placeholder="Information needed" required value="'+esc(item.label)+'"><button type="button" class="icon" aria-label="Remove field">'+ic('x',17)+'</button></div><input class="itemvalue" aria-label="Value or note" maxlength="250" placeholder="Value or note (optional)" value="'+esc(item.value)+'"><label class="tick"><input type="checkbox" '+(item.checked?'checked':'')+'>Received</label>';
 box.querySelector('button').onclick=()=>{box.remove();auditProgress()};
 $('#audititems').append(box);auditProgress();
 return box.querySelector('.itemname')
}
function auditProgress(){
 const boxes=$('#audititems').querySelectorAll('.audititem');
 const complete=$('#audititems').querySelectorAll('input:checked').length;
 $('#count').textContent=complete+' of '+boxes.length+' received';
 $('#auditSave').disabled=!boxes.length;
 $('#noitems').hidden=!!boxes.length
}
function auditEditor(e){
 modal(e?'Edit member audit':'Add member', '<form id="auditform">'+
 note('lock-keyhole','Use sample information. Audit records stay on this device and are never shared with the schedule.')+
 field('member','Member name',e?.member,'text',true,'Full name')+
 '<div class="sectionhead"><h3>Information needed</h3><small id="count"></small></div>'+
 '<div class="quickfields">'+['Phone number','Email','Address','Birth date'].map(label=>'<button type="button" class="suggest">'+ic('plus',14)+label+'</button>').join('')+'</div>'+
 '<p id="noitems" class="hint">Add at least one field to start a checklist.</p><div id="audititems"></div>'+
 '<button class="btn fullbutton" type="button" id="addfield">'+ic('plus',16)+'Add custom field</button>'+
 '<label class="field auditnotes"><span>Private notes (optional)</span><textarea rows="2" maxlength="1200" name="notes">'+esc(e?.notes)+'</textarea></label>'+
 '<div class="formfoot">'+(e?removeButton(e.id):'')+button('close','','Cancel')+'<button type="submit" id="auditSave" class="btn primary">'+(e?'Save changes':'Save member')+'</button></div></form>');
 const form=$('#auditform');
 for(const item of e?.items||[{}])auditInput(item);
 form.onchange=auditProgress;
 $('#addfield').onclick=()=>auditInput().focus();
 for(const b of form.querySelectorAll('.suggest'))b.onclick=()=>{
  const names=[...form.querySelectorAll('.itemname')];
  const existing=names.find(f=>f.value.trim().toLowerCase()===b.textContent.toLowerCase());
  const target=existing||names.find(f=>!f.value.trim())||auditInput();
  target.value=b.textContent;target.closest('.audititem').querySelector('.itemvalue').focus()
 };
 form.onsubmit=ev=>{
  ev.preventDefault();
  for(const input of form.querySelectorAll('[required]'))if(!input.value.trim()){input.value='';input.reportValidity();return}
  const items=[...form.querySelectorAll('.audititem')].map(box=>({label:box.querySelector('.itemname').value.trim(),value:box.querySelector('.itemvalue').value.trim(),checked:box.querySelector('input[type=checkbox]').checked}));
  if(!items.length)return;
  const record={id:e?.id||uid(),type:'audit',date:today,time:'',place:'',member:form.elements.member.value.trim(),items,notes:form.elements.notes.value.trim(),sample:false,done:items.every(i=>i.checked)};
  if(e)events=events.filter(r=>r.id!==e.id);
  events.push(record);dialog.close();save();notify(record.done?'Audit complete':'Member checklist saved')
 }
}

function editor(id='',day=selected,kind){
 const orig=find(id),type=orig?.type||kind||(view==='calendar'?'activity':view);
 if(type==='audit')return auditEditor(orig);
 const current=orig||{type,date:day,time:type==='ordinance'?'11:00':type==='sacrament'?'09:00':type==='calling'?'10:00':type==='baptism'?'14:00':'18:00',org:groups.includes(filter)?filter:'ward',place:type==='sacrament'?'Chapel':type==='baptism'?'Baptismal Font':'',lead:['baptism','ordinance'].includes(type)?1:0,duration:type==='calling'?30:60};
 const priv=privateItem(current);
 let fields='';
 if(!orig&&view==='calendar')fields+=select('type','Event type',kinds,type);
 if(priv)fields+=note('lock-keyhole','Clerk only. This record stays out of shared schedules. Use sample names in this prototype.');
 if(type==='activity')fields+=field('title','Activity name',current.title,'text',true,'e.g. Family Home Evening')+select('org','Organization',Object.fromEntries(groups.map(c=>[c,label(c)])),current.org);
 if(priv)fields+=field('member','Member name',current.member,'text',true,'Full name');
 if(type==='ordinance')fields+='<label class="field"><span>Ordinance type</span><input name="ordinance" list="ordTypes" required maxlength="100" placeholder="Choose or enter an ordinance" value="'+esc(current.ordinance)+'"><datalist id="ordTypes"><option value="Confirmation"><option value="Priesthood ordination"><option value="Child blessing"><option value="Baptism"></datalist></label>';
 if(type==='calling')fields+=field('role','Calling',current.role,'text',true,'e.g. Primary Teacher');
 fields+='<div class="timefields">'+field('date',type==='calling'?'Calling date':type==='baptism'?'Baptism date':type==='ordinance'?'Ordinance date':'Date',current.date,'date',true)+field('time','Time',current.time,'time',true)+'</div>';
 if(type!=='calling')fields+=field('place','Location',current.place,'text',true,'e.g. Cultural Hall');
 if(['calling','ordinance'].includes(type))fields+=statusOptions(current);
 if(priv)fields+=select('lead','Remind the clerk',{0:'On the day',1:'1 day before',3:'3 days before',7:'1 week before'},current.lead);
 if(phone)fields+='<label class="tick eventalarm"><input type="checkbox" name="alarm" '+(current.alarm!==false?'checked':'')+'>Alarm 1 hour before</label>';
 if(!priv)fields+=select('duration','Duration',{30:'30 minutes',60:'1 hour',90:'1 hour 30 minutes',120:'2 hours',180:'3 hours',240:'4 hours'},current.duration);
 if(type==='sacrament'){
  fields+='<h4>Private meeting program</h4>'+field('conduct','Conducting',current.conduct)+field('prayer','Opening prayer',current.prayer)+field('hymns','Hymn numbers',current.hymns)+field('speakers','Speakers',current.speakers)+field('closing','Closing prayer',current.closing)
 }
 if(!priv&&!orig)fields+=select('repeat','Repeat',{1:'Does not repeat',4:'Weekly for 4 weeks',8:'Weekly for 8 weeks',12:'Weekly for 12 weeks'},1);
 fields+='<label class="field"><span>Private notes <span class="opt">(optional)</span></span><textarea rows="2" maxlength="1200" name="notes" placeholder="For the clerk only">'+esc(current.notes)+'</textarea></label>';
 modal((orig?'Edit ':'Add ')+(view==='calendar'&&!orig?'event':kinds[type].toLowerCase()),'<form id="entry">'+fields+'<div class="formfoot">'+button('close','','Cancel')+'<button class="btn primary" type="submit">'+(orig?'Save changes':'Save '+(view==='calendar'?'event':type==='sacrament'?'meeting':type))+'</button></div></form>');
 const form=$('#entry');
 if(['calling','ordinance'].includes(type))wireStatus(form,current);
 const overlap=document.createElement('div');
 form.querySelector('.formfoot').before(overlap);
 function checkOverlap(){
  const obj=Object.fromEntries(new FormData(form));
  const entry={...current,...obj,id,type,duration:Number(obj.duration||current.duration)};
  overlap.innerHTML='';
  if(!entry.time||!entry.date||!form.elements.date.validity.valid)return false;
  const clashes=[];
  for(let i=0;i<Number(obj.repeat||1);i++){
   const proposed={...entry,date:shift(entry.date,7*i)};
   for(const item of events){
    const message=conflict(proposed,item);
    if(message)clashes.push({message,item})
   }
  }
  if(!clashes.length)return false;
  const duplicate=clashes.find(c=>c.message==='Duplicate schedule');
  const {item,message}=duplicate||clashes.find(c=>c.message!=='Overlapping time')||clashes[0];
  const title=privateItem(item)?item.member+' · '+nameOf(item):nameOf(item);
  overlap.innerHTML=note('triangle-alert','<b>'+message+'</b><br>'+esc(title)+' · '+md(item.date)+' · '+time(item.time)+(item.place?' · '+esc(item.place):'')+
  (duplicate?'<br>Already scheduled. Edit the existing record or choose another time.':'<br>May kasabay na schedule. You can still save if intended.'));
  return !!duplicate
 }
 const submitButton=form.querySelector('button[type=submit]'),originalLabel=submitButton.textContent;
 function refreshConflict(){
  const duplicate=checkOverlap();
  submitButton.textContent=duplicate?'Duplicate schedule':overlap.innerHTML?'Save anyway':originalLabel;
 }
 form.oninput=refreshConflict;
 refreshConflict();
 if(form.elements.type)form.elements.type.onchange=ev=>editor('',form.elements.date.value||day,ev.target.value);
 form.onsubmit=ev=>{
  ev.preventDefault();
  for(const f of form.querySelectorAll('input[required]:enabled'))if(!f.value.trim()){f.value='';f.reportValidity();return}
  const obj=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
  if(checkOverlap()){overlap.scrollIntoView({block:'nearest'});return}
  const repeat=Number(obj.repeat)||1;delete obj.repeat;
  let e={...current,...obj,id:orig?.id||uid(),type,sample:false};
  if(phone)e.alarm=form.elements.alarm.checked;
  e.duration=Number(e.duration);e.lead=Number(e.lead||0);
  if(['calling','ordinance'].includes(type))Object.assign(e,readStatus(form,current));
  else if(orig&&e.date!==orig.date)e.done=false;
  if(shift(e.date,(repeat-1)*7)>'2200-12-31'){notify('Please choose an earlier start date.');return}
  if(orig)events=events.filter(o=>o.id!==orig.id);
  for(let n=0;n<repeat;n++)events.push({...e,id:n?uid():e.id,date:shift(e.date,7*n)});
  if(view==='calendar'){selected=e.date;month=first(e.date);filter='all'}
  dialog.close();save();notify(orig?'Changes saved':repeat>1?repeat+' weekly events saved':priv?(e.done?'Record completed':'Record saved · Reminder set'):'Event saved');
 };
}
function details(id){
 const e=find(id);if(!e)return;
 if(e.type==='audit')return auditEditor(e);
 const progress=['calling','ordinance'].includes(e.type);
 const priv=privateItem(e),c=cat(e);
 const facts=[['calendar-days',weekday(e.date)+', '+full(e.date)],['clock-3',time(e.time)+(e.duration&&!priv?' · '+e.duration+' min':'')],['map-pin',e.place]];
 if(priv)facts.push(['bell',e.done?'Reminder completed':(due(e)<=today?'Reminder due · ':'Remind on ')+full(due(e))]);
 const program=[['Shared note',e.sharedNote],['Conducting',e.conduct],['Opening prayer',e.prayer],['Hymns',e.hymns],['Speakers',e.speakers],['Closing prayer',e.closing],['Private notes',e.notes]].filter(x=>x[1]);
 modal(priv?cats[c][0]+' details':'Event details','<div class="detail" style="'+tint(c)+'"><span class="tag">'+(priv?ic('lock-keyhole',14)+'Clerk only':'<i></i>'+label(c))+'</span><h2>'+esc(priv?e.member:nameOf(e))+'</h2>'+(e.role||e.ordinance?'<p>'+esc(e.role||e.ordinance)+'</p>':'')+'<div class="facts">'+facts.filter(x=>x[1]).map(([icon,text])=>'<div>'+ic(icon,17)+esc(text)+'</div>').join('')+'</div>'+
 (program.length?'<dl>'+program.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>':'')+
 (progress?'<form id="progress">'+statusOptions(e)+'<div class="formfoot">'+removeButton(id)+button('edit',id,'Edit','pencil')+'<button class="btn primary" type="submit">'+ic('check',16)+'Save progress</button></div></form>'+(!e.done?button('alarm',id,'Save personal alert (.ics)','calendar-plus','fullbutton'):''):'')+
 (priv&&!progress?note('lock-keyhole','Excluded from sharing. A personal calendar alert uses a generic title without the member’s name.')+button('alarm',id,'Save personal alert (.ics)','calendar-plus','fullbutton'):'')+
 (progress?'':'<div class="formfoot"><button class="icon danger" data-act="remove" data-id="'+id+'" aria-label="Delete">'+ic('trash-2')+'</button>'+button('edit',id,'Edit','pencil')+(priv?button('toggle',id,e.done?'Reopen':'Mark done',e.done?'rotate-ccw':'check','primary'):button('share',id,'Share','share-2','primary'))+'</div>')+'</div>');
 if(progress)statusForm(e)
}
function showReminders(){
 const list=pending(),done=events.filter(e=>privateItem(e)&&e.type!=='audit'&&e.done).reverse();
 modal('Clerk reminders',(phone?button('clock','','Android alarm settings','bell-ring','fullbutton'):'')+note('bell-ring','In-app reminders appear here on the date you set and stay until marked done. For an alert outside the app, open a record and save its calendar alert.')+
 (list.length?'<h4>Pending · '+list.length+'</h4>'+list.map(reminderRow).join(''):'<p class="empty">All caught up.</p>')+
 (done.length?'<details><summary>Completed ('+done.length+')</summary>'+agenda(done)+'</details>':''))
}
function profile(){
 modal('Ward Clerk','<div class="guide"><div class="brand">'+logo+'ClerkCalendar</div><p>Ward 6 · Interactive prototype</p>'+
 (phone?button('clock','','Android alarm settings','bell-ring','fullbutton'):'')+button('transfer','','Import schedule','calendar-plus','fullbutton')+
 '<h3>Gabay sa paggamit</h3><p>Pumili ng petsa sa calendar o gamitin ang <b>Add event</b>. Piliin ang Activity, Sacrament meeting, Calling, Baptism, o Ordinance.</p><p>Sa <b>bell</b> makikita ang mga paalala. Sa Callings, i-check ang <b>Called</b> at <b>Set apart / Blessed</b> kapag nagawa na ang bawat hakbang. Ilagay ang pangalan at petsa, pagkatapos ay <b>Save progress</b>.</p><p>Sa <b>Members Audit</b>, pumili ng <b>Add member</b>. Idagdag ang mga kailangang impormasyon at i-check ang <b>Received</b> kapag natanggap mo na.</p><p>Sa <b>Share schedule</b>, pumili ng petsa at grupo. Hindi kasama ang callings, baptisms, ordinances, members audit, meeting program, at private notes.</p>'+
 note('shield-check','Sa device na ito lang naka-save ang data. Walang login o sync sa ibang device. Gumamit muna ng halimbawang pangalan. Sa APK, i-on ang Android alarms. Sa browser, puwedeng mag-save ng personal calendar alert.')+
 '<h3>Sample records</h3><p>Keep entries you created or edited. Clear only the original examples to start your calendar.</p>'+
 (events.some(e=>e.sample)?button('clear','','Clear sample data','trash-2'):button('restore','','Add sample data','rotate-ccw'))+'</div>')
}
function jump(){
 const names={};for(let n=1;n<=12;n++)names['m'+pad(n)]=format('2025-'+pad(n)+'-01',{month:'long'});
 modal('Go to month','<form id="jump"><div class="timefields">'+select('month','Month',names,'m'+month.slice(5,7))+'<label class="field"><span>Year</span><input name="year" type="number" min="1900" max="2200" value="'+month.slice(0,4)+'" required></label></div><div class="formfoot">'+button('close','','Cancel')+'<button class="btn primary">Go to month</button></div></form>');
 $('#jump').onsubmit=e=>{e.preventDefault();let data=new FormData(e.currentTarget);month=data.get('year')+'-'+data.get('month').slice(1)+'-01';selected=month===first(today)?today:month;dialog.close();render()}
}
function download(text,file){
 if(phone){phone.exportFile(text,file);return}
 const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function calendarFile(list,personal=false){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ClerkCalendar//Ward 6//EN','CALSCALE:GREGORIAN'];
 const safe=v=>v.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
 const stamp=(s,t)=>s.replaceAll('-','')+'T'+t.replace(':','')+'00';
 for(const e of list){
  if(e.type==='audit'||privateItem(e)!==personal)continue;
  const when=new Date(e.date+'T'+e.time+':00');when.setMinutes(when.getMinutes()+Number(e.duration||60));
  const end=stamp(iso(when),pad(when.getHours())+':'+pad(when.getMinutes()));
  lines.push('BEGIN:VEVENT','UID:'+e.id+(personal?'-personal':'')+'@clerkcalendar.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+stamp(e.date,e.time),'DTEND:'+end);
  if(personal){
   lines.push('SUMMARY:Ward 6 clerk reminder','CLASS:PRIVATE','BEGIN:VALARM','TRIGGER:'+(Number(e.lead)?'-P'+e.lead+'D':'PT0M'),'ACTION:DISPLAY','DESCRIPTION:Open ClerkCalendar','END:VALARM')
  }else{
   lines.push('X-CLERK-GROUP:'+cat(e),'X-CLERK-MINUTES:'+e.duration,'X-CLERK-SAMPLE:'+(e.sample?'1':'0'),'SUMMARY:'+safe(nameOf(e)),'LOCATION:'+safe(e.place),'DESCRIPTION:'+safe('Ward 6 · '+label(cat(e))))
  }
  lines.push('END:VEVENT')
 }
 lines.push('END:VCALENDAR','');
 const encoder=new TextEncoder();
 return lines.map(line=>{let out='',len=0;for(const ch of line){let size=encoder.encode(ch).length;if(len+size>75){out+='\r\n ';len=1}len+=size;out+=ch}return out}).join('\r\n')
}
function share(id){
 const one=id?find(id):null;if(one&&privateItem(one))return;
 const group=view==='sacrament'?'sacrament':filter;
 const choices={all:'All organizations',...Object.fromEntries(visibleCats.map(k=>[k,label(k)]))};
 modal('Share schedule',(one?'':'<div class="timefields even">'+field('from','From',month,'date',true)+field('to','Through',shift(nextMonth(month,1),-1),'date',true)+'</div>'+select('org','Include',choices,group))+
 '<label class="field"><span id="previewLabel">Preview</span><textarea id="preview" rows="'+(one?5:8)+'" readonly></textarea></label>'+
 note('lock-keyhole','Clerk records and meeting assignments are excluded. To include a note, select it in Share by QR.')+
 '<button id="sendQR" class="btn primary fullbutton">'+ic('qr-code')+'Share by QR</button><div class="formfoot sharing"><button id="ics" class="btn">'+ic('download',16)+'Calendar file</button><button id="copy" class="btn '+((phone||navigator.share)?'':'primary')+'">'+ic('copy',16)+'Copy text</button>'+((phone||navigator.share)?'<button class="btn primary" id="send">'+ic('share-2',16)+'Share</button>':'')+'</div>');
 let items=[],text='';
 function update(){
  const from=one?.date||$('[name=from]').value,to=one?.date||$('[name=to]').value,org=one?cat(one):$('[name=org]').value;
  const valid=from&&to&&from<=to;
  items=valid?events.filter(e=>!privateItem(e)&&(!one||e.id===one.id)&&e.date>=from&&e.date<=to&&(org==='all'||cat(e)===org)):[];
  text=items.length?'Ward 6 · '+(org==='all'?'Activity Calendar':label(org))+'\n\n'+items.map(e=>nameOf(e)+(org==='all'&&e.type==='activity'?' ('+label(cat(e))+')':'')+'\n'+weekday(e.date)+', '+full(e.date)+' · '+time(e.time)+'\n'+e.place).join('\n\n'):valid?'No shareable events for these dates.':'Select a valid date range.';
  $('#previewLabel').textContent='Preview · '+items.length+' event'+(items.length===1?'':'s');$('#preview').value=text;
  dialog.querySelectorAll('.sharing button,#sendQR').forEach(b=>b.disabled=!items.length)
 }
 dialog.querySelectorAll('input,select').forEach(el=>el.oninput=update);update();
 $('#sendQR').onclick=()=>chooseQR(items);
 $('#ics').onclick=()=>{download(calendarFile(items),'Ward-6-Schedule.ics');$('#ics').textContent='Saved .ics'};
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(text);$('#copy').textContent='Copied!'}
  catch{$('#preview').select();$('#copy').textContent=document.execCommand('copy')?'Copied!':'Select and copy'}
 };
 if($('#send'))$('#send').onclick=async()=>{try{if(phone){phone.share(text);return}await navigator.share({title:'Ward 6 Calendar',text})}catch(err){if(err.name!=='AbortError')$('#send').textContent='Use Copy text'}}
}
function refreshDate(){
 const now=iso(new Date());
 if(now===today&&minute!==new Date().getMinutes()&&!dialog.open){minute=new Date().getMinutes();$('aside').innerHTML=sidebar()}
 if(now!==today){
  if(selected===today){selected=now;month=first(now)}
  today=now;render();
  if(dialog.open&&$('#dialogTitle').textContent==='Clerk reminders')showReminders()
 }
}
function navigate(target){
 view=target;filter='all';
 if(target==='calendar'||target==='sacrament'){month=first(today);selected=today}
 if(target==='calendar')mode='month';render();window.scrollTo(0,0)
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 const id=b.dataset.id,e=id?find(id):null;
 switch(b.dataset.act){
 case 'close':dialog.close();return;
 case 'nav':navigate(id);return;
 case 'home':navigate('calendar');return;
 case 'next':case 'prev':{
  let m=nextMonth(month,b.dataset.act==='next'?1:-1);
  if(m<'1900-01-01'||m>'2200-12-01')return;
  month=m;selected=month===first(today)?today:month;break
 }
 case 'today':{month=first(today);selected=today;filter='all';mode='month';break}
 case 'mode':mode=id;break;
 case 'filter':filter=id===filter?'all':id;break;
 case 'jump':jump();return;
 case 'day':{
  selected=id;month=first(id);render();
  if(!matchMedia('(max-width: 760px)').matches)modal(full(id),dayBody(id));
  return
 }
 case 'newdate':editor('',id,groups.includes(filter)?'activity':filter==='sacrament'?'sacrament':undefined);return;
 case 'new':editor('',view==='calendar'?selected:today,view==='calendar'&&filter==='sacrament'?'sacrament':undefined);return;
 case 'edit':editor(id);return;
 case 'detail':details(id);return;
 case 'share':share(id);return;
 case 'alerts':showReminders();return;
 case 'profile':profile();return;
 case 'clock':clockSettings();return;
 case 'permission':phone.permission(id);return;
 case 'transfer':transfer();return;
 case 'scan':scanQR();return;
 case 'upcoming':modal('Upcoming events',agenda(upcomingOnly()));return;
 case 'toggle':e.done=!e.done;e.sample=false;dialog.close();save();notify(e.done?'Reminder completed':'Reminder reopened');return;
 case 'alarm':download(calendarFile([e],true),'Ward-6-Reminder.ics');b.textContent='Import the .ics file in your calendar';return;
 case 'remove':modal('Delete this record?','<p>'+esc(e.member||nameOf(e))+' · '+full(e.date)+'</p><p>This cannot be undone.</p><div class="formfoot">'+button('detail',id,'Cancel')+button('delete',id,'Delete','trash-2','red')+'</div>');return;
 case 'delete':events=events.filter(o=>o.id!==id);dialog.close();save();notify('Record deleted');return;
 case 'clear':modal('Clear sample data?','<p>Your own entries and edits will stay. The original examples will be removed.</p><div class="formfoot">'+button('profile','','Cancel')+button('clearnow','','Clear samples','trash-2','red')+'</div>');return;
 case 'clearnow':events=events.filter(o=>!o.sample);dialog.close();save();notify('Sample records cleared');return;
 case 'restore':events=events.concat(seed());dialog.close();save();notify('Sample records added');return;
 }
 render()
});
dialog.addEventListener('click',ev=>{if(ev.target===dialog){const rect=dialog.getBoundingClientRect();if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)dialog.close()}});
window.addEventListener('storage',ev=>{if(ev.key===key&&ev.newValue){events=JSON.parse(ev.newValue);dialog.close();render();notify('Updated from another tab')}});
setInterval(refreshDate,30000);
document.addEventListener('visibilitychange',refreshDate);
syncClock();
render();
