import {test,expect} from '@playwright/test';

test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true});

test('mobile startup explains the wait and enables play only when ready',async({page})=>{
  let release!:()=>void;
  const held=new Promise<void>(resolve=>release=resolve);
  await page.route('**/enemies/stage-mobs.webp',async route=>{await held;await route.continue()});
  try{
    await page.goto('/?harness=1',{waitUntil:'domcontentloaded'});
    await expect(page.locator('#start')).toBeDisabled();
    await expect(page.locator('#start')).toHaveAttribute('aria-busy','true');
    await expect(page.locator('#start')).toContainText('전투 준비 중');
    await expect(page.locator('#boot-progress')).toBeVisible();
    await expect(page.locator('#boot-status')).toContainText('준비');
    release();
    await expect(page.locator('#start')).toBeEnabled();
    await expect(page.locator('#start')).toHaveAttribute('aria-busy','false');
    await expect(page.locator('#boot-status')).toContainText('준비 완료');
    await expect(page.locator('#boot-progress')).toBeHidden();
    await page.locator('#start').tap();
    await expect(page.locator('#title')).toBeHidden();
    await expect.poll(()=>page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().time)).toBeGreaterThan(.1);
  }finally{release()}
});

test('a failed required asset offers an explicit retry instead of starting broken',async({page})=>{
  await page.route('**/enemies/stage-mobs.webp',route=>route.abort());
  await page.goto('/');
  await expect(page.locator('#boot-status')).toContainText('불러오지 못했어요');
  await expect(page.locator('#start')).toHaveText('다시 불러오기');
  await expect(page.locator('#start')).toBeEnabled();
  await page.unroute('**/enemies/stage-mobs.webp');
  await page.locator('#start').tap();
  await expect(page.locator('#start')).toHaveText('전투 시작 →');
  await expect(page.locator('#start')).toBeEnabled();
});
