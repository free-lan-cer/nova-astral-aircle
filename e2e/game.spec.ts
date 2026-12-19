import {test,expect} from '@playwright/test';
test('WASD and arrow keys turn the mage and fire along all eight headings',async({page},testInfo)=>{
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');
 await page.locator('#start').click();
 const headings=[
   ['d'],['ArrowDown','ArrowRight'],['s'],['ArrowLeft','ArrowDown'],
   ['a'],['ArrowUp','ArrowLeft'],['w'],['w','d']
 ];
 for(const [index,keys] of headings.entries()){
   for(const key of keys)await page.keyboard.down(key);
   try{
     await page.waitForFunction(i=>{
       const {player,shots,pose}=(window as any).__NOVA_HARNESS__.snapshot();
       const angle=i*Math.PI/4;
       return pose.sheet==='lyra-run'&&pose.mirrored===(i>=3&&i<=5)&&
         player.steering&&player.facing===i&&shots.some(({vx,vy}:{vx:number;vy:number})=>
         Math.cos(angle)*vx+Math.sin(angle)*vy>Math.hypot(vx,vy)*.999);
     },index,{timeout:5000});
     const frame=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().pose.frame);
     await page.waitForFunction(previous=>(window as any).__NOVA_HARNESS__.snapshot().pose.frame!==previous,frame,{timeout:3000});
     await page.locator('#arena').screenshot({path:testInfo.outputPath('heading-'+index+'.png')});
   }finally{
     for(const key of keys)await page.keyboard.up(key);
   }
 }
 await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().pose.sheet)).toBe('lyra');
 expect(errors).toEqual([]);
});

test('campaign, movement, passive, evolution, pause and retry',async({page},testInfo)=>{
 test.setTimeout(60000);
 const capture=async(name:string)=>page.locator('.shell').screenshot({path:testInfo.outputPath(name+'.png')});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');await expect(page.getByRole('button',{name:'전투 시작'})).toBeEnabled();
 await expect(page.locator('.journey li')).toHaveCount(10);
 await capture('title');
 await page.getByRole('button',{name:'전투 시작'}).click();await expect(page.locator('#title')).toBeHidden();
 const music=page.locator('#battle-music');
 await expect(music).not.toHaveAttribute('src',/.+/);
 await page.locator('#sound').click();
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 await music.evaluate((a:HTMLAudioElement)=>{a.currentTime=a.duration-.1});
 await expect(music).toHaveAttribute('src',/garden-2\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 await page.locator('#sound').click();
 expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
 await page.locator('#sound').click();
 const start=await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot());
 const x=start.player.x;
 await expect(page.locator('#stage-name')).toContainText('별의 성소');
 await capture('arena');
 await page.keyboard.down('d');
 try {await expect.poll(()=>page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().player.x),{timeout:6000}).toBeGreaterThan(x+10)} finally {await page.keyboard.up('d')}
 expect(await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().camera.x)).toBeGreaterThan(start.camera.x);
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.grantXP(20));await expect(page.locator('#upgrade')).toBeVisible();await expect(page.locator('.choice')).toHaveCount(3);
 await capture('upgrade');
 await page.locator('.choice').filter({hasText:'패시브'}).click();
 await expect(page.locator('#passives .passive')).toHaveCount(1);
 await expect(page.locator('#spells .empty-slot')).toHaveCount(4);
 await expect(page.locator('#level')).toHaveText('LV. 2');
 await expect(page.locator('#awaken')).toBeDisabled();
 // Grant one level at a time, advancing the combat clock past the choice cooldown.
 for(let lv=2;lv<8;lv++){
   await page.evaluate(level=>{
     const api=(window as any).__NOVA_HARNESS__;
     api.setTime(level*8);
     api.grantXP(api.snapshot().xpNeed);
   },lv);
   await page.locator('.choice').first().click();
 }
 await expect(page.locator('#awaken')).toBeEnabled();
 await page.keyboard.press('q');await expect(page.locator('#awaken')).toBeDisabled();
 await page.keyboard.press('Escape');await expect(page.locator('#pause-panel')).toBeVisible();await capture('pause');expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);await page.getByRole('button',{name:'계속하기',exact:true}).last().click();await expect(page.locator('#pause-panel')).toBeHidden();
 for(let lv=8;lv<=22;lv++){
   await page.evaluate(level=>{
     const api=(window as any).__NOVA_HARNESS__;
     api.setTime(level*8);
     api.grantXP(api.snapshot().xpNeed);
   },lv);
   const evolution=page.locator('.choice.evolution');
   if(await evolution.count()){
     await capture('evolution');
     await evolution.click();
     break;
   }
   await page.locator('.choice').first().click();
 }
 await expect(page.locator('.spell.evolved')).toHaveCount(1);
 await expect(page.locator('#spells > *')).toHaveCount(5);
 for(let stage=0;stage<10;stage++){
   await expect(page.locator('#stage-number')).toContainText('STAGE '+(stage+1));
   await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(200));
   await expect(page.locator('#boss-meter')).toBeVisible();
   await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.playbackRate)).toBeGreaterThan(1);
   await capture('stage'+(stage+1));
   await page.evaluate(()=>{
     const api=(window as any).__NOVA_HARNESS__;
     api.defeatBoss();
   });
 }
 await expect(page.locator('#result-title')).toHaveText('모든 스테이지 클리어');
 await capture('result');
 expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
 await page.locator('#retry').click();
 await expect(page.locator('#level')).toHaveText('LV. 1');
 await expect(page.locator('#boss-meter')).toBeHidden();
 await expect(page.locator('#stage-name')).toHaveText('별의 성소');
 await expect(page.locator('.passive')).toHaveCount(0);
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(240));
 await expect(page.locator('#result-info')).toContainText('시간 내 보스 격파 실패');
 expect(errors).toEqual([]);
});
