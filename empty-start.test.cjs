const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=process.env.CALENDAR_TEST_URL||'http://127.0.0.1:5148/';
const storageKey='clerkcalendar.ward6.v1';

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
   window.WardAndroid={
    sync:json=>window.scheduled=JSON.parse(json),
    status:()=>JSON.stringify({enabled:true,notify:true,exact:true,screen:true,bannerOnly:window.bannerPreference!==false,banners:true}),
    bannerOnly:on=>window.bannerPreference=on,
    version:()=>'1.1.0',
    checkUpdate:()=>window.manualChecks=(window.manualChecks||0)+1
   };
  });
  const records=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  await page.goto(url);
  assert.deepEqual(await records(),[]);
  assert.deepEqual(await page.evaluate(()=>window.scheduled),[]);
  assert.equal(await page.locator('.chip,.rem,.soon,.counter,.mobile-dots i').count(),0);
  await page.click('[data-act=profile]');
  assert.equal(await page.locator('[data-act=restore]').count(),0);
  assert.match(await page.locator('dialog').innerText(),/Android v1\.1\.0/);
  await page.click('[data-act=update]');
  assert.equal(await page.evaluate(()=>window.manualChecks),1);
  await page.keyboard.press('Escape');
  await page.click('.clockstrip');
  assert(await page.isChecked('#bannerOnly'));
  await page.uncheck('#bannerOnly');
  assert.equal(await page.evaluate(()=>window.bannerPreference),false);
  await page.check('#bannerOnly');
  assert.equal(await page.evaluate(()=>window.bannerPreference),true);
  await page.keyboard.press('Escape');
  for(const section of ['sacrament','calling','baptism','ordinance','audit']){
   await page.click('nav [data-id="'+section+'"]');
   assert.equal(await page.locator('#rows .row').count(),0);
   assert.equal(await page.locator('#rows .empty').count(),1);
  }
  await page.reload();
  assert.deepEqual(await records(),[]);
  const scheduled={date:'2090-04-15',time:'10:00',duration:60,place:'Hall',notes:''};
  const oldSamples=['activity','sacrament','calling','baptism','audit','ordinance'].map(type=>({...scheduled,id:type+'-example',type,sample:true}));
  const own=[
   {...scheduled,id:'edited-item',type:'calling',member:'Member',role:'Music Leader',sample:false},
   {...scheduled,id:'created-item',type:'activity',org:'eq',title:'Service',notes:'Keep this'},
   {...scheduled,id:'imported-item',type:'activity',org:'ward',title:'Imported',sample:true,sharedNote:'Keep note',alarm:false},
   {...scheduled,id:'audit-item',type:'audit',member:'Member',sample:false,items:[{label:'Email',checked:false}]}
  ];
  await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[storageKey,[...oldSamples,...own]]);
  await page.reload();
  assert.deepEqual(await records(),own);
  assert.deepEqual(await page.evaluate(()=>window.scheduled.map(e=>e.id)),['edited-item','created-item']);
  await page.reload();
  assert.deepEqual(await records(),own);
  const noStorage=await browser.newPage();
  await noStorage.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}}));
  await noStorage.goto(url);
  assert.equal(await noStorage.locator('.warning').count(),1);
  assert.equal(await noStorage.locator('.chip,.rem,.soon,.counter').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Empty first launch and restart, all tabs, storage fallback and v1.0 upgrade passed.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
