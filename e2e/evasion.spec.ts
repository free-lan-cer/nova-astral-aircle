import {test,expect} from '@playwright/test';

test.use({viewport:{width:844,height:390},isMobile:true,hasTouch:true});

test('left-hand diagonal movement continues while the right thumb casts starstep',async({page},testInfo)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('/?harness=1');await page.locator('#start').tap();
  const snapshot=()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
  const arena=(await page.locator('#game').boundingBox())!;
  const client=await page.context().newCDPSession(page);
  const origin={x:arena.x+arena.width*.23,y:arena.y+arena.height*.6,id:1};
  const thumb={...origin,x:origin.x+36,y:origin.y-36};
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[origin]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[thumb]});
  await expect.poll(async()=>(await snapshot()).player.facing).toBe(7);
  const before=(await snapshot()).player;
  const icon=(await page.locator('#evade').boundingBox())!;
  expect(icon.x+icon.width).toBeLessThanOrEqual(844);
  expect(icon.y+icon.height).toBeLessThanOrEqual(390);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[thumb,{x:icon.x+icon.width/2,y:icon.y+icon.height/2,id:2}]});
  await expect.poll(async()=>(await snapshot()).evadeCooldown).toBeGreaterThan(5);
  const after=await snapshot();
  expect(after.player.facing).toBe(7);expect(after.player.steering).toBe(true);
  expect(after.player.x-before.x).toBeGreaterThan(140);expect(before.y-after.player.y).toBeGreaterThan(140);
  await expect(page.locator('#stick')).toBeVisible();
  await expect(page.locator('#evade')).toBeDisabled();
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.locator('#pause').tap();
  const cooldown=(await snapshot()).evadeCooldown;
  await page.waitForTimeout(150);expect((await snapshot()).evadeCooldown).toBe(cooldown);
  await page.locator('#resume').tap();
  await expect.poll(async()=>(await snapshot()).evadeCooldown).toBeLessThan(cooldown);
  await page.screenshot({path:testInfo.outputPath('landscape-starstep.png')});
  expect(errors).toEqual([]);
});

test('right-side touch does not take over the movement stick',async({page})=>{
  await page.goto('/?harness=1');await page.locator('#start').tap();
  const arena=(await page.locator('#game').boundingBox())!;
  const client=await page.context().newCDPSession(page);
  const right={x:arena.x+arena.width*.8,y:arena.y+arena.height*.55,id:1};
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...right,x:right.x-35}]});
  await expect(page.locator('#stick')).toBeHidden();
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const left={x:arena.x+arena.width*.25,y:arena.y+arena.height*.55,id:2};
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[left]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...left,x:left.x+35}]});
  await expect(page.locator('#stick')).toBeVisible();
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
});

test('mobile root and title block browser overscroll while combat keeps touch steering',async({page})=>{
  await page.goto('/?harness=1');
  const styles=await page.evaluate(()=>({
    root:getComputedStyle(document.documentElement).overscrollBehavior,
    body:getComputedStyle(document.body).overscrollBehavior,
    title:getComputedStyle(document.querySelector('#title')!).overscrollBehavior,
    game:getComputedStyle(document.querySelector('#game')!).touchAction
  }));
  expect(styles).toEqual({root:'none',body:'none',title:'contain',game:'none'});
  await page.locator('#start').tap();
  await expect(page.locator('#arena')).toBeVisible();
});

test('fullscreen requests hidden browser UI then locks landscape, and can exit',async({page})=>{
  await page.addInitScript(()=>{
    let full:Element|null=null;
    Object.defineProperty(document,'fullscreenElement',{get:()=>full});
    HTMLElement.prototype.requestFullscreen=async function(options){
      (window as any).fullscreenOptions=options;full=this;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    Object.defineProperty(screen.orientation,'lock',{value:async(value:string)=>{(window as any).lockedOrientation=value}});
    Object.defineProperty(screen.orientation,'unlock',{value:()=>{(window as any).lockedOrientation=null}});
    document.exitFullscreen=async()=>{full=null;document.dispatchEvent(new Event('fullscreenchange'))};
  });
  await page.goto('/');await page.locator('#title [data-fullscreen]').tap();
  await expect(page.locator('#title [data-fullscreen]')).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>(window as any).fullscreenOptions)).toEqual({navigationUI:'hide'});
  expect(await page.evaluate(()=>(window as any).lockedOrientation)).toBe('landscape');
  await page.locator('#title [data-fullscreen]').tap();
  await expect(page.locator('#title [data-fullscreen]')).toHaveAttribute('aria-pressed','false');
  expect(await page.evaluate(()=>(window as any).lockedOrientation)).toBeNull();
});

test('install manifest launches the scoped game in landscape fullscreen',async({page})=>{
  await page.goto('/');
  const manifestPath=await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestPath).toBe('./manifest.webmanifest');
  const response=await page.request.get(new URL(manifestPath!,page.url()).href);
  expect(response.ok()).toBe(true);
  const manifest=await response.json();
  expect(manifest).toMatchObject({start_url:'./',scope:'./',display:'fullscreen',orientation:'landscape'});
  for(const icon of manifest.icons){
    const iconResponse=await page.request.get(new URL(icon.src,response.url()).href);
    expect(iconResponse.ok()).toBe(true);
    expect(iconResponse.headers()['content-type']).toContain('image/png');
  }
});

test('installed app hides fullscreen controls on the title and in combat',async({page})=>{
  await page.addInitScript(()=>{
    const original=window.matchMedia.bind(window);
    window.matchMedia=(query:string)=>query.startsWith('(display-mode:')
      ?{matches:true,addEventListener:()=>{}} as unknown as MediaQueryList
      :original(query);
  });
  await page.goto('/');
  await expect(page.locator('#title [data-fullscreen]')).toBeHidden();
  await expect(page.locator('#display-hint')).toContainText('홈 화면 실행 중');
  await page.locator('#start').tap();
  await expect(page.locator('.top [data-fullscreen]')).toBeHidden();
  await expect(page.locator('.top [data-settings]')).toBeVisible();
});

test('unsupported fullscreen gives a useful fallback and leaves play usable',async({page})=>{
  await page.addInitScript(()=>{HTMLElement.prototype.requestFullscreen=async()=>{throw new Error('unsupported')}});
  await page.goto('/');await page.locator('#title [data-fullscreen]').tap();
  await expect(page.locator('#display-hint')).toContainText('기기를 가로로');
  await page.locator('#start').tap();
  await expect(page.locator('#display-status')).toContainText('기기를 가로로');
  await expect(page.locator('#evade')).toBeEnabled();
});
