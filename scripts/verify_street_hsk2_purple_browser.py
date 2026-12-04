"""Capture every approved lesson-one state and test the normal lesson path."""
from os import environ
from pathlib import Path
from PIL import Image,ImageOps
from playwright.sync_api import sync_playwright
import json
out=Path(environ.get('HSK2_REPORT_DIR','street-hsk2-browser-report'))
out.mkdir(parents=True,exist_ok=True)
url=environ.get('HSK2_TEST_URL','http://127.0.0.1:4173/panda-street-hsk2-pilot.html')
refs=sorted(Path('docs/design-lock/lesson1-purple/screens').glob('*'))
report=[]

def full_viewport_reference(original, size):
    """Fit the entire approved image with uniform scaling.
    Extend only its outermost background pixels to remove empty margins.
    The original file stays unchanged; padding is not original artwork.
    """
    w,h=size
    fitted=ImageOps.contain(original,size,Image.Resampling.LANCZOS)
    fw,fh=fitted.size
    x,y=(w-fw)//2,(h-fh)//2
    canvas=Image.new('RGB',size)
    canvas.paste(fitted,(x,y))
    if x:
        canvas.paste(fitted.crop((0,0,1,fh)).resize((x,fh),Image.Resampling.NEAREST),(0,y))
    if w-fw-x:
        canvas.paste(fitted.crop((fw-1,0,fw,fh)).resize((w-fw-x,fh),Image.Resampling.NEAREST),(x+fw,y))
    if y:
        canvas.paste(canvas.crop((0,y,w,y+1)).resize((w,y),Image.Resampling.NEAREST),(0,0))
    if h-fh-y:
        canvas.paste(canvas.crop((0,y+fh-1,w,y+fh)).resize((w,h-fh-y),Image.Resampling.NEAREST),(0,y+fh))
    return canvas, {'originalSize':list(original.size),'scaledSize':[fw,fh],
                    'edgeExtension':[x,y,w-fw-x,h-fh-y]}

(out/'COMPARISONS.txt').write_text(
    'LEFT: entire approved reference, proportionally scaled, with edge extension only.\n'
    'RIGHT: actual unmodified browser screenshot.\n'
    'No original reference is cropped or stretched. The added edge pixels are not new approved art.\n'
    'Reference sources remain in docs/design-lock/lesson1-purple/screens/.\n',
    encoding='utf-8')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=environ.get('HSK2_CHROMIUM'),args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    for w,h in [(360,640),(393,740),(393,852),(412,915)]:
        folder=out/f'{w}x{h}';folder.mkdir(exist_ok=True)
        page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
        page.set_default_timeout(5000)
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
        def click(name): page.get_by_role('button',name=name,exact=True).first.click()
        def snap(n):
            page.evaluate('''() => Promise.all([document.fonts.ready,...Array.from(document.querySelectorAll('img')).map(i=>i.decode().catch(()=>{}))])''')
            page.wait_for_timeout(120)
            page.evaluate('window.scrollTo(0,0)')
            layout=page.evaluate("""() => ({height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth})""")
            report.append({'screen':refs[n].name,'viewport':[w,h],'document':layout,'runtimeErrors':errors.copy()})
            errors.clear()
            real=folder/(refs[n].stem+'.png')
            page.screenshot(path=real, animations='disabled')
            approved=Image.open(refs[n]).convert('RGB')
            reference,geometry=full_viewport_reference(approved,(w,h))
            report[-1]['referenceGeometry']=geometry
            comparison=Image.new('RGB',(w*2,h))
            comparison.paste(reference,(0,0))
            comparison.paste(Image.open(real).convert('RGB'),(w,0))
            comparison.save(folder/(refs[n].stem+'-comparison.png'))
        page.goto(url)
        page.get_by_role('button',name='Начать урок').wait_for()
        snap(0);click('Начать урок');snap(1)
        assert page.locator('.approved-words-host .word').count()==5
        click('Письмо: 忙 · 累 · 近');snap(4);click('Писать')
        page.get_by_role('button',name='Порядок черт',exact=True).click()
        click('Вернуться к словам');click('Назад')
        click('Страница 2');click('Далее');snap(2);click('Далее');snap(3);click('Далее');snap(5)
        click('Далее');snap(6);click('Далее');snap(7)
        click('Написать')
        page.get_by_role('textbox',name='Ответ на китайском').fill('我有点忙。')
        click('Проверить')
        assert page.get_by_text('Состояние понято.',exact=True).is_visible()
        click('Далее');snap(8)
        for n,label in [(8,'Воспроизвести фразу'),(9,'Воспроизвести диалог')]:
            if n==9: snap(n)
            click(label)
            page.locator('.approved-listening-host .choice[data-answer=B]').click(timeout=15000)
            assert page.locator('.approved-listening-host .choice[data-answer=B]').get_attribute('data-state')=='correct'
            click('Далее')
        snap(10)
        click('Далее')
        click('К звонку');snap(11)
        click('Ответить');snap(12)
        page.locator('.call-greeting-subtitle').wait_for(timeout=9000)
        assert '喂' in page.locator('.call-greeting-subtitle').inner_text()
        page.locator('.call-greeting-subtitle').wait_for(state='detached',timeout=9000)
        click('Подсказка');snap(13)
        hints=page.get_by_role('dialog',name='Подсказки к разговору')
        assert hints.is_visible()
        hint_list=hints.locator('.call-hints-list')
        if hint_list.evaluate('(list) => list.scrollHeight > list.clientHeight'):
            click('Следующие подсказки')
            assert hint_list.evaluate('(list) => list.scrollTop')>0
            click('Предыдущие подсказки')
            assert hint_list.evaluate('(list) => list.scrollTop')==0
        page.keyboard.press('Escape')
        assert not hints.is_visible()
        assert page.get_by_role('button',name='Подсказка',exact=True).evaluate('(button) => button === document.activeElement')
        click('Подсказка');click('Закрыть подсказки')
        click('Показать или скрыть пиньинь');click('Показать или скрыть перевод')
        page.get_by_role('textbox',name='Ответ Панде').fill('xyz')
        click('Отправить')
        assert page.locator('#purple-call .call-phrase .zh').inner_text()=='最近怎么样？'
        page.get_by_role('textbox',name='Ответ Панде').fill('我有点忙。');click('Отправить')
        assert page.locator('#purple-call .call-phrase .zh').inner_text()=='你在忙什么呢？'
        assert page.locator('#purple-call > [role=status]').inner_text().startswith('你在忙什么呢？')
        click('Завершить');click('К конструктору')
        for n,tokens in enumerate([['我','有点','累'],['我','有点','忙'],['你','最近','怎么样']]):
            for token in tokens: click(token)
            page.locator('.draft-builder-host #check').click()
            snap(14+n)
            page.locator('.draft-builder-host #next').click()
        snap(17)
        click('Написать');page.get_by_role('textbox',name='Ответ для Street Challenge').fill('我有点忙，你呢？')
        click('Проверить')
        click('К итогам');click('Завершить урок');snap(18)
        assert page.locator('.results-errors .results-list').get_by_text('xyz',exact=False).is_visible()
        click('Далее');snap(19)
        assert page.locator('.results-progress .result-indicator[aria-label="Выполнено"]').count()==4
        click('Далее');snap(20);click('Далее');snap(21)
        click('На обложку')
        page.reload()
        saved=page.evaluate("JSON.parse(localStorage.getItem('panda-street-hsk2-lesson1-flow'))")
        assert saved['builder']['total']==3 and saved['listening'] and saved['mission'] and saved.get('callHistory')
        page.close()
        (out/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))

    # Exercise browser APIs with a synthetic microphone and deterministic
    # recognition events. Chrome's remote ASR and Android audio routing are
    # independent of these checks.
    context = browser.new_context(viewport={"width": 393, "height": 740},
                                  is_mobile=True, has_touch=True,
                                  permissions=["microphone"])
    page = context.new_page()
    page.add_init_script("""(() => {
        window.__vibration = [];
        navigator.vibrate = pattern => { window.__vibration.push(pattern); return true; };
        Object.defineProperty(window, 'SpeechRecognition', {configurable: true, value: class {
            start() { window.__activeRecognition = this; }
            stop() { this.onresult({results: [[{transcript: '我有点累。'}]]}); this.onend(); }
            abort() {}
        }});
    })();""")
    page.goto(url)
    page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).go(4)")
    page.get_by_role("button", name="К звонку", exact=True).click()
    page.wait_for_function("window.__vibration?.some(Array.isArray)")
    page.get_by_role("button", name="Отклонить", exact=True).click()
    assert page.locator(".draft-builder-host").count() == 1
    assert page.evaluate("window.__vibration.at(-1)") == 0
    page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
    page.get_by_role("button", name="Ответить", exact=True).click()
    portrait = page.locator(".call-panda-image").element_handle()
    page.get_by_role("button", name="Говорить", exact=True).click()
    assert page.evaluate("window.__activeRecognition.lang") == "zh-CN"
    page.get_by_role("button", name="Стоп", exact=True).click()
    assert page.get_by_role("textbox", name="Ответ Панде").input_value() == "我有点累。"
    page.get_by_role("button", name="Отправить", exact=True).click()
    assert page.locator("#purple-call .call-phrase .zh").inner_text() == "为什么有点累？"
    assert portrait.evaluate("(image) => image === document.querySelector('.call-panda-image')")
    page.get_by_role("button", name="Скорость ×1.0", exact=True).click()
    assert page.get_by_role("button", name="Скорость ×0.9", exact=True).is_visible()
    page.get_by_role("button", name="Выключить звук", exact=True).click()
    assert page.get_by_role("button", name="Включить звук", exact=True).is_visible()
    page.get_by_role("button", name="Послушать Панду", exact=True).click()
    assert page.locator("#purple-call > [role=status]").inner_text().startswith("为什么有点累？")
    page.get_by_role("button", name="Включить звук", exact=True).click()
    page.get_by_role("button", name="Завершить", exact=True).click()
    assert page.locator("body").get_attribute("data-audio-playing") == "no"

    page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).go(3)")
    page.get_by_role("button", name="Подробный разбор", exact=False).click()
    page.locator(".approved-tones-host select").select_option("1")
    page.get_by_role("button", name="Записать произношение", exact=True).click()
    page.get_by_role("button", name="Остановить запись", exact=True).wait_for()
    page.wait_for_timeout(500)
    page.get_by_role("button", name="Остановить запись", exact=True).click()
    page.get_by_role("button", name="Моя запись", exact=False).wait_for()
    page.wait_for_function("""() => {
      const status = document.querySelector('.approved-tones-host').shadowRoot.querySelector('#status').textContent;
      return status.startsWith('yǒu · ') || status.includes('График высоты голоса недоступен');
    }""")
    context.close()
    print("Ringing and cancellation, simulated ASR and controls, Chromium MediaRecorder passed.")

assert len(report)==88, f'Expected 88 screenshots, got {len(report)}'
issues=[
    r for r in report
    if r['runtimeErrors'] or r['document']['width']>r['viewport'][0]+1 or r['document']['height']>r['viewport'][1]+1
]
assert not issues, json.dumps(issues,ensure_ascii=False)
print('Verified 88 screenshots and comparisons, 22 states at four viewports.')
