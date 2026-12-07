// Local production build only. Reproducible lab observations, not field CWV certification.
import { chromium } from '@playwright/test';
const origin=process.argv[2] || 'http://127.0.0.1:3107';
if(!['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname))throw new Error('Profile only a local build.');
const browser=await chromium.launch({headless:true});
const results=[];
try {
for(let sample=0;sample<3;sample++){
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==new URL(origin).origin)return r.abort();if(u.pathname.startsWith('/api/'))return r.fulfill({status:200,json:{success:true,data:{currency:'USD',plans:[{id:'essentials',monthly:10,annual:108},{id:'community',monthly:20,annual:216},{id:'network',monthly:40,annual:432}]}}});return r.continue();});
 await context.addInitScript(()=>{window.__lab={lcp:0,cls:0};new PerformanceObserver(list=>{for(const e of list.getEntries())window.__lab.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__lab.cls+=e.value;}).observe({type:'layout-shift',buffered:true});});
 const page=await context.newPage();const cdp=await context.newCDPSession(page);
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 for(const visit of ['first-with-intro','repeat-bypass']){
 const started=Date.now();await page.goto(origin,{waitUntil:'domcontentloaded'});await page.locator('[data-home-preloader]').waitFor({state:'detached',timeout:30000});const domReadyAndIntroRemovedMs=Date.now()-started;
 await page.waitForTimeout(1500);
 const metrics=await page.evaluate(()=>({ ...window.__lab,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,transferBytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0),videoRequests:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.mp4')).length,fontPreloads:document.querySelectorAll('link[rel="preload"][as="font"]').length,overflow:document.documentElement.scrollWidth>innerWidth }));
 results.push({sample:sample+1,visit,domReadyAndIntroRemovedMs,...metrics});
 }
 await context.close();
}
console.log(JSON.stringify({kind:'local lab; mobile 390px, 4x CPU, 1.6Mbps/150ms; fresh tab then same-tab reload',results},null,2));
}finally{await browser.close();}
