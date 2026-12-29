const {chromium}=require('playwright-core'),assert=require('assert/strict'),fs=require('fs'),path=require('path');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
let errors=[];
async function page(phone=false){
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(4800);
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
 if(phone)await p.addInitScript(()=>{window.WardAndroid={enable:()=>{},test:()=>true,sync:s=>window.scheduled=JSON.parse(s),status:()=>JSON.stringify({enabled:true,notify:true,screen:true,exact:true})}});
 await p.goto('http://127.0.0.1:5148/');await p.evaluate(()=>document.fonts.ready);
 return p;
}
let a=await page(),b=await page(true);
const rows=async p=>p.evaluate(()=>JSON.parse(localStorage.getItem('clerkcalendar.ward6.v1')));
async function add(p,title,org='eq',start='12:00'){
 await p.click('.actions [data-act=new]');await p.fill('[name=title]',title);await p.fill('[name=place]','Ward Hall');await p.selectOption('[name=org]',org);await p.fill('[name=time]',start);
 await p.fill('[name=notes]','Explicitly shared note & café');await p.click('#entry [type=submit]');
}
const dataImages=async(p)=>{
 let list=[];
 do{
  let data=await p.locator('#qrOutput').evaluate(el=>el.toDataURL().split(',')[1]);list.push({name:'scan.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')});
  if(await p.locator('#qrNext').isDisabled())break;
  await p.click('#qrNext');
 }while(list.length<33);return list;
}
async function scan(p,images){
 await p.click('[data-act=scan]');
 for(const img of images){await p.setInputFiles('#qrImage',img);await p.waitForTimeout(450)}
 await p.locator('#acceptFile').waitFor();
}
await b.click('[data-act=clock]');await b.click('#testClock');assert((await b.locator('#clockNotice').innerText()).includes('10 seconds'));await b.keyboard.press('Escape');
await a.screenshot({path:__dirname+'/transfer-main.png'});
await add(a,'EQ Meetup');await add(a,'EQ Meetup');
assert((await a.locator('#entry').innerText()).includes('Duplicate schedule'));await a.keyboard.press('Escape');
await a.click('[data-act=share]');await a.selectOption('select[name=org]','eq');await a.click('#sendQR');
await a.check('.sendNote');await a.fill('#extraNote','Please arrive early.');await a.click('#buildQR');
await a.screenshot({path:__dirname+'/transfer-qr.png'});
let images=await dataImages(a);
await scan(b,images);await b.screenshot({path:__dirname+'/transfer-check.png'});
await b.click('#acceptFile');let r=(await rows(b)).find(x=>x.title==='EQ Meetup');
assert.equal(r.sharedNote,'Explicitly shared note & café\nPlease arrive early.');
assert(!(await rows(b)).some(x=>x.member==='Explicitly shared note & café'));
assert((await b.evaluate(()=>window.scheduled)).some(x=>x.title==='EQ Meetup'));
await scan(b,images);await b.click('#acceptFile');assert.equal((await rows(b)).filter(x=>x.title==='EQ Meetup').length,1);
console.log('Single code transfer, note, no duplicate and native bridge passed');
await a.keyboard.press('Escape');
// Generate the larger batch inside the test instead of relying on startup examples.
for(let n=0;n<20;n++)await add(a,'Activity '+n,'youth',String(n+1).padStart(2,'0')+':00');
await a.click('[data-act=share]');let pending=a.waitForEvent('download');await a.click('#ics');const ics=await (await pending).path();
await a.click('#sendQR');await a.click('#buildQR');const multi=await dataImages(a);assert(multi.length>1);console.log('QR pages',multi.length);
await scan(b,multi);await b.click('#acceptFile');
assert.equal((await rows(b)).filter(x=>x.title==='EQ Meetup').length,1);
await b.click('[data-act=scan]');await b.click('[data-act=transfer]');await b.setInputFiles('#importFile',ics);await b.click('#acceptFile');
assert.equal((await rows(b)).filter(x=>x.title==='EQ Meetup').length,1);
console.log('Multi-page camera image decoding and ICS transfer passed');
await b.click('nav [data-id=calling]');await b.click('[data-act=new]');await b.fill('[name=member]','Test Person');await b.fill('[name=role]','A');await b.click('#entry [type=submit]');
assert(!(JSON.stringify(await b.evaluate(()=>window.scheduled))).includes('Test Person'));
await b.click('[data-act=new]');await b.fill('[name=member]','Test Person');await b.fill('[name=role]','New role');
assert((await b.locator('#entry').innerText()).includes('Same member'));
assert.deepEqual(errors,[]);console.log('Private alarm and same-member conflict passed')
}finally{await browser.close()}})()
