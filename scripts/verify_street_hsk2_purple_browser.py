"""Capture every approved lesson-one state and test the normal lesson path."""
from os import environ
from pathlib import Path
from PIL import Image,ImageOps
from playwright.sync_api import sync_playwright
import json
import hashlib
out=Path(environ.get('HSK2_REPORT_DIR','street-hsk2-browser-report'))
out.mkdir(parents=True,exist_ok=True)
url=environ.get('HSK2_TEST_URL','http://127.0.0.1:4173/panda-street-hsk2-pilot.html')
refs=sorted(Path('docs/design-lock/lesson1-purple/screens').glob('*'))
report=[]
neon_cover=Path('docs/design-lock/lesson1-purple/panda-street-l01-cover-neon-final.png')
if neon_cover.exists():
    assert hashlib.sha256(neon_cover.read_bytes()).hexdigest()=='2dd6d52667c92b03978979faac9b98a8aead7b49c413bf75d54d92c28151ce25', 'Final neon cover changed'
    assert Image.open(neon_cover).size==(941,2112)
else:
    print('PENDING: final neon cover asset missing; old cover only.')
new_cover=Path('docs/design-lock/lesson1-purple/panda-street-l01-cover-approved-20261204.png')
if new_cover.exists():
    assert hashlib.sha256(new_cover.read_bytes()).hexdigest()=='7b615aea7d3dbeb8d994e8eb03626da9d3266f597f2f20043e68f65a76b2c956', 'Approved new cover changed'
    assert Image.open(new_cover).size==(941,1672)
else:
    print('PENDING: approved 04 Dec cover PNG not yet imported; testing previous cover only.')

def full_viewport_reference(original, size):
    """Show the entire original at the same height as the browser.
    Width is determined by the source aspect ratio: no padding, cropping,
    invented pixels or distortion.
    """
    _,h=size
    w=max(1,round(original.width*h/original.height))
    fitted=original.resize((w,h),Image.Resampling.LANCZOS)
    return fitted, {'originalSize':list(original.size),'scaledSize':[w,h],
                    'edgeExtension':[0,0,0,0]}

(out/'COMPARISONS.txt').write_text(
    'LEFT: entire approved reference, proportionally resized to full browser height.\n'
    'RIGHT: actual unmodified browser screenshot.\n'
    'Panel widths may differ to preserve aspect ratios. No padding or cropping.\n'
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
        page.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 and not r.url.endswith('/favicon.ico') and not (r.status==404 and ((not new_cover.exists() and r.url.endswith(new_cover.name)) or (not neon_cover.exists() and r.url.endswith(neon_cover.name)))) else None)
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
            source = Path('docs/design-lock/lesson1-purple/panda-lesson1-08-results.png') if n == 21 else refs[n]
            approved=Image.open(new_cover if n==0 and new_cover.exists() else source).convert('RGB')
            if n==0 and neon_cover.exists():
                approved=Image.open(neon_cover).convert('RGB').crop((0,150,941,1762))
            elif n==0 and new_cover.exists():
                approved=approved.crop((0,50,941,1672))
            reference,geometry=full_viewport_reference(approved,(w,h))
            report[-1]['referenceGeometry']=geometry
            comparison=Image.new('RGB',(reference.width+w+2,h),'#101010')
            comparison.paste(reference,(0,0))
            comparison.paste(Image.open(real).convert('RGB'),(reference.width+2,0))
            comparison.save(folder/(refs[n].stem+'-comparison.png'))
        page.goto(url)
        page.get_by_role('button',name='Начать урок').wait_for()
        if neon_cover.exists():
            page.locator('[data-cover-version="neon-final"][data-cover-ready="yes"]').wait_for()
            assert page.locator('[data-cover-layer="neon-artwork"]').count()==1
            assert page.locator('.cover-accessible li').count()==6
            assert page.locator('canvas.december-fill').count()==0
            assert page.locator('.neon-cover-start').evaluate("""b => {
                const r=b.getBoundingClientRect();
                const s=b.parentElement;
                const svg=s.querySelector('svg');
                const v=svg.viewBox.baseVal;
                const a=svg.getBoundingClientRect();
                const hit=s.shadowRoot ? null : b.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                return r.width>=44 && r.height>=44 && r.bottom<=innerHeight+1
                  && v.y<=150.01 && v.y+v.height>=1761.99
                  && Math.abs(a.width/v.width-a.height/v.height)<.01
                  && hit===b;
            }"""), 'Neon cover must be unscaled by axis, complete and clickable'
        elif new_cover.exists():
            page.locator('[data-cover-asset="approved"]').wait_for()
            assert page.locator('[data-cover-layer]').count()==4
            assert page.locator('canvas.december-fill').count()==2
            page.wait_for_function("""() => {
                const root=document.querySelector('.purple-page-host')?.shadowRoot;
                return root && [...root.querySelectorAll('canvas.december-fill')].every(c=>{
                    const r=c.getBoundingClientRect();
                    return r.height<.5 || (c.dataset.painted==='yes' && Math.abs(c.height-r.height*941/r.width)<=1);
                });
            }""")
            assert page.locator('[data-cover-layer="characters"]').evaluate("""s => { const r=s.getBoundingClientRect(); return Math.abs(r.width/r.height-941/444)<0.02; }"""), 'Character artwork must preserve original aspect ratio'
            assert page.locator('.december-cover-start').is_visible()
            assert page.locator('.december-cover-start').evaluate("""b => {
                const r=b.getBoundingClientRect();
                return r.width>=44 && r.height>=44 && r.bottom<=innerHeight+1;
            }""")
        else:
            page.locator('[data-cover-asset="pending"]').wait_for()
            assert page.locator('[data-original-layer="cover-start"]').count()==1
            assert page.locator('.street-cover-facts [data-original-layer]').count()==4
        assert page.get_by_role('button',name='Начать урок').is_visible()
        snap(0);click('Начать урок');snap(1)
        assert page.locator('.approved-words-host .word').count()==8
        assert page.locator('.approved-words-host .audio:enabled').count()==8
        assert page.locator('.approved-words-host [data-words-skin="audio"]').count()==8
        assert page.locator('.approved-words-host [data-words-skin="back"]').count()==1
        assert page.locator('.approved-words-host [data-words-skin="next"]').count()==1
        assert page.locator('.approved-words-host [data-words-skin="brand"]').count()==1
        assert page.locator('.approved-words-host [data-words-skin="book"]').count()==1
        assert page.locator('.approved-words-host .original-words-frame').evaluate("""s => {
            const brand=s.querySelector('[data-words-skin=brand]');
            const r=brand.getBoundingClientRect();const frame=s.getBoundingClientRect();
            return Math.abs(r.width/r.height-244/30)<.12 && frame.bottom<=innerHeight+1
              && s.scrollHeight<=s.clientHeight+1;
        }"""), 'Original header must preserve its aspect ratio; screen must fit'
        assert page.locator('.approved-words-host .audio').evaluate_all("""buttons => buttons.every(b=>{
            const r=b.getBoundingClientRect();const art=b.querySelector('svg');
            return r.width>=44 && r.height>=44 && art.getBoundingClientRect().width>0;
        })"""), 'All eight word audio controls must remain visible and tappable'
        click('Письмо иероглифов');snap(4);click('Писать')
        page.get_by_role('button',name='Порядок черт',exact=True).click()
        click('Вернуться к словам');click('Назад')
        click('Далее');snap(2)
        assert page.locator('[data-phrase-skin="audio"]').count()==8
        assert page.locator('[data-phrase-skin="audio"]').evaluate_all("""icons => icons.every(icon => {const r=icon.getBoundingClientRect();return r.width>=44 && r.height>=25;})"""), 'Phrase audio artwork must not collapse to a dot'
        assert page.locator('[data-phrase-skin="back"]').count()==1
        assert page.locator('[data-phrase-skin="next"]').count()==1
        click('Далее');snap(3)
        assert page.locator('[data-phrase-skin="audio"]').count()==9
        assert page.locator('[data-phrase-skin="audio"]').evaluate_all("""icons => icons.every(icon => {const r=icon.getBoundingClientRect();return r.width>=44 && r.height>=25;})"""), 'Phrase audio artwork must not collapse to a dot'
        assert page.locator('[data-phrase-skin="next"]').count()==1;click('Далее');snap(5)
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
            answer=page.locator('.draft-builder-host .purple-solved-answer')
            assert answer.is_visible()
            assert answer.locator('strong').inner_text().rstrip('。？！?') == ''.join(tokens)
            assert answer.locator('span').count() == 2
            assert page.locator('.draft-builder-host #status').inner_text() == '✓ Правильно!'
            snap(14+n)
            page.locator('.draft-builder-host #next').click()
        assert page.locator('[data-original-layer="challenge-mic"]').count()==1
        microphone=page.locator('.purple-challenge-voice')
        assert microphone.is_visible()
        assert microphone.evaluate("""button => {
            const r=button.getBoundingClientRect();
            const parent=button.parentElement.getBoundingClientRect();
            const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return r.width>=44 && r.height>=44 && r.top>=parent.top && r.bottom<=parent.bottom+1 && button.contains(top);
        }"""), 'Challenge microphone must be visible, within scene, and hit-testable'
        assert page.locator('[data-original-layer="challenge-back"]').count()==1
        assert page.locator('[data-original-layer="challenge-next"]').count()==1
        mic_rect=microphone.bounding_box()
        snap(17)
        # A visible hit target alone is insufficient: verify the rendered purple skin.
        with Image.open(folder/(refs[17].stem+'.png')) as im:
            x,y,mw,mh=(mic_rect[k] for k in ('x','y','width','height'))
            patch=im.convert('RGB').crop((int(x+mw*.2),int(y+mh*.2),int(x+mw*.8),int(y+mh*.8)))
            purple=sum(1 for r,g,b in patch.getdata() if b>r+15 and r>g+15 and b>g+45)
            assert purple>patch.width*patch.height*.20, 'Visible purple microphone artwork is missing'
        click('Написать');page.get_by_role('textbox',name='Ответ для Street Challenge').fill('我有点忙，你呢？')
        click('Проверить')
        click('К итогам');click('Завершить урок');snap(18)
        assert page.locator('.results-errors .results-list').get_by_text('xyz',exact=False).is_visible()
        click('Далее');snap(19)
        assert page.locator('.results-progress .result-indicator[aria-label="Выполнено"]').count()==4
        click('Далее');snap(20);click('Далее');snap(21)
        assert page.locator('.final-results .final-metric').count() == 3
        assert page.locator('.final-results .final-metrics').get_by_text('Не оценено',exact=True).is_visible()
        assert page.locator('.final-results .final-check.done').count() == 4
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
    page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).go(6)")
    page.get_by_role('button',name='Говорить',exact=True).click()
    page.get_by_role('button',name='Стоп',exact=True).click()
    assert page.get_by_role('textbox',name='Ответ для Street Challenge').input_value() == '我有点累。'
    context.close()
    print("Ringing and cancellation, simulated ASR and controls, Chromium MediaRecorder passed.")

assert len(report)==88, f'Expected 88 screenshots, got {len(report)}'
issues=[
    r for r in report
    if r['runtimeErrors'] or r['document']['width']>r['viewport'][0]+1 or r['document']['height']>r['viewport'][1]+1
]
assert not issues, json.dumps(issues,ensure_ascii=False)
print('Verified 88 screenshots and comparisons, 22 states at four viewports.')
