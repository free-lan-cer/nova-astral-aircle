import {test,expect} from '@playwright/test';
test('held movement resumes after leveling and Space casts starstep',async({page})=>{
 await page.goto('/?harness=1');
 await page.locator('#start').click();
 await page.keyboard.down('d');
 await page.evaluate(()=>{
  const api=(window as any).__NOVA_HARNESS__;
  api.grantXP(api.snapshot().xpNeed);
 });
 await expect(page.locator('#upgrade')).toBeVisible();
 const before=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().player.x);
 await page.locator('.choice').first().click();
 await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().player.x)).toBeGreaterThan(before+5);
 await page.keyboard.up('d');
 await page.keyboard.press('Space');
 await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().evadeCooldown)).toBeGreaterThan(3);
});
test('WASD and arrow keys turn the mage and fire along all eight headings',async({page},testInfo)=>{
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');
 await page.locator('#start').click();
 // Keep the route clear so a golden crystal can't pause the directional test.
 await page.evaluate(()=>(window as any).__NOVA_HARNESS__.clearItems());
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
 await page.screenshot({path:testInfo.outputPath('title.png')});
 await page.locator('#guide-open').click();
 await expect(page.locator('#guide')).toBeVisible();
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'전투 시작'}).click();await expect(page.locator('#title')).toBeHidden();
 const music=page.locator('#battle-music');
 await expect(music).toHaveAttribute('src',/stage-01\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 await music.evaluate((a:HTMLAudioElement)=>{a.currentTime=a.duration-.1});
 await expect(music).toHaveAttribute('src',/stage-01\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeLessThan(2);
 await page.locator('.top [data-settings]').click();
 await expect(page.locator('#pause-panel')).toBeVisible();
 expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
 await page.locator('#bgm').fill('40');
 await page.locator('#sfx').fill('0');
 await page.locator('#settings form button').click();
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.volume)).toBeCloseTo(.092);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
 const start=await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot());
 const x=start.player.x;
 await expect(page.locator('#stage-name')).toContainText('별의 성소');
 await capture('arena');
 await page.keyboard.down('d');
 try {await expect.poll(()=>page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().player.x),{timeout:6000}).toBeGreaterThan(x+10)} finally {await page.keyboard.up('d')}
 expect(await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().camera.x)).toBeGreaterThan(start.camera.x);
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.grantXP((window as any).__NOVA_HARNESS__.snapshot().xpNeed));await expect(page.locator('#upgrade')).toBeVisible();await expect(page.locator('.choice')).toHaveCount(3);
 await capture('upgrade');
 await page.locator('.choice').filter({hasText:'패시브'}).click();
 expect(Object.keys(await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().passives))).toHaveLength(1);
 await expect(page.locator('#spells .empty-slot')).toHaveCount(5);
 await expect(page.locator('#level')).toHaveText('LV. 2');
 await expect(page.locator('#awaken')).toHaveCount(0);
 await expect(page.locator('#ultimate-list')).toHaveText('2스테이지 클리어 시 습득');
 await page.keyboard.press('q');
 expect(await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().cooldown)).toBe(0);
 // Grant one level at a time, staying within the pre-boss window.
 for(let lv=2;lv<8;lv++){
   await page.evaluate(level=>{
     const api=(window as any).__NOVA_HARNESS__;
     api.setTime(level*2);
     api.grantXP(api.snapshot().xpNeed);
   },lv);
   await page.locator('.choice').first().click();
 }
 await expect(page.locator('#awaken')).toHaveCount(0);
 await page.keyboard.press('Escape');await expect(page.locator('#pause-panel')).toBeVisible();await capture('pause');expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);await page.getByRole('button',{name:'계속하기',exact:true}).last().click();await expect(page.locator('#pause-panel')).toBeHidden();
 for(let lv=8;lv<=22;lv++){
   await page.evaluate(level=>{
     const api=(window as any).__NOVA_HARNESS__;
     api.setTime(level*2);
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
   if(stage===2){await page.evaluate(()=>(window as any).__NOVA_HARNESS__.grantSoul(450));await expect(page.locator('#ultimate-list .ready')).toHaveCount(1);await page.locator('#ultimate-list button').click()}
   // A previous boss's XP can open a real level-up on the first frame of this stage.
   await page.evaluate(()=>{
     const api=(window as any).__NOVA_HARNESS__;
     const state=api.snapshot();
     if(state.phase==='upgrade')api.choose(state.options[0]);
     api.setTime(60);
   });
   if(await page.locator('#upgrade').isVisible())await page.locator('.choice').first().click();
   await expect(page.locator('#boss-meter')).toBeVisible();
   await music.evaluate((audio:HTMLAudioElement)=>audio.onended?.(new Event('ended')));
   await expect(music).toHaveAttribute('src',/boss-battle\.mp3/);
   await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.playbackRate)).toBeGreaterThan(1);
   await capture('stage'+(stage+1));
   await page.evaluate(()=>{
     const api=(window as any).__NOVA_HARNESS__;
     api.defeatBoss();
     if(api.snapshot().phase==='upgrade')api.choose(api.snapshot().options[0]);
   });
   await expect(page.locator('#next-stage')).toBeVisible();
   await page.locator('#next-stage').click();
 }
 await expect(page.locator('#result-title')).toHaveText('모든 스테이지 클리어');
 await capture('result');
 expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
 await page.locator('#retry').click();
 await expect(page.locator('#ultimate-list')).toHaveText('2스테이지 클리어 시 습득');
 await expect(page.locator('#level')).toHaveText('LV. 1');
 await expect(page.locator('#boss-meter')).toBeHidden();
 await expect(page.locator('#stage-name')).toHaveText('별의 성소');
 expect(Object.keys(await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().passives))).toHaveLength(0);
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(180));
 await expect(page.locator('#result-info')).toContainText('시간 내 보스 격파 실패');
 expect(errors).toEqual([]);
});

test.describe('mobile',()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test('drag, simultaneous ultimate, level selection, rotation and settings',async({page},testInfo)=>{
   const errors:string[]=[];
   page.on('pageerror',e=>errors.push(String(e)));
   const capture=async(name:string)=>page.screenshot({path:testInfo.outputPath(name+'.png')});
   await page.goto('/?harness=1');
   await expect(page.locator('#start')).toBeEnabled();
   await capture('mobile-home');
   await page.locator('#start').tap();
   const snapshot=()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
   await expect.poll(async()=>{const [w,h]=(await snapshot()).viewport;return w/h}).toBeLessThan(.75);
   await expect(page.locator('#awaken')).toHaveCount(0);
   expect((await snapshot()).cooldown).toBe(0);
   await prepareReward(page);
   await expect(page.locator('#ultimate-list .ready')).toHaveCount(1);
   const client=await page.context().newCDPSession(page);
   const thumb={x:122,y:515,id:1};
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:76,y:572,id:1}]});
   await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[thumb]});
   await expect.poll(async()=>(await snapshot()).player.facing).toBe(7);
   const box=(await page.locator('#ultimate-list button').boundingBox())!;
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[thumb,{x:box.x+20,y:box.y+20,id:2}]});
   await expect(page.locator('#stick')).toBeVisible();
   await expect.poll(async()=>(await snapshot()).ultimate).toBe('void');
   expect((await snapshot()).player.steering).toBe(true);
   expect((await snapshot()).player.facing).toBe(7);
   await capture('mobile-ice');
   await expect(page.locator('#stick')).toBeVisible();
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await expect(page.locator('#stick')).toBeHidden();
   await expect.poll(async()=>(await snapshot()).player.steering).toBe(false);
   await page.evaluate(()=>{const a=(window as any).__NOVA_HARNESS__;a.setTime(30);a.grantXP(a.snapshot().xpNeed)});
   await capture('mobile-choice');
   await page.locator('.choice').first().tap();
   await page.setViewportSize({width:844,height:390});
   await expect.poll(async()=>{const [w,h]=(await snapshot()).viewport;return w/h}).toBeGreaterThan(2);
   await capture('wide');
   await page.locator('.top [data-settings]').tap();
   await page.locator('#sfx').fill('21');
   await page.locator('#bgm').fill('0');
   await page.locator('#settings form button').tap();
   await expect.poll(async()=>(await snapshot()).phase).toBe('playing');
   await page.reload();
   await page.locator('#title [data-settings]').tap();
   await expect(page.locator('#sfx')).toHaveValue('21');
   await expect(page.locator('#bgm')).toHaveValue('0');
   expect(errors).toEqual([]);
 });
});

test('six automatically learned ultimates can be selected and render in combat',async({page},testInfo)=>{
 test.setTimeout(60000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>localStorage.setItem('nova-easy-cleared','1'));
 await page.goto('/?harness=1');
 await expect(page.locator('#magic-open')).toHaveCount(0);
 for(const [index,id] of ['void','meteor','sun','storm','ice','blade'].entries()){
   await page.locator('[data-mode=normal]').click();
   await page.locator('#start').click();
   await prepareReward(page,(index+1)*2);
   await page.evaluate(()=>{
     const api=(window as any).__NOVA_HARNESS__;
     // Rendering fixtures stay alive so their kill XP cannot interrupt the spell preview.
     for(let i=0;i<8;i++)api.spawn('construct',200*Math.cos(i*.785),200*Math.sin(i*.785),100000);
     api.spawn('eclipse',260,40,100000);
   });
   await page.locator('[data-ultimate='+id+']').click();
   await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().ultimate)).toBe(id);
   await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().playingAudio)).toContain('ult-'+id);
   if(id==='blade'){
     await page.waitForFunction(()=>{
       const state=(window as any).__NOVA_HARNESS__.snapshot();
       return state.stageTime%.5>.23&&state.shots.some((s:{spell:string})=>s.spell==='blade');
     });
   }
   await page.locator('#arena').screenshot({path:testInfo.outputPath(id+'.png')});
   if(await page.locator('#upgrade').isVisible())await page.locator('.choice').first().click();
   await page.keyboard.press('Escape');
   await page.locator('#quit').click();
 }
 expect(errors).toEqual([]);
});

test('walking enemies, pickups, homing butterflies, permanent garden and chain lightning',async({page},testInfo)=>{
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');
 await page.locator('#start').click();
 const snapshot=()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
 const picks=(await snapshot()).items;
 expect(picks.length).toBe(0);await page.evaluate(()=>(window as any).__NOVA_HARNESS__.dropFixture());
 await page.evaluate(()=>{
   const api=(window as any).__NOVA_HARNESS__;
   api.spawn('construct',275,-78);api.spawn('wisp',-290,-136);api.spawn('eclipse',360,12);
 });
 await page.waitForFunction(()=>(window as any).__NOVA_HARNESS__.snapshot().enemySkins.includes('stage-bosses'));
 const frames=(await snapshot()).enemyFrames;
 await page.waitForFunction(prev=>(window as any).__NOVA_HARNESS__.snapshot().enemyFrames.some((v:number,i:number)=>i<prev.length&&prev[i]!==v),frames);
 await page.locator('#arena').screenshot({path:testInfo.outputPath('walking.png')});
 await page.keyboard.down('w');
 try{await expect.poll(async()=>(await snapshot()).buffs.ward,{timeout:3500,intervals:[50]}).toBeGreaterThan(0)}
 finally{await page.keyboard.up('w')}
 await expect(page.locator('#buffs img[alt="별의 방패"]')).toBeVisible();
 await page.evaluate(()=>{
   const api=(window as any).__NOVA_HARNESS__;
   for(let level=1;level<19;level++){
     api.setTime(level*2);
     if(api.snapshot().phase==='playing')api.grantXP(api.snapshot().xpNeed);
     const {options,spells}=api.snapshot();
     const pick=['garden','butterfly','chain'].find(k=>options.includes(k)&&!spells[k])??
       options.find((k:string)=>['vigor','regen','armor','power','haste','wisdom'].includes(k))??options[0];
     api.choose(pick);
     if(api.snapshot().spells.garden&&api.snapshot().spells.butterfly&&api.snapshot().spells.chain)break;
   }
   api.spawn('construct',-170,-85);api.spawn('construct',-210,-65);
 });
 await expect(page.locator('#spells')).toContainText('별나비');
 await expect(page.locator('#spells')).toContainText('서리 결계');
 await expect(page.locator('#spells')).toContainText('연쇄 번개');
 await expect(page.locator('[data-spell=garden] .cooldown-label')).toHaveText('상시');
 await page.keyboard.down('a');
 try{
   await page.waitForFunction(()=>{
     const state=(window as any).__NOVA_HARNESS__.snapshot();
     return state.gardens>0&&state.shots.some((b:{spell:string})=>b.spell==='butterfly');
   },undefined,{timeout:8000});
 }finally{await page.keyboard.up('a')}
 await page.locator('#arena').screenshot({path:testInfo.outputPath('garden.png')});
 // Keep a live target for the short cue's polling window after the real clear.
 await page.evaluate(()=>{
  const api=(window as any).__NOVA_HARNESS__;
  if(api.snapshot().phase==='upgrade')api.choose(api.snapshot().options[0]);
  api.spawn('construct',-130,0,100000);
 });
 await expect.poll(async()=>(await snapshot()).playingAudio,{timeout:6000,intervals:[50,100]}).toContain('chain');
 expect(errors).toEqual([]);
});
async function prepareReward(page:import('@playwright/test').Page,stages=2){
 await page.evaluate(stages=>{
   const a=(window as any).__NOVA_HARNESS__;
   for(let i=0;i<stages;i++){
     a.setTime(60);
     if(a.snapshot().phase==='upgrade')a.choose(a.snapshot().options[0]);
     a.defeatBoss();
     if(a.snapshot().phase==='upgrade')a.choose(a.snapshot().options[0]);
     a.advanceStage();
     a.setTime(10);
     if(a.snapshot().phase==='upgrade')a.choose(a.snapshot().options[0]);
   }
   a.grantSoul(500);
 },stages);
}

test('campaign victories unlock normal and hard after reload through stage twenty',async({page})=>{
 await page.goto('/?harness=1');
 await expect(page.locator('[data-mode=normal]')).toBeDisabled();
 await expect(page.locator('[data-mode=hard]')).toBeDisabled();
 for(const mode of ['easy','normal','hard']){
   await page.locator('[data-mode='+mode+']').click();
   await page.locator('#start').click();
   const total=mode==='easy'?10:mode==='normal'?15:20;
   for(let stage=0;stage<total;stage++){
     await expect(page.locator('#stage-number')).toContainText((stage+1)+' / '+total);
     await page.evaluate(()=>{
       const a=(window as any).__NOVA_HARNESS__;
       if(a.snapshot().phase==='upgrade')a.choose(a.snapshot().options[0]);
       a.setTime(60);
       if(a.snapshot().phase==='upgrade')a.choose(a.snapshot().options[0]);
       a.defeatBoss();
       if(a.snapshot().phase==='upgrade')a.choose(a.snapshot().options[0]);
       a.advanceStage();
     });
   }
   await expect(page.locator('#result')).toBeVisible();
   await expect(page.locator('#result-reward')).toBeVisible();
   const collection=await page.evaluate(()=>JSON.parse(localStorage.getItem('nova-talismans-v1')!));
   expect(collection.tp).toBeGreaterThan(0);
   await page.reload();
   await expect(page.locator('#magic-open')).toHaveCount(0);
   await expect(page.locator('[data-mode=normal]')).toBeEnabled();
   if(mode==='easy')await expect(page.locator('[data-mode=hard]')).toBeDisabled();
   else await expect(page.locator('[data-mode=hard]')).toBeEnabled();
 }
});
test('ultimate icons cast directly on click or touch',async({page})=>{
 await page.goto('/?harness=1');
 await page.locator('#start').click();
 await expect(page.locator('#basic-progress')).toHaveCount(0);
 await expect(page.locator('#passives')).toHaveCount(0);
 await prepareReward(page);
 await expect(page.locator('#ultimate-list button')).toHaveCount(1);
 await expect(page.locator('#ultimate-list .ready')).toHaveCount(1);
 await page.keyboard.press('q');
 expect(await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().cooldown)).toBe(0);
 await page.locator('#ultimate-list button').click();
 await expect(page.locator('#ultimate-list .active')).toHaveCount(1);
 await expect(page.locator('#ultimate-list .ready')).toHaveCount(0);
});

test('PC keys cast the ten learned ultimates in grid order while moving',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('nova-easy-cleared','1');localStorage.setItem('nova-normal-cleared','1')});
 await page.goto('/?harness=1');await page.locator('[data-mode=hard]').click();await page.locator('#start').click();
 const snapshot=()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
 await page.keyboard.press('y');expect((await snapshot()).ultimateCooldowns).toEqual({});
 await prepareReward(page,19);
 const keys=['Y','U','I','O','P','G','H','J','K','L'];
 const ids=['void','meteor','sun','storm','ice','blade','dawn','harvest','bastion','endstar'];
 await expect(page.locator('#ultimate-list .combat-key')).toHaveText(keys);
 await page.keyboard.press('Escape');await page.keyboard.press('y');
 expect((await snapshot()).ultimateCooldowns).toEqual({});
 await page.keyboard.press('Escape');await page.keyboard.down('d');
 try{
  for(const [index,key] of keys.entries()){
   await page.keyboard.press(key.toLowerCase());
   await expect.poll(async()=>(await snapshot()).ultimateCooldowns[ids[index]]??0).toBeGreaterThan(0);
  }
  expect((await snapshot()).player.steering).toBe(true);
 }finally{await page.keyboard.up('d')}
 await expect(page.locator('#ultimate-list .ready')).toHaveCount(0);
});
