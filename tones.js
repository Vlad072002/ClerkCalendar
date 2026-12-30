const sounds={
 general:['I Need Thee Every Hour','General reminders','Piano','bell','ward'],
 sacrament:['Sweet Hour of Prayer','Sacrament','Piano','book-open','sacrament'],
 calling:['Called to Serve','Callings','Piano','user-round-check','calling'],
 baptism:['Still Waters','Baptism','Original','droplets','baptism'],
 relief:['Kind Hands','Relief Society','Original','users','rs'],
 youth:['Bright Steps','Youth & YSA','Original','users','youth'],
 eq:['The Spirit of God','Elders Quorum','Piano','users','eq'],
 fhe:['Home Together','Family Home Evening','Original','house-heart','fhe'],
 chime:['Morning Bell','Short chime','Original','bell-ring','ordinance']
};
const soundKey=key+'.sounds';
const assignments={general:'General · Ward 6 & ordinances',sacrament:'Sacrament',calling:'Callings',baptism:'Baptism',relief:'Relief Society',youth:'Youth, Young Women & YSA',eq:'Elders Quorum',fhe:'Family Home Evening'};
let choices={},customInfo=null,releasePlayer=()=>{};
try{
 const stored=JSON.parse(localStorage.getItem(soundKey)||'{}');
 choices=stored.choices||{};
 if(stored.custom?.name&&stored.custom.sec>0)customInfo=stored.custom;
}catch{}
function toneChoice(group){
 const pick=choices[group];
 return (Object.prototype.hasOwnProperty.call(sounds,pick)||(pick==='custom'&&customInfo))?pick:group;
}
function toneFor(e){
 const name=cat(e),group=({rs:'relief',yw:'youth',ysa:'youth'})[name]||name;
 return toneChoice(Object.prototype.hasOwnProperty.call(assignments,group)?group:'general');
}
function quickTiles(){
 const next=events.filter(e=>cat(e)==='fhe'&&new Date(e.date+'T'+e.time)>=new Date()).sort(cmp)[0];
 return `<section class="panel shortcuts">
 <div class="shortcut"><button class="shortcutBody" data-act="${next?'detail':'fhe'}" data-id="${next?.id||''}"><span class="tileHome">${ic('house-heart',21)}</span><span><b>Family Home Evening</b><small>${next?md(next.date)+' · '+time(next.time):'Schedule FHE · '+md(selected)}</small></span></button>
 <button class="tileAdd" data-act="fhe" title="Add FHE" aria-label="Add FHE">${ic('plus',18)}</button></div>
 <button class="shortcutBody soundShortcut" data-act="sounds"><span class="tileSound">${ic('headphones',20)}</span><span><b>Alarm sounds</b><small>Listen &amp; choose ringtones</small></span>${ic('chevron-right',17)}</button></section>`
}
function stopTones(){releasePlayer();releasePlayer=()=>{}}
dialog.addEventListener('close',()=>{if(!dialog.open)stopTones()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)dialog.querySelector('#soundAudio')?.pause()});
async function customData(value){
 if(phone?.readTone){
   if(value===undefined)return phone.readTone('custom');
   if(!phone.writeTone(value))throw Error('Could not store your ringtone.');
   return;
 }
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(soundKey,1);
  open.onerror=()=>reject(Error('Allow local storage first.'));
  open.onupgradeneeded=()=>open.result.createObjectStore('file');
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('file',value===undefined?'readonly':'readwrite'),store=tx.objectStore('file');
   const req=value===undefined?store.get(1):value?store.put(value,1):store.delete(1);
   tx.oncomplete=()=>{db.close();resolve(req.result)};
   tx.onabort=()=>{db.close();reject(Error('Could not save this audio.'))};
  }
 })
}
function soundPanel(){
 const isReview=key.includes('review');
 const extras=customInfo?{custom:[customInfo.name,'My audio','Local file','music-2','ward']}:{};
 const library={...sounds,...extras},ids=Object.keys(library);
 const duration=id=>id==='custom'?customInfo.sec:meter[id].sec;
 const mmss=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60));
 const options=(group)=>ids.map(k=>option(k,library[k][0],toneChoice(group))).join('');
 const rows=ids.map((id,i)=>{
  const [title,group,kind,icon,category]=library[id];
  return `<button type="button" class="tRow" data-tone="${id}" style="${tint(category)}" aria-label="Play ${esc(title)}">
  <span class="tIcon">${ic(icon,19)}</span><span class="tCaption"><b>${esc(title)}</b><small>${group} · ${kind}</small></span><span class="tLength">${mmss(duration(id))}</span><span class="tPlay">${ic('play',15)}</span></button>`
 }).join('');
 const routing=Object.entries(assignments).map(([id,title])=>`<div class="tRoute"><label for="pick${id}">${esc(title)}</label><div><select data-route="${id}" id="pick${id}">${options(id)}</select><button class="icon" data-listen="${id}" aria-label="Listen to ${esc(title)}">${ic('play',17)}</button></div></div>`).join('');
 modal(isReview?'ClerkCalendar':'Alarm sounds',`
  <div class="tHero"><div class="tKicker">${ic('headphones',16)} ${isReview?'SOUND PREVIEW':'ALARM PREVIEW'}</div>
   <h3 id="nowTitle"></h3><div id="nowCaption"></div>
   <div class="tControls"><button class="tMain" id="playActive" aria-label="Play">${ic('play',21)}</button><button class="tNext" id="nextTone" aria-label="Next sound">${ic('skip-forward',18)}</button>
   <div class="tWave"><div id="waveBars" aria-hidden="true"></div><input id="tSeek" type="range" aria-label="Playback position" min="0" max="1000" value="0"></div>
   <span id="tElapsed"></span></div>
  </div>
  <div class="tToolbar"><h3>${ids.length} sounds</h3><button id="playAll" class="link">${ic('play',14)}Play all</button></div>
  <audio id="soundAudio" preload="none"></audio>
  <div class="tList">${rows}</div><div role="status" id="soundStatus"></div>
  <details class="tSettings" id="tSettings"><summary>${ic('settings-2',19)}Choose sounds by activity ${ic('chevron-down',16)}</summary>
   <p>${phone?'These choices apply to audible alarms. Banner-only reminders stay silent.':'Try your choices here. They stay in this browser. Only the Android app can ring in the background.'}</p>
   <div class="tRoutes">${routing}</div>
   <div class="tLocal"><h4>My audio</h4><p>${customInfo?esc(customInfo.name)+' · Replacing this file updates every activity using it.':'Add one audio file from this device. It stays private.'} Up to 3 MB and 60 seconds.</p>
   <button id="chooseLocal" class="btn">${ic('music-2',16)}${customInfo?'Replace audio':'Choose audio'}</button>
   ${customInfo?'<button class="btn" id="removeAudio">Remove</button>':''}
   <input id="tImport" type="file" accept="audio/*" hidden><div id="tMessage" aria-live="polite"></div></div>
   <div class="tActions"><button class="link" id="defaults">Restore defaults</button><button id="saveRoutes" class="btn primary">Save choices</button></div>
  </details>
  <details class="tCredits"><summary>Music credits</summary>
   <p>Piano excerpts rendered for ClerkCalendar with the FreePats Upright Piano KW instrument from these historical scores.</p>
   <ul><li>I Need Thee Every Hour · Waves of Glory (1905), no. 171</li><li>Sweet Hour of Prayer · Hallowed Hymns New and Old (1908), no. 154</li><li>Called to Serve · Primary Song Book (1920), no. 116</li><li>The Spirit of God · Relief Society Song Book (1919), no. 38</li></ul>
   <p>Original instrumentals made with Sound include Still Waters, Kind Hands, Bright Steps, Home Together and Morning Bell.</p>
  </details>
  <button class="btn tReturn" data-act="close">${ic('calendar-days',17)}${isReview?'Try the FHE tile':'Done'}</button>`,'toneDialog');
 if(isReview){$('.toneDialog .dhead h2').insertAdjacentHTML('afterbegin',logo);$('.toneDialog .dhead .icon').setAttribute('title','Open calendar')}
 if(isReview) $('.tReturn').onclick=()=>requestAnimationFrame(()=>$('.shortcuts')?.scrollIntoView({block:'center'}));
 const p=$('#soundAudio'),q=$('#tSeek'),catalog=[...dialog.querySelectorAll('.tRow')];
 let active='general',sequence=false,lastRequest=0,disposed=false;
 const status=msg=>{$('#soundStatus').textContent=msg};
 const playAllUI=()=>$('#playAll').innerHTML=ic(sequence?'pause':'play',14)+(sequence?'Stop all':'Play all');
 function controls(){
   if(disposed)return;
   const playing=!p.paused&&!p.ended;
   $('#playActive').innerHTML=ic(playing?'pause':'play',21);
   $('#playActive').setAttribute('aria-label',playing?'Pause':'Play');
   catalog.forEach((r,i)=>{
     let selected=ids[i]===active,paused=!(selected&&playing);
     r.toggleAttribute('data-current',selected);
     r.querySelector('.tPlay').innerHTML=ic(paused?'play':'pause',15);
     r.setAttribute('aria-label',(paused?'Play ':'Pause ')+library[ids[i]][0]);
   })
   playAllUI();
 }
 function wave(){
   if(disposed)return;
   const d=Number.isFinite(p.duration)&&p.duration?p.duration:duration(active);
   q.value=p.currentTime/d*1000||0;
   const bars=$('#waveBars').children;
   for(let i=0;i<bars.length;i++)bars[i].style.backgroundColor=(i<q.value*bars.length/1000)?'#6544d4':'';
   $('#tElapsed').textContent=mmss(p.currentTime)+' / '+mmss(duration(active));
 }
 function now(){
   $('#nowTitle').textContent=library[active][0];
   $('#nowCaption').textContent=library[active][1]+' · '+library[active][2];
   const bars=meter[active]?.bars||Array(70).fill(34);
   $('#waveBars').innerHTML=bars.map(h=>'<i style="height:'+Math.max(12,h)+'%"></i>').join('');
   wave();controls();
 }
 async function listen(id,all=false,restart=false){
  const rev=++lastRequest;
  status('');sequence=all;
  const same=active===id&&p.hasAttribute('src')&&!p.error;
  if(!restart&&same&&!p.paused){p.pause();controls();return}
  try{
   if(!same){
    p.pause();p.removeAttribute('src');p.load();
    active=id;now();
    const src=id==='custom'?await customData():soundFiles[id]||phone?.readTone?.(id);
    if(disposed||rev!==lastRequest)return;
    if(!src)throw Error();
    p.src=src;
   }
   if(restart||p.ended)p.currentTime=0;
   await p.play();
   if(!disposed&&rev===lastRequest)controls()
  }catch{
   if(disposed||rev!==lastRequest)return;
   sequence=false;controls();status('Unable to play this sound. Try another file.');
  }
 }
 p.onplay=controls;p.onpause=controls;p.ontimeupdate=wave;
 p.onended=()=>{
  const next=ids[ids.indexOf(active)+1];
  if(sequence&&next)listen(next,true,true);else{sequence=false;controls()}
 };
 q.oninput=()=>{if(p.duration)p.currentTime=q.value*p.duration/1000;else wave()};
 $('#playActive').onclick=()=>listen(active);
 $('#nextTone').onclick=()=>listen(ids[(ids.indexOf(active)+1)%ids.length],sequence,true);
 $('#playAll').onclick=()=>{if(sequence){sequence=false;++lastRequest;p.pause();controls()}else listen(ids[0],true,true)};
 catalog.forEach(r=>r.onclick=()=>listen(r.dataset.tone));
 const picks=[...dialog.querySelectorAll('[data-route]')];
 for(const btn of dialog.querySelectorAll('[data-listen]'))btn.onclick=()=>listen($('#pick'+btn.dataset.listen).value);
 $('#defaults').onclick=()=>{for(const s of picks)s.value=s.dataset.route;$('#tMessage').textContent='Save choices to apply defaults.'};
 function saveTones(info){
  const next=Object.fromEntries(picks.map(s=>[s.dataset.route,s.value==='custom'&&!info?s.dataset.route:s.value]));
  localStorage.setItem(soundKey,JSON.stringify({choices:next,custom:info}));
  choices=next;customInfo=info;syncClock();
 }
 $('#saveRoutes').onclick=()=>{
   try{saveTones(customInfo);$('#tMessage').textContent='Sound choices saved on this device.'}
   catch{$('#tMessage').textContent='Could not save. Check local storage.'}
 };
 $('#chooseLocal').onclick=()=>{p.pause();$('#tImport').click()};
 async function applyFile(value,info){
   await customData(value);
   saveTones(info);
   if(disposed)return;
   soundPanel();$('#tSettings').open=true;$('#tSettings').scrollIntoView({block:'start'});
   $('#tMessage').textContent=info?'Audio added. Select it above, then save your choices.':'Local sound removed.';
 }
 if(customInfo)$('#removeAudio').onclick=async()=>{
  try{await applyFile('',null)}catch{if(!disposed)$('#tMessage').textContent='Could not remove audio.'}
 };
 $('#tImport').onchange=async ev=>{
   const file=ev.target.files[0];if(!file)return;
   try{
    if(file.size>3*1024*1024||file.size===0||!/^audio\/[\w.+-]+$/.test(file.type))throw Error('Choose an audio file up to 3 MB.');
    const data=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(Error('Cannot open file.'));reader.readAsDataURL(file)});
    const seconds=await new Promise((ok,fail)=>{const check=new Audio();check.onloadedmetadata=()=>ok(check.duration);check.onerror=()=>fail(Error('Use a playable audio file.'));check.src=data});
    if(!Number.isFinite(seconds)||seconds<=0||seconds>60.15)throw Error('Choose a clip up to 60 seconds.');
    if(disposed)return;
    await applyFile(data,{name:file.name.slice(0,80),sec:Math.max(1,Math.round(seconds))});
   }catch(e){if(!disposed)$('#tMessage').textContent=e.message||'Could not save audio.'}
   ev.target.value='';
 };
 releasePlayer=()=>{disposed=true;++lastRequest;p.pause();p.removeAttribute('src');p.load()};
 now()
}
