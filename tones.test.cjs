const {chromium}=require('playwright-core'),assert=require('assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const useFile=f=>pathToFileURL(path.resolve(f)).href
;(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1366,height:900}})
 const errors=[]
 p.on('pageerror',e=>{console.error('ERROR',e);errors.push(e.message)})
 p.setDefaultTimeout(15000)

 await p.goto(useFile('docs/index.html'));await p.click('.soundShortcut')

 const play=async()=>p.waitForFunction(()=>document.querySelector('audio').currentTime>.04&&!document.querySelector('audio').paused)
 assert.equal(await p.locator('.tRow').count(),9)
 for(const k of ['general','sacrament','calling','baptism','relief','youth','eq','fhe','chime']){
  await p.click('[data-tone="'+k+'"]');await play()
  const len=await p.evaluate(()=>document.querySelector('audio').duration)
  assert(len>=(k==='chime'?3.9:21)&&len<(k==='chime'?4.2:24))
  await p.click('#playActive');assert(await p.evaluate(()=>document.querySelector('audio').paused))
 }
 await p.setViewportSize({width:390,height:844})
 await p.click('#playAll');await play();
 await p.evaluate(()=>{let a=document.querySelector('audio');a.currentTime=a.duration-.1})
 await p.waitForFunction(()=>document.querySelector('#nowTitle').innerText==='Sweet Hour of Prayer')
 await p.click('#playAll');assert(await p.evaluate(()=>document.querySelector('audio').paused))
 await p.click('#tSettings summary');await p.selectOption('#pickfhe','chime')
 await p.click('#saveRoutes')
 await p.reload();await p.click('.soundShortcut')
 await p.click('#tSettings summary');assert.equal(await p.inputValue('#pickfhe'),'chime')
 await p.setInputFiles('#tImport','tones/chime.mp3');await p.waitForSelector('#removeAudio')
 await p.click('[data-tone=custom]');await play()
 await p.click('#removeAudio')
 await p.waitForSelector('[data-tone=custom]',{state:'detached'})
 await p.click('.tReturn')

 await p.click('.tileAdd');assert.equal(await p.inputValue('[name=org]'),'fhe')
 assert.equal(await p.inputValue('[name=title]'),'Family Home Evening')
 await p.fill('[name=place]','Test Hall')
 await p.selectOption('[name=repeat]','4')
 await p.click('#entry [type=submit]')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('clerkcalendar.ward6.v1')).length),4)
 await p.click('.tileAdd');await p.fill('[name=place]','Test Hall')
 assert.match(await p.locator('#entry').innerText(),/Duplicate schedule/)
 await p.keyboard.press('Escape')
 await p.click('.filters [data-id=fhe]')
 assert.equal(await p.locator('.filters [data-id=fhe]').getAttribute('aria-pressed'),'true')
 await p.setViewportSize({width:1366,height:880});
 console.log('All nine previews, play-all transitions, pause, custom MP3 import / playback / removal, preference persistence, weekly FHE, filters and duplicate detection passed.')
 const q=await browser.newPage()
 q.on('pageerror',e=>{console.error('ERROR',e);errors.push(e.message)})
 await q.addInitScript(()=>{window.WardAndroid={sync:s=>window.scheduled=JSON.parse(s),status:()=>JSON.stringify({enabled:true,notify:true,screen:true,exact:true})}})
 await q.goto(useFile('docs/index.html'))
 assert.deepEqual(await q.evaluate(()=>window.scheduled),[])
 await q.click('.tileAdd');await q.fill('[name=place]','Test Hall');await q.click('#entry [type=submit]')
 assert.equal(await q.evaluate(()=>window.scheduled[0].tone),'fhe')
 const routing=await q.evaluate(()=>['calling','baptism','ordinance','sacrament','rs','youth','ysa','yw','eq','ward','fhe'].map((k,i)=>toneFor(i<4?{type:k}:{type:'activity',org:k})))
 assert.deepEqual(routing,['calling','baptism','general','sacrament','relief','youth','youth','youth','eq','general','fhe'])
 await q.click('.soundShortcut');await q.click('#tSettings summary');await q.selectOption('#pickfhe','chime');await q.click('#saveRoutes')
 assert.equal(await q.evaluate(()=>window.scheduled[0].tone),'chime')
 assert.deepEqual(errors,[])
 console.log('All group alarm identifiers passed, including user override on existing scheduled items.')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
