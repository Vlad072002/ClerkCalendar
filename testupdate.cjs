const {chromium}=require('playwright-core'),assert=require('assert/strict'),fs=require('fs'),path=require('path');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
const page=await browser.newPage({viewport:{width:1366,height:880},deviceScaleFactor:1});let errors=[];page.on('pageerror',e=>{errors.push(String(e));console.log(e)});page.setDefaultTimeout(3500);
const $=s=>page.locator(s).first(),click=s=>$(s).click(),act=(a)=>click('[data-act="'+a+'"]'),field=k=>$('[name="'+k+'"]'),set=(k,v)=>field(k).fill(v),select=(k,v)=>field(k).selectOption(v),close=()=>act('close'),save=()=>click('#entry [type=submit]'),nav=(n)=>click('nav [data-id="'+n+'"]'),snap=async n=>page.screenshot({path:__dirname+'/v2'+n+'.png'});
const file=async(s)=>{let promise=page.waitForEvent('download');await click(s);const d=await promise;return fs.readFileSync(await d.path(),'utf-8')};
const records=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("clerkcalendar.ward6.v1")));
const lookup=async name=>(await records()).find(e=>e.member===name);
const get=async(name)=>{await $('#search').fill(name);await click('#rows .row')};
const progress=()=>click('#progress [type=submit]');
await page.goto('http://127.0.0.1:5148/');await page.evaluate(()=>document.fonts.ready);
await nav('calling');await act('new');await set('member','Test Name');await set('role','Music Leader');await field('called').check();await save();
assert.equal((await lookup('Test Name')).called,true);assert.equal((await lookup('Test Name')).done,false);await snap('callings');await get('Test Name');
await field('setApart').check();await progress();assert(await $('#progress').isVisible());await set('performedBy','  ');await progress();assert(await $('#progress').isVisible());await set('performedBy','Test Elder');await snap('progress');await progress();await page.reload();
const saved=await lookup('Test Name');assert(saved.setApart&&saved.done&&saved.performedBy==='Test Elder'&&saved.setApartDate);
await nav('calling');await get('Test Elder');await field('setApart').uncheck();await progress();assert(!(await lookup('Test Name')).done);
await act('new');await set('member','Member Already Called');await set('role','Ward Clerk');await field('setApart').check();assert(await field('called').isChecked());await set('performedBy','Clerk Tester');await save();assert((await lookup('Member Already Called')).done);
console.log("Both calling checklists passed. Required names, reminders and reopening passed.");
await nav('ordinance');await act('new');await set('member','Test Private');await set('ordinance','New Private Ordinance');await set('place','Private Venue');await save();
assert(!(await lookup('Test Private')).done);await get('New Private');await field('performed').check();await set('performedBy','Private Name');await progress();assert((await lookup('Test Private')).done);await get('Private Name');await act('edit');await set('ordinance','Custom Private Rite');await save();assert.equal((await lookup('Test Private')).ordinance,'Custom Private Rite');
console.log('Ordinance add, edit, complete and search passed.');
await nav('audit');await act('new');await set('member','Test Audit');await click('.suggest');await $('.itemvalue').fill('Example Contact');await $('.audititem input[type=checkbox]').check();
await click('#addfield');await page.locator('.itemname').nth(1).fill('Private Information');await click('#auditSave');
assert.equal((await lookup('Test Audit')).items.length,2);await snap('audit');await page.reload();await nav('audit');await get('Private Information');await snap('auditform');assert.equal(await $('.itemvalue').inputValue(),'Example Contact');await page.locator('.audititem input[type=checkbox]').nth(1).check();await click('#auditSave');assert.equal((await lookup('Test Audit')).done,true);
await $('#status').selectOption('done');assert((await $('#rows').textContent()).includes('Test Audit'));await get('Test Audit');await click('.auditline button');await click('#auditSave');assert.equal((await lookup('Test Audit')).items.length,1);
console.log('Audit custom fields, check, progress, removal and persistence passed.');
await nav('calendar');await click('.filters [data-id="eq"]');await act('new');assert.equal(await field('org').inputValue(),'eq');await set('title','Sample EQ Service');await set('place','Hall');await save();
await act('share');let text=await $('#preview').inputValue();let ics=await file('#ics');
for(let content of [ics,text]){assert(content.includes('Sample EQ Service'));assert(!/Test Private|Private Information|Example Contact|Test Audit|Test Elder|Private Venue|Private Name|Custom Private|Member Already|Test Name|Clerk Tester/.test(content))}
await select('org','eq');assert((await $('#preview').inputValue()).includes('Sample EQ Service')&&!/Sacrament/.test(await $('#preview').inputValue()));await close();
console.log('EQ and protected exports passed.');
await page.setViewportSize({width:390,height:844});await nav('audit');await snap('mobile');await get('Test Audit');await snap('mobileform');await act('remove');await act('delete');assert(!(await lookup('Test Audit')));
await nav('calling');await get('Test Name');await field('setApart').check();await set('performedBy','Mobile Test');await snap('mobilecalling');await progress();assert.equal((await lookup('Test Name')).performedBy,'Mobile Test');
for(let w of [320,360,375,390,540,610,761,985,1001,1080,1130,1325,1440]){
 await page.setViewportSize({width:w,height:810});
 await nav('calendar');
 let overflow=await page.evaluate(()=>document.body.scrollWidth>innerWidth||document.querySelector('nav').getBoundingClientRect().right>innerWidth);
 if(overflow)console.log('check overflow',w);
}
assert.deepEqual(errors,[]);console.log('Mobile tests passed');
}finally{await browser.close()}})()

