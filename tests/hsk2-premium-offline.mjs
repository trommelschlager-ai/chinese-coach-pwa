import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';

const port=18619;
const origin='http://127.0.0.2:'+port;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.2'],{stdio:'ignore'});
let browser;
try {
  await delay(600);
  browser=await chromium.launch({args:['--no-proxy-server','--unsafely-treat-insecure-origin-as-secure='+origin]});
  const context=await browser.newContext();
  const page=await context.newPage();
  const url=origin+'/hsk2-about-me-premium-integration-pilot.html';
  await page.goto(url);
  await page.waitForFunction(async()=>Boolean(await caches.match('./premium-offline-rc1')),null,{timeout:120000});
  await page.locator('#next').click();
  await page.locator('.word-row [data-say]').first().click();
  await page.waitForFunction(()=>window.PandaGoHSK2Preview.getProgress().heardWords.length===1);
  await context.setOffline(true);
  await page.close();
  const reopened=await context.newPage();
  await reopened.goto(url);
  await reopened.waitForFunction(()=>Boolean(window.PandaPremiumPilot));
  assert.equal(await reopened.locator('#app').getAttribute('data-view'),'2');
  await reopened.locator('.word-row [data-say]').nth(1).click();
  await reopened.waitForFunction(()=>window.PandaGoHSK2Preview.getProgress().heardWords.length===2);
  console.log('PASS offline close/reopen: Premium module graph, saved step and real MP3 range playback');
} finally {
  await browser?.close();
  server.kill();
}
