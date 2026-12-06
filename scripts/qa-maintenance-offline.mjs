import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const root=process.cwd();
const manifest=JSON.parse(await fs.readFile('assets/offline-pack.json','utf8'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.m4a':'audio/mp4','.ogg':'audio/ogg'};
let online=true,failPath=null;
const server=http.createServer(async(req,res)=>{
 if(!online){res.destroy();return}
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.2').pathname);
  if(pathname===failPath){res.writeHead(503);res.end();return}
  if(pathname==='/__maintenance-test.html'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Offline QA</title>');return}
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
  const bytes=await fs.readFile(file);
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  res.end(bytes);
 }catch{res.writeHead(404);res.end()}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'0.0.0.0',resolve)});
let browser;
try{
 browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
 const page=await browser.newPage();
 await page.setViewport({width:393,height:852,isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await page.goto('http://127.0.0.2:'+server.address().port+'/__maintenance-test.html');
 await page.evaluate(async()=>{
  localStorage.setItem('maintenance-test-progress','keep');
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
 });
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{timeout:60000});
 const installed=await page.evaluate(async()=>{
  const names=await caches.keys(),cache=await caches.open(names[0]);
  const keys=await cache.keys();
  return {count:keys.length,bytes:(await Promise.all(keys.map(async k=>(await (await cache.match(k)).arrayBuffer()).byteLength))).reduce((a,b)=>a+b,0)};
 });
 assert(installed.count<=200,JSON.stringify(installed));
 assert(installed.bytes<5000000,JSON.stringify(installed));
 console.log('Initial browser cache',installed);
 const download=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error('download timeout')),180000);
  channel.port1.onmessage=e=>{if(e.data.done){clearTimeout(timer);channel.port1.close();resolve(e.data)}};
  navigator.serviceWorker.controller.postMessage({type:'DOWNLOAD_COURSE'},[channel.port2]);
 }));
 // A failed optional resource must not falsely mark an incomplete download ready.
 failPath='/assets/hanzi-data/木.json';
 const failed=await download();assert(failed.failed>=1,JSON.stringify(failed));
 assert.equal(await page.evaluate(async()=>!!await caches.match('/offline-ready.json')),false);
 failPath=null;
 const complete=await download();assert.equal(complete.failed,0,JSON.stringify(complete));assert.equal(complete.saved,complete.total);
 console.log('Full download and retry',complete);
 online=false;
 const results=await page.evaluate(async files=>{
  const missing=[];let cursor=0;
  await Promise.all(Array.from({length:12},async()=>{while(cursor<files.length){
   const url=files[cursor++];
   try{const response=await fetch(url);if(!response.ok)missing.push([url,response.status]);else await response.arrayBuffer()}catch{missing.push([url,'network'])}
  }}));
  const unknown=await fetch('/assets/panda-hsk2-my-day-scenario-v1.mjs?v=maintenance-unknown').then(r=>r.status);
  const a=await (await fetch('/assets/panda-hsk2-my-day-scenario-v1.mjs?v=539')).arrayBuffer();
  const b=await (await fetch('/assets/panda-hsk2-my-day-scenario-v1.mjs?v=516')).arrayBuffer();
  const equal=a.byteLength===b.byteLength&&new Uint8Array(a).every((v,i)=>v===new Uint8Array(b)[i]);
  const audio=files.find(f=>/\.mp3(?:\?|$)/i.test(f));
  const range=await fetch(audio,{headers:{Range:'bytes=0-31'}});
  return {missing,unknown,equal,rangeStatus:range.status,rangeBytes:(await range.arrayBuffer()).byteLength,progress:localStorage.getItem('maintenance-test-progress')};
 },manifest.files);
 assert.deepEqual(results.missing,[],JSON.stringify(results.missing.slice(0,20)));
 assert.equal(results.unknown,503);
 assert(results.equal);
 assert.equal(results.rangeStatus,206);
 assert.equal(results.rangeBytes,32);
 assert.equal(results.progress,'keep');
 console.log('Chromium offline acceptance',JSON.stringify({checked:manifest.files.length,...results}));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
