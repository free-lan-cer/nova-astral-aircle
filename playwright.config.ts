import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',use:{baseURL:'http://127.0.0.1:4173',browserName:'chromium',viewport:{width:1280,height:900},launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{}},
 webServer:{command:'npm run dev -- --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI,timeout:30000},
 timeout:30000
});
