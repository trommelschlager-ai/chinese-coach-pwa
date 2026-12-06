"""Browser playback smoke test for lesson 2, using actual uploaded MP3 files."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path('street-hsk2-lesson2-browser-report')
OUT.mkdir(exist_ok=True)
URL='http://127.0.0.1:4173/panda-street-hsk2-lesson2.html'
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for w,h in [(360,640),(393,852),(412,915)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
        page.set_default_timeout(12000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def go(i):
            page.evaluate("async i=>(await import('./assets/panda-street-hsk2-lesson2-flow.mjs')).go(i)",i)
        def click(name):
            page.get_by_role('button',name=name,exact=True).first.click()
        def playback(zh, action):
            action()
            page.wait_for_function("document.body.dataset.audioPlaying === 'yes'",timeout=15000)
            page.wait_for_function("document.body.dataset.audioPlaying === 'no'",timeout=20000)
            results.append({'viewport':[w,h],'phrase':zh,'status':'playback_started_and_stopped'})
        def snap(name):
            page.screenshot(path=str(OUT/f'{w}-{name}.png'),animations='disabled')
        try:
            page.goto(URL)
            go(0)
            assert page.get_by_role('button',name='Прослушать: 多大',exact=True).is_disabled()
            page.goto(URL+'?audioPreview=1')
            page.get_by_text('ТЕСТ АУДИО · 92 записи, не утверждены',exact=True).wait_for()
            go(0)
            playback('多大',lambda:click('Прослушать: 多大'))
            snap('01-words')
            for _ in range(3): click('Далее')
            playback('好啊！',lambda:click('Прослушать пример: 啊'))
            assert '好啊！' in page.locator('.context-example').inner_text()
            snap('01-contextual-particles')
            go(2)
            playback('你有女朋友吗？',lambda:click('Воспроизвести фразу'))
            snap('03-listening')
            page.evaluate("async ()=>(await import('./assets/panda-street-hsk2-lesson2-flow.mjs')).openLessonCall()")
            snap('05-incoming')
            click('Ответить')
            assert page.locator('.call-phrase .zh').inner_text()=='对了，你多大呀？'
            page.wait_for_function("Array.from(document.querySelectorAll('.call [role=status]')).some(x=>x.textContent.includes('对了，你多大呀？')) && document.body.dataset.audioPlaying === 'yes'",timeout=20000)
            page.wait_for_function("document.body.dataset.audioPlaying === 'no'",timeout=20000)
            results.append({'viewport':[w,h],'phrase':'对了，你多大呀？','status':'opening_playback'})
            snap('05-active')
            def send(zh):
                page.get_by_role('textbox',name='Ответ Панде').fill(zh)
                click('Отправить')
            playback('哦！那你有对象吗？',lambda:send('我2002年出生'))
            assert page.locator('.call-phrase .zh').inner_text()=='哦！那你有对象吗？'
            playback('原来如此！那你一个月挣多少钱呢？',lambda:send('还没有呢'))
            playback('好啊，没关系！下次再聊吧。',lambda:send('不太方便说'))
            assert page.locator('body').get_attribute('data-call-state')=='ended'
            snap('05-ended')
            assert not errors,errors
        finally:
            (OUT/'report.json').write_text(json.dumps({'checks':results,'pageErrors':errors},ensure_ascii=False,indent=2))
            page.close()
    browser.close()
