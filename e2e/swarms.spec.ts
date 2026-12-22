import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
test.use({viewport:{width:844,height:390},isMobile:true,hasTouch:true});

test('late hard swarms keep combat running and show seven real stars plus Lv on mobile',async({page},testInfo)=>{
 test.setTimeout(60000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{
  localStorage.setItem('nova-easy-cleared','1');localStorage.setItem('nova-normal-cleared','1');
  localStorage.setItem('nova-bgm','0');localStorage.setItem('nova-sfx','0');
 });
 await page.goto('/?harness=1');await page.locator('[data-mode=hard]').tap();await page.locator('#start').tap();
 await page.evaluate(()=>(window as any).__NOVA_HARNESS__.swarmFixture(19,480));
 const snapshot=()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
 const cap=(await snapshot()).enemyLimit;
 await expect.poll(async()=>(await snapshot()).enemies).toBe(cap);
 await expect(page.locator('.spell-stars')).toHaveCount(5);
 for(const stars of await page.locator('.spell-stars').all())await expect(stars.locator('svg')).toHaveCount(7);
 for(const stars of await page.locator('.spell-stars-compact').all()){await expect(stars).toBeVisible();await expect(stars).toContainText('×7')}
 for(const label of await page.locator('.spell-level').all())await expect(label).toHaveText('Lv. 5');
 for(const progress of await page.locator('.spell-progress').all())await expect(progress).not.toContainText('성');
 const before=(await snapshot()).time;
 await page.locator('[data-ultimate=void]').tap();await page.locator('[data-ultimate=meteor]').tap();
 await expect(page.locator('#ultimate-list .active')).toHaveCount(2);
 await expect.poll(async()=>(await snapshot()).time).toBeGreaterThan(before+.3);
 expect((await snapshot()).phase).toBe('playing');
 const profiler=await page.context().newCDPSession(page);await profiler.send('Profiler.enable');await profiler.send('Profiler.start');
 const intervals=await page.evaluate(()=>new Promise<number[]>(resolve=>{
  const result:number[]=[];let previous=performance.now();const end=previous+2500;
  const frame=(now:number)=>{result.push(now-previous);previous=now;if(now<end)requestAnimationFrame(frame);else resolve(result)};
  requestAnimationFrame(frame);
 }));
 const {profile}=await profiler.send('Profiler.stop');
 const nodes=new Map(profile.nodes.map((n:any)=>[n.id,n])),costs=new Map<string,number>();
 profile.samples?.forEach((id:number,i:number)=>{const frame:any=nodes.get(id);const name=frame.callFrame.functionName+' '+frame.callFrame.url.split('/').at(-1);costs.set(name,(costs.get(name)??0)+(profile.timeDeltas?.[i]??0))});
 intervals.sort((a,b)=>a-b);
 const sample=testInfo.outputPath('frame-intervals.json');
 const load=await snapshot();
 await writeFile(sample,JSON.stringify({environment:'headless software GPU, mobile viewport; not a physical phone',enemies:load.enemies,rendered:load.renderedEnemies,frames:intervals.length,median:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)],cpuTop:[...costs].sort((a,b)=>b[1]-a[1]).slice(0,12)}));
 expect(load.enemies).toBe(cap);expect(load.renderedEnemies).toBeGreaterThan(0);
 await testInfo.attach('emulated-swarm-frame-intervals',{path:sample,contentType:'application/json'});
 await page.screenshot({path:testInfo.outputPath('late-hard-landscape.png')});
 await page.setViewportSize({width:390,height:844});
 const bounds=await page.locator('.spell').evaluateAll(elements=>elements.map(element=>{
  const slot=element.getBoundingClientRect(),stars=element.querySelector('.spell-stars-compact')!.getBoundingClientRect(),tile=element.querySelector('.spell-tile')!.getBoundingClientRect();
  return {left:stars.left>=slot.left-1,right:stars.right<=slot.right+1,below:stars.top>=tile.bottom+1,centered:Math.abs((tile.left+tile.right-stars.left-stars.right)/2)<1};
 }));
 expect(bounds.every(b=>b.left&&b.right&&b.below&&b.centered)).toBe(true);
 await page.locator('.bottom').screenshot({path:testInfo.outputPath('mobile-spell-progress.png')});
 await page.screenshot({path:testInfo.outputPath('late-hard-portrait.png')});
 expect(errors).toEqual([]);
});
