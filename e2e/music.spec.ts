import {test,expect,type Page} from '@playwright/test';
test.use({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
async function advance(page:Page){
 await page.evaluate(()=>{
  const h=(window as any).__NOVA_HARNESS__;
  const settle=()=>{for(let i=0;i<4&&h.snapshot().phase==='upgrade';i++)h.choose(h.snapshot().options[0])};
  settle();h.setTime(120);settle();h.defeatBoss();settle();h.advanceStage();settle();
 });
}

test('new tracks stream on demand, follow biomes and bosses, and preserve pause and mute',async({page})=>{
 test.setTimeout(60000);
 const requested:string[]=[],errors:string[]=[];
 page.on('request',r=>{if(/stage-\d+\.mp3|boss-battle\.mp3/.test(r.url()))requested.push(r.url())});
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');await expect(page.locator('#start')).toBeEnabled();
 expect(requested).toEqual([]);
 const music=page.locator('#battle-music');
 await page.locator('#start').tap();
 await expect(music).toHaveAttribute('src',/stage-01\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 await advance(page);
 await expect(music).toHaveAttribute('src',/stage-02\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 await page.evaluate(()=>(window as any).__NOVA_HARNESS__.setTime(120));
 await expect(music).toHaveAttribute('src',/stage-02\.mp3/);
 await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().boss)).toBe(true);
 await music.evaluate((audio:HTMLAudioElement)=>audio.onended?.(new Event('ended')));
 await expect(music).toHaveAttribute('src',/boss-battle\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(.05);
 await page.locator('#pause').tap();
 const time=await music.evaluate((a:HTMLAudioElement)=>a.currentTime);
 await page.waitForTimeout(120);expect(await music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBe(time);
 await page.locator('#resume').tap();
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(time);
 await page.locator('.top [data-settings]').tap();await page.locator('#bgm').fill('0');
 await page.locator('#settings form button').tap();expect(await music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
 await page.locator('.top [data-settings]').tap();await page.locator('#bgm').fill('40');
 await page.locator('#settings form button').tap();
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
 await expect(music).toHaveAttribute('src',/boss-battle\.mp3/);
 for(const file of ['stage-03.mp3','stage-04.mp3','stage-05.mp3','stage-06.mp3','stage-07.mp3']){
  await advance(page);await expect(music).toHaveAttribute('src',new RegExp(file.replace('.','\\.')));
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 }
 expect([...new Set(requested.map(url=>url.split('/').at(-1)))].sort()).toEqual([
  'boss-battle.mp3','stage-01.mp3','stage-02.mp3','stage-03.mp3','stage-04.mp3','stage-05.mp3','stage-06.mp3','stage-07.mp3'
 ]);
 expect(errors).toEqual([]);
});

test('a missing track falls back to another file without preventing combat',async({page})=>{
 await page.route('**/stage-02.mp3',route=>route.abort());
 await page.goto('/?harness=1');await page.locator('#start').tap();await advance(page);
 const music=page.locator('#battle-music');
 await expect(music).toHaveAttribute('src',/bgm-woodland\.mp3/);
 await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().phase)).toBe('playing');
});

test('installed app starts silent for other audio and can opt in to game sound',async({page})=>{
 await page.addInitScript(()=>{
  const original=window.matchMedia.bind(window);
  window.matchMedia=(query:string)=>query.includes('display-mode')
   ?new Proxy(original(query),{get(target,property){
     if(property==='matches')return true;
     const value=Reflect.get(target,property,target);
     return typeof value==='function'?value.bind(target):value;
    }}):original(query);
 });
 await page.goto('/?harness=1');
 await expect(page.locator('#start')).toBeEnabled();
 await expect(page.locator('#bgm')).toHaveValue('0');
 await expect(page.locator('#sfx')).toHaveValue('0');
 await page.locator('#start').tap();
 await expect(page.locator('#battle-music')).toHaveJSProperty('paused',true);
 await page.locator('.top [data-settings]').tap();
 await page.locator('#bgm').fill('40');
 await page.locator('#settings form button').tap();
 await expect.poll(()=>page.locator('#battle-music').evaluate((audio:HTMLAudioElement)=>audio.paused)).toBe(false);
 await page.reload();
 await expect(page.locator('#bgm')).toHaveValue('40');
 await expect(page.locator('#sfx')).toHaveValue('0');
});
