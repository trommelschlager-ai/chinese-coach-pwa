"""Browser regression and screenshots for the isolated Street HSK2 pilot."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

OUT=Path("street-hsk2-browser-report")
OUT.mkdir(exist_ok=True)
URL="http://127.0.0.1:4173/panda-street-hsk2-pilot.html"
LABELS=["Новые слова и иероглифы","Ключевые фразы и выражения","Аудирование","Произношение и тоны","Сообщения от панды","Звонок панды","Street Challenge","Моя история и итоги"]
REPORT=[]
FAIL=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(360,640),(393,740),(412,800),(430,932)]:
        context=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,device_scale_factor=1)
        page=context.new_page()
        # Simulated recognizer for recovery and explicit confirmation, not device QA.
        page.add_init_script("""window.__playedPack01=[];const NativeAudio=window.Audio;
            window.Audio=function(...args){const a=new NativeAudio(...args);a.addEventListener('playing',()=>window.__playedPack01.push(a.currentSrc));return a};
            window.Audio.prototype=NativeAudio.prototype;
            window.__recognizers=[];window.SpeechRecognition=class {
            constructor(){window.__recognizers.push(this)}
            start(){} stop(){this.onend?.()} abort(){this.aborted=true}
        };""")
        page.on("pageerror",lambda e: FAIL.append(str(e)))
        def click(name):
            page.get_by_role("button",name=name,exact=True).first.click(timeout=5000)
        def capture(name):
            page.locator("#view h1").wait_for()
            page.evaluate("Promise.all(Array.from(document.images, i => i.decode().catch(() => null)))")
            sizes=page.evaluate("""() => ({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,images:Array.from(document.images).filter(i=>!i.closest('[hidden]')).map(i=>({src:i.getAttribute('src'),ok:i.complete&&i.naturalWidth>0})),smallButtons:Array.from(document.querySelectorAll('button')).filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height<44).map(b=>b.textContent)})""")
            REPORT.append({"screen":name,"viewport":[width,height],**sizes})
            if sizes["scrollWidth"]>width+1: FAIL.append(f"{width} {name}: horizontal overflow")
            if name in ("01-writing","07-challenge","08-recap") and sizes["scrollHeight"]>height+1: FAIL.append(f"{width} {name}: default screen vertical overflow {sizes['scrollHeight']-height}px")
            if sizes["smallButtons"]: FAIL.append(f"{width} {name}: small buttons {sizes['smallButtons']}")
            if any(not i["ok"] for i in sizes["images"]): FAIL.append(f"{width} {name}: broken image")
            if name in ("06-incoming","06-active","06-followup","06-dialing"):
                assert page.locator(".call-portrait img").get_attribute("src").endswith("/06a-incoming.png"), "Approved clean portrait must be used"
                portrait=page.locator(".call-portrait").bounding_box()
                assert portrait["height"] >= 72, "Portrait must remain visible"
                assert sizes["scrollHeight"] <= height+1, "Call must fit one viewport"
                if name in ("06-active","06-followup"):
                    assert page.locator(".call-round-row button").count()==5
                    assert page.locator(".call-primary-row button").count()==3
                    assert not page.locator(".call textarea").is_visible()
                    circles=page.locator(".call-round-row button").evaluate_all("(nodes)=>nodes.map(n=>({w:n.clientWidth,h:n.clientHeight}))")
                    assert all(abs(c["w"]-c["h"])<=1 and c["w"]>=44 for c in circles)
                assert page.locator("#counter").get_attribute("data-build")=="H"
            expected_art={"00-cover":"cover","01-words":"word-recent","01-words-page2":"word-tired","02-1":"phrases","02-2":"secrets","02-3":"builder","02-4":"practice","03-listening":"listening","04-tones":"tones","05-messages":"messages","07-challenge":"challenge","08-recap":"recap"}.get(name)
            if expected_art and page.locator(f'[data-reference-art="{expected_art}"] img').count()!=1: FAIL.append(f"{width} {name}: missing approved artwork {expected_art}")
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=str(OUT/f"{width}-{name}.png"),full_page=True,animations="disabled")
        def home():
            page.locator("#home").click()
        def open_stage(i):
            home()
            click(f"{i+1}. {LABELS[i]}")
        try:
            page.goto(URL)
            capture("00-cover")
            open_stage(0);capture("01-words")
            click("Слова →");capture("01-words-page2")
            click("Письмо: 忙 · 累 · 近");capture("01-writing")
            paper=page.locator(".hanzi-paper")
            box=paper.bounding_box()
            assert abs(box["width"]-box["height"])<=1, "Writing surface must be square"
            assert box["width"]>=min(width-20,380,height-420)-1, "Writing surface too small"
            assert page.locator(".hanzi-paper svg").count()==1, "Missing writing surface"
            assert page.get_by_role("button",name="Вернуться к словам",exact=True).bounding_box()["y"]+44<=height+1, "Writing controls must fit viewport"
            for n in range(4):
                if n==0: open_stage(1)
                else: click("Далее")
                capture(f"02-{n+1}")
                if n==2:
                    for word in ["我","有点","累"]: click(word)
                    assert page.get_by_text("我有点累。",exact=True).is_visible()
            open_stage(2);capture("03-listening")
            assert not page.get_by_text("Показать текст",exact=True).is_visible()
            click("Не воспроизводится? Открыть текст")
            assert page.get_by_text("Показать текст",exact=True).is_visible()
            open_stage(3);capture("04-tones")
            open_stage(4);capture("05-messages")
            open_stage(5);capture("06-incoming")
            click("Позвонить самому")
            assert page.locator("body").get_attribute("data-call-state")=="dialing"
            page.wait_for_timeout(1000)
            assert page.locator("body").get_attribute("data-call-state")=="dialing"
            page.wait_for_function("document.body.dataset.callState === 'active'", timeout=5000)
            capture("06-active")
            click("Завершить")
            open_stage(5)
            page.evaluate("window.__playedPack01=[]")
            click("Ответить");page.wait_for_function("document.body.dataset.callState === 'active'", timeout=5000);capture("06-active")
            page.wait_for_function("window.__playedPack01.some(s=>s.endsWith('/01_hello_phone.mp3'))", timeout=7000)
            portrait_before=page.locator(".call-portrait").bounding_box()
            click("Пиньинь")
            assert page.locator(".call-phrase .py").evaluate("(e)=>getComputedStyle(e).visibility")=="hidden"
            assert page.locator(".call-phrase .ru").evaluate("(e)=>getComputedStyle(e).visibility")=="visible"
            click("Перевод")
            assert page.locator(".call-phrase .ru").evaluate("(e)=>getComputedStyle(e).visibility")=="hidden"
            click("Пиньинь");click("Перевод")
            portrait_after=page.locator(".call-portrait").bounding_box()
            assert all(abs(portrait_before[k]-portrait_after[k])<1 for k in ("x","y","width","height"))
            click("Подсказка")
            assert page.locator(".call-hint-card").count()==6
            click("Простые")
            assert page.locator(".call-hint-card:visible").count()==2
            click("Сложнее")
            assert page.locator(".call-hint-card:visible").count()==4
            click("Все")
            click("▶ Подсказка от Панды")
            page.wait_for_function("window.__playedPack01.some(s=>s.endsWith('/12_you_can_say_okay.mp3'))", timeout=7000)
            click("Закрыть");click("Написать / помощь")
            assert page.locator(".call textarea").is_visible()
            click("Закрыть")
            assert not page.locator(".call textarea").is_visible()
            click("Говорить")
            page.evaluate("window.__recognizers.at(-1).onerror({error:'network'})")
            assert page.get_by_role("button",name="Говорить",exact=True).is_enabled()
            assert "не удалось распознать" in page.locator(".call [role=status]").inner_text()
            click("Говорить")
            page.evaluate("window.__recognizers.at(-1).onresult({results:[[{transcript:'忙死了'}]]})")
            assert page.get_by_text("最近忙啥呢？",exact=True).is_visible()
            capture("06-followup")
            click("Завершить")
            click("Позвонить снова")
            assert page.locator("body").get_attribute("data-call-state")=="dialing"
            assert not page.get_by_role("button",name="Говорить",exact=True).is_visible()
            capture("06-dialing")
            click("Отменить звонок")
            page.wait_for_timeout(2800)
            assert page.locator("body").get_attribute("data-call-state")=="ended"
            click("К Street Challenge")
            capture("07-challenge")
            page.locator("#view textarea").fill("马马虎虎。你呢？");click("Проверить")
            assert "Выполнено самостоятельно." in page.get_by_role("status").inner_text()
            click("К итогам");capture("08-recap")
            assert page.get_by_text("忙死了！",exact=True).is_visible()
            click("Завершить урок")
            assert page.get_by_role("button",name="Начать урок").is_visible()
        except Exception as e:
            FAIL.append(f"{width}: {e}")
            page.screenshot(path=str(OUT/f"{width}-failure.png"),full_page=True)
        finally:
            context.close()
    browser.close()
(OUT/"report.json").write_text(json.dumps({"screens":REPORT,"errors":FAIL,"vertical_overflow":[{"screen":x["screen"],"viewport":x["viewport"],"extra_px":x["scrollHeight"]-x["height"]} for x in REPORT if x["scrollHeight"]>x["height"]+1]},ensure_ascii=False,indent=2))
overflows=[x for x in REPORT if x["scrollHeight"]>x["height"]+1]
print(f"Captured {len(REPORT)} screens; failures: {len(FAIL)}; vertical overflow: {len(overflows)}")
for x in overflows:
    print(f"OVERFLOW {x['viewport']} {x['screen']}: +{x['scrollHeight']-x['height']}px")
if FAIL: raise SystemExit("\n".join(FAIL))
