import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const manifest=JSON.parse(readFileSync(new URL('../assets/panda-street-audio/hsk2-pack01-20261202/manifest.json',import.meta.url)));
const browser=await chromium.launch({headless:true});
try {
  for (const width of [360,393,412]) {
    const page=await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    await page.addInitScript(()=>{
      window.__played=[];
      const NativeAudio=window.Audio;
      window.Audio=function(...args){
        const audio=new NativeAudio(...args);
        audio.addEventListener('playing',()=>window.__played.push(audio.currentSrc));
        return audio;
      };
      window.Audio.prototype=NativeAudio.prototype;
    });
    const checkPlaying=async file=>{
      await page.waitForFunction(file=>window.__played.some(url=>url.endsWith('/'+file)),file);
    };
    await page.goto('http://127.0.0.1:4173/panda-street-hsk2-course.html');
    await page.getByRole('button',{name:'1. О себе',exact:true}).click();
    await page.getByRole('button',{name:'Звонок Панды',exact:true}).click();
    const library=page.locator('details').filter({hasText:'Разговорные реплики · 15'});
    await library.locator('summary').click();
    const selector=library.getByRole('combobox');
    assert.equal(await selector.locator('option').count(),15);
    for(let i=0;i<manifest.length;i++){
      await selector.selectOption(String(i));
      await library.getByRole('button',{name:'Слушать Панду',exact:true}).click();
      await checkPlaying(manifest[i].file);
    }
    await library.locator('summary').click();
    await page.evaluate(()=>window.__played=[]);
    await page.getByRole('button',{name:'Ответить',exact:true}).click();
    await checkPlaying(manifest[0].file);
    await page.getByRole('textbox').fill('不懂');
    await page.getByRole('button',{name:'Отправить',exact:true}).click();
    await checkPlaying(manifest[10].file);
    await page.getByRole('textbox').fill('米沙');
    await page.getByRole('button',{name:'Отправить',exact:true}).click();
    await checkPlaying(manifest[14].file);
    await page.getByRole('button',{name:'Дальше',exact:true}).click();
    await checkPlaying(manifest[5].file);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),'horizontal overflow at '+width);
    assert.deepEqual(errors,[]);
    console.log(width+': 15 actual playback events and call reactions passed');
    await page.close();
  }
} finally { await browser.close(); }
