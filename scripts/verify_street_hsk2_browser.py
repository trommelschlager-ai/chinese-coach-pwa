"""Browser regression and screenshots for the isolated Street HSK2 pilot."""
from os import environ
from pathlib import Path
from traceback import format_exc
import json
from playwright.sync_api import sync_playwright

OUT=Path(environ.get("HSK2_REPORT_DIR", "street-hsk2-browser-report"))
OUT.mkdir(parents=True,exist_ok=True)
URL=environ.get("HSK2_TEST_URL", "http://127.0.0.1:4173/panda-street-hsk2-pilot.html")
LABELS=["Новые слова и иероглифы","Ключевые фразы и выражения","Аудирование","Произношение и тоны","Сообщения от панды","Звонок панды","Street Challenge","Моя история и итоги"]
REPORT=[]
FAIL=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path=environ.get("HSK2_CHROMIUM"),
                              args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    for width,height in [(360,640),(393,740),(412,800),(430,932),(1366,768)]:
        context=browser.new_context(viewport={"width":width,"height":height},is_mobile=width<1000,has_touch=width<1000,device_scale_factor=1)
        page=context.new_page()
        page.on("pageerror",lambda e: FAIL.append(str(e)))
        page.set_default_timeout(7000)
        def click(name):
            page.get_by_role("button",name=name,exact=True).first.click(timeout=5000)
        def capture(name):
            page.locator("#view h1, .approved-cover-host, .approved-words-host, .approved-constructions-host, .approved-listening-host, .approved-tones-host, .draft-builder-host").first.wait_for()
            page.evaluate("""() => Promise.all([...document.images,...[...document.querySelectorAll(".approved-cover-host,.approved-words-host,.approved-constructions-host,.approved-listening-host,.approved-tones-host")].flatMap(h=>[...h.shadowRoot.querySelectorAll("img")])].map(i=>i.decode().catch(()=>null)))""")
            sizes=page.evaluate("""() => ({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,images:Array.from(document.images).filter(i=>!i.closest('[hidden]')).map(i=>({src:i.getAttribute('src'),ok:i.complete&&i.naturalWidth>0})),smallButtons:Array.from(document.querySelectorAll('button')).filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height<44).map(b=>b.textContent)})""")
            crops=page.evaluate("""async () => {
                const roots=[document,...Array.from(document.querySelectorAll('#view > div'),host=>host.shadowRoot).filter(Boolean)];
                const images=roots.flatMap(root=>Array.from(root.querySelectorAll('svg image')));
                return Promise.all(images.map(async image=>{
                    const src=image.getAttribute('href')||image.getAttributeNS('http://www.w3.org/1999/xlink','href');
                    try { const img=new Image(); img.src=src; await img.decode(); return {src,ok:img.naturalWidth>0}; }
                    catch { return {src,ok:false}; }
                }));
            }""")
            if name=="06-builder":
                builder=page.locator(".draft-builder-host")
                assert builder.count()==1
                assert builder.locator("img.hero").get_attribute("src").endswith("/builder-banner.webp")
                assert builder.locator("#words .token-py").all_text_contents()==["lèi","wǒ","yǒudiǎn"]
                assert builder.locator("#listen").count()==1
                assert builder.locator("button").evaluate_all("(nodes)=>nodes.filter(n=>n.getClientRects().length).every(n=>n.getBoundingClientRect().height>=43.5)"), "builder touch targets too small"
                ref_ok=builder.locator("img.hero").evaluate("async n=>{await n.decode();return n.naturalWidth===720 && n.naturalHeight>0}")
                assert ref_ok, "original builder artwork unavailable"
            sizes["approvedCrops"]=crops
            if any(not i["ok"] for i in crops): FAIL.append(f"{width} {name}: broken approved illustration")
            REPORT.append({"screen":name,"viewport":[width,height],**sizes})
            if sizes["scrollWidth"]>width+1: FAIL.append(f"{width} {name}: horizontal overflow")
            # All default screens are required to fit the visible mobile viewport.
            # Details and the keyboard are not opened for these baseline captures.
            if sizes["scrollHeight"]>sizes["height"]+1: FAIL.append(f"{width} {name}: vertical overflow +{sizes['scrollHeight']-sizes['height']}px")
            if sizes["smallButtons"]: FAIL.append(f"{width} {name}: small buttons {sizes['smallButtons']}")
            if any(not i["ok"] for i in sizes["images"]): FAIL.append(f"{width} {name}: broken image")
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=str(OUT/f"{width}-{name}.png"),full_page=True,animations="disabled")
        def home():
            page.locator("#home").click()
        def open_stage(i):
            page.evaluate("async i => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).go(i)", i)
        try:
            page.goto(URL)
            capture("00-cover")
            assert page.locator(".approved-cover-host").count()==1
            # The previous green CI accepted a cover with no eight-stage map.
            assert page.locator(".approved-cover-host .lesson-map li").count()==8
            assert page.locator(".approved-cover-host .stage-icon").count()==8
            assert page.locator(".approved-cover-host .lesson-map").evaluate("(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length === 2")
            assert page.locator(".approved-cover-host .lesson-map li").evaluate_all("(els) => els.every(el => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0)")
            assert page.locator(".approved-cover-host .hero .lesson-map").count()==0, "cover map must be outside the clipped hero"
            assert page.locator(".approved-cover-host h1").count()==1
            assert page.locator(".approved-cover-host .reference-hero-crop").get_attribute("viewBox")=="0 104 941 505"
            assert page.locator(".approved-cover-host .reference-hero-crop image").get_attribute("href").endswith("/00-cover.png")
            start=page.get_by_role("button",name="Начать урок")
            assert start.evaluate("(button) => {const r=button.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight+1}")
            assert page.get_by_role("button",name="Начать урок").is_visible()
            assert page.locator(".approved-cover-host img").evaluate_all("(nodes) => nodes.every(n => n.complete && n.naturalWidth > 0)")
            click("Начать урок");capture("01-words")
            assert page.locator(".approved-words-host .words-reference-crop").get_attribute("viewBox")=="0 104 941 386"
            assert page.locator(".approved-words-host .words-reference-crop image").get_attribute("href").endswith("/01-words.png")
            assert page.locator(".approved-words-host .word").count()==6
            assert page.get_by_role("button",name="Письмо: 忙 · 累 · 近").is_visible()
            assert page.locator(".approved-words-host .words").evaluate("(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length === 2"), "word grid must have two columns"
            click("Назад");assert page.get_by_role("button",name="Начать урок").is_visible()
            click("Начать урок")
            first_art=page.locator(".approved-words-host .pic").evaluate_all("(nodes) => nodes.map(n => n.dataset.artKey)")
            assert page.locator(".approved-words-host .hanzi").all_text_contents()==["最近","怎么样","还行","有点","累","忙"]
            click("Страница 2");capture("01-words-page2")
            assert page.locator(".approved-words-host .word").count()==2
            second_art=page.locator(".approved-words-host .pic").evaluate_all("(nodes) => nodes.map(n => n.dataset.artKey)")
            assert page.locator(".approved-words-host .hanzi").all_text_contents()==["不错","工作"]
            art_keys=first_art+second_art
            assert len(art_keys)==8 and all(art_keys) and len(set(art_keys))==8
            assert page.locator(".approved-words-host img.pic").evaluate_all(
                "(images) => images.length===2 && images.every(img => img.naturalWidth>0 && getComputedStyle(img).objectFit==='contain')"
            ), "word art must paint at its native aspect ratio"
            click("Письмо: 忙 · 累 · 近");capture("01-writing")
            click("Вернуться к словам")
            click("Далее");capture("02-overview")
            assert page.locator("body").get_attribute("data-stage")=="1"
            assert page.locator(".approved-constructions-host .phrase").count()==3
            assert page.locator(".approved-constructions-host .note").count()==2
            assert page.locator(".approved-constructions-host .hanzi").all_text_contents()==["你最近怎么样？","还行吧。","忙死了！","死","一会儿"]
            assert not page.locator(".approved-constructions-host .phrase").nth(1).locator(".audio").is_disabled(), "approved reply audio must be playable"
            click("Далее")
            click("Назад");assert page.locator(".approved-constructions-host").count()==1
            click("Далее")
            for n in range(4):
                if n>0: click("Далее")
                capture(f"02-{n+1}")
                assert page.locator(".phrase-step-progress").get_attribute("aria-label")==f"Экран {n+1} из 4"
                assert page.locator(".phrase-step-progress i[data-current=yes]").count()==1
                assert page.locator("header .brand").evaluate("(el) => getComputedStyle(el).backgroundImage.includes('02a-phrases.png')")
                assert page.locator("header .brand").evaluate("""async el => {const src=getComputedStyle(el).backgroundImage.slice(5,-2);const image=new Image();image.src=src;try{await image.decode();return image.naturalWidth===941}catch{return false}}""")

                if n==1:
                    assert page.get_by_text("Умирать, смерть",exact=True).is_visible()
                    assert page.get_by_text("В разговоре",exact=True).is_visible()
                    player=page.locator(".secret-example .secret-play")
                    assert player.is_visible()
                    assert player.evaluate("(button) => {const {width,height}=button.getBoundingClientRect();return width<=52&&height<=52}"), "speaker crop must stay inside its button"

                    panda=page.locator(".secret-panda-art")
                    assert panda.count()==1 and panda.get_attribute("viewBox")=="0 570 335 360"
                    assert panda.locator("image").get_attribute("href").endswith("/02b-secrets.png")
                    assert player.evaluate("""button => {
                        const audio = button.getBoundingClientRect();
                        const notes = button.parentElement.querySelector('summary').getBoundingClientRect();
                        const footer = document.querySelector('main > .nav').getBoundingClientRect();
                        return notes.bottom <= audio.top && audio.bottom <= footer.top;
                    }"""), "example controls must fit above the navigation"
                    assert page.locator(".secret-tabs [aria-current=step]").inner_text()=="Секреты речи"
                    page.locator(".secret-tabs").get_by_role("button",name="Фразы",exact=True).click()
                    assert page.locator("body").get_attribute("data-substep")=="0"
                    click("Далее")
                    assert page.locator("body").get_attribute("data-substep")=="1"
                    page.locator(".secret-notes summary").click()
                    assert page.locator(".secret-notes").get_attribute("open") is not None
                    page.locator(".secret-notes summary").click()
                if n==2:
                    click("累")
                    assert page.get_by_role("status").get_by_text("Попробуй другое слово.").is_visible()
                    for word in ["我","有点","累"]: click(word)
                    assert page.get_by_text("我有点累。",exact=True).is_visible()
                    click("Сбросить")
                    assert page.get_by_text("Нажимай на слова",exact=True).is_visible()
                if n==3:
                    panda=page.locator(".practice-panda")
                    assert panda.count()==1 and panda.get_attribute("viewBox")=="0 425 285 365"
                    assert panda.locator("image").get_attribute("href").endswith("/02d-practice.png")
                    assert page.get_by_text("Варианты ответа",exact=True).is_visible()
                    click("Написать")
                    field=page.get_by_role("textbox",name="Ответ на китайском")
                    field.fill("我有点累。")
                    click("Проверить")
                    assert page.get_by_role("status").get_by_text("Состояние понято.").is_visible()
                    field.fill("北京")
                    click("Проверить")
                    assert page.get_by_role("status").get_by_text("Пока не удалось подтвердить смысл.",exact=False).is_visible()
            click("Далее");capture("03-listening")
            assert page.locator("body").get_attribute("data-stage")=="2"
            assert page.locator(".approved-listening-host .choice").count()==3
            assert page.locator(".approved-listening-host .choice .ru").all_text_contents()==["Я немного устал.","Я немного занят.","У меня всё хорошо."]
            assert not page.locator(".approved-listening-host .transcript").is_visible()
            assert page.locator(".approved-listening-host .choice[data-answer=B]").is_disabled()
            click("Скорость воспроизведения")
            assert page.locator(".approved-listening-host #speed").inner_text()=="×0.9"
            click("Не воспроизводится? Открыть текст")
            assert page.locator(".approved-listening-host .transcript").is_visible()
            page.locator(".approved-listening-host .choice[data-answer=B]").click()
            assert page.locator(".approved-listening-host .choice[data-answer=B]").get_attribute("data-state")=="correct"
            assert page.evaluate("!JSON.parse(localStorage.getItem('panda-street-hsk2-lesson1-flow')||'{}').listening")
            click("Далее")
            assert page.locator("body").get_attribute("data-stage")=="3"
            capture("04-tones")
            assert page.locator(".approved-tones-host .tone").count()==4
            assert page.locator(".approved-tones-host .tone span").all_text_contents()==["wǒ","yǒu","diǎn","máng"]
            assert page.locator(".approved-tones-host .tone").evaluate_all("(nodes)=>nodes.map(n=>n.dataset.lexicalTone)")==["3","3","3","2"]
            assert page.locator(".approved-tones-host .tone-guide").inner_text()=="График тонов"
            assert page.locator(".approved-tones-host .brand-art").get_attribute("src").endswith("/tones-banner.webp")
            assert page.locator(".approved-tones-host .hanzi").inner_text()=="我有点忙。"
            assert page.locator(".approved-tones-host .score").inner_text()=="Здесь появится твоя запись."
            click("Скорость эталона")
            assert page.locator(".approved-tones-host .rate").get_attribute("aria-pressed")=="true"
            click("Подробный разбор")
            assert "Акустическая оценка не подключена" in page.locator(".approved-tones-host .tone-chart-note").inner_text()
            click("Другой пример")
            assert page.locator(".approved-tones-host .hanzi").inner_text()=="最近怎么样？"
            assert page.locator(".approved-tones-host .tone span").all_text_contents()==["zuì","jìn","zěn","me","yàng"]
            assert page.locator(".approved-tones-host .tone").evaluate_all("(nodes)=>nodes.map(n=>n.dataset.lexicalTone)")==["4","4","3","0","4"]
            assert page.locator(".approved-tones-host .tone[data-lexical-tone='0'] svg circle").count()==1
            click("Вернуться к основной фразе")
            assert page.locator(".approved-tones-host .hanzi").inner_text()=="我有点忙。"
            click("Далее")
            assert page.locator("body").get_attribute("data-stage")=="4"
            capture("05-messages")
            assert page.locator(".message-stage strong").inner_text()=="5/8"
            assert page.locator(".message-dots i").count()==8
            assert page.locator(".message-controls > button").count()==3
            assert page.get_by_role("button",name="Пропустить").is_visible()
            assert page.locator(".message-learner").get_attribute("data-sent") is None
            assert page.get_by_role("button",name="Прослушать сообщение").is_enabled()
            reply=page.get_by_role("textbox",name="Ответ Панде")
            assert not reply.is_visible()
            model=page.locator(".message-learner")
            assert model.get_by_text("Пример ответа",exact=True).is_visible()
            assert model.get_by_text("你先忙吧！",exact=True).is_visible()
            example=page.locator(".message-example").get_by_text("你先忙吧！",exact=True)
            assert not example.is_visible()
            page.locator("summary").get_by_text("Подсказка",exact=True).click()
            assert example.is_visible()
            click("Написать")
            reply.fill("你先忙吧！")
            click("Отправить")
            assert page.get_by_role("status").get_by_text("Ответ подходит.").is_visible()
            assert page.locator(".message-learner-text").inner_text()=="你先忙吧！"
            assert page.locator(".message-learner").get_attribute("data-sent")=="yes"
            assert not reply.is_visible(), "accepted reply should leave the message bubble visible and close the editor"
            click("Написать")
            assert reply.input_value()=="你先忙吧！", "reopening the editor should preserve the reply"
            click("К звонку");capture("05-incoming")
            assert page.locator(".call-portrait .call-panda-image").evaluate("(img) => img.naturalWidth===941 && img.naturalHeight===748")
            assert page.locator(".call-incoming-actions .street-call-glyph").evaluate_all("(images) => images.length===2 && images.every(img => img.naturalWidth>0)")
            assert page.get_by_role("button",name="Позвонить самому").is_visible()
            click("Ответить");capture("06-active")
            assert page.locator(".call-portrait .call-panda-image").evaluate("(img) => img.naturalWidth===941 && img.naturalHeight===657")
            assert page.locator(".call-controls .street-call-glyph").evaluate_all("(images) => images.length===3 && images.every(img => img.naturalWidth>0)")
            assert page.locator(".call-timer").is_visible()
            assert page.locator(".call-controls button").count()==3
            assert page.locator(".call-repeat").count()==1
            assert page.locator(".call-controls .hang").evaluate("""el => {
                const style=getComputedStyle(el), button=el.getBoundingClientRect();
                const row=el.parentElement.getBoundingClientRect();
                return style.gridColumnStart==="1" && style.gridColumnEnd==="-1" &&
                    Math.abs((button.left+button.right)-(row.left+row.right))<=2;
            }"""), "hang-up button should occupy its own centered row"
            pinyin=page.locator(".call-phrase .py")
            assert pinyin.is_visible()
            click("Показать или скрыть пиньинь")
            assert not pinyin.is_visible()
            click("Показать или скрыть перевод")
            assert not page.locator(".call-phrase .ru").is_visible()
            portrait = page.locator(".call-portrait")
            before_reply = portrait.bounding_box()
            assert before_reply, "active portrait must have a visible frame"
            click("Написать");page.locator(".call textarea").fill("忙死了")
            writing_reply = portrait.bounding_box()
            click("Отправить")
            assert page.get_by_text("你在忙什么呢？",exact=True).is_visible()
            after_reply = portrait.bounding_box()
            for frame in (writing_reply, after_reply):
                assert frame and all(abs(frame[key] - before_reply[key]) <= 1 for key in ("x", "width", "height")), "portrait resized during the call"
            assert not page.locator(".call-phrase .py").is_visible()
            assert not page.locator(".call-phrase .ru").is_visible()
            click("Показать или скрыть перевод")
            assert page.locator(".call-phrase .ru").is_visible()
            click("Показать или скрыть пиньинь")
            assert page.locator(".call-phrase .py").is_visible()
            capture("06-followup")
            click("Завершить")
            click("К конструктору")
            capture("06-builder")
            # Stage 6 uses the original artwork with live controls, not a flattened screenshot.
            builder=page.locator(".draft-builder-host")
            assert builder.locator(".builder-title .puzzle-art").count()==1
            assert builder.locator(".nav-count").inner_text()=="1 / 3"
            assert builder.locator("#help").get_attribute("aria-expanded")=="false"
            assert not builder.locator("#hint").is_visible()
            click("Подсказка")
            assert builder.locator("#hint").is_visible()
            assert builder.locator("#help").get_attribute("aria-expanded")=="true"
            click("Подсказка")
            assert not builder.locator("#hint").is_visible()
            assert builder.locator("#slots").evaluate("(el) => el.getBoundingClientRect().top") < builder.locator(".task-prompt").evaluate("(el) => el.getBoundingClientRect().top")
            assert builder.locator("#words").evaluate("(el) => el.getBoundingClientRect().top") > builder.locator("#help").evaluate("(el) => el.getBoundingClientRect().top")
            for exercise, words in enumerate([("我","有点","累"),("我","有点","忙"),("你","最近","怎么样")]):
                for position, word in enumerate(words):
                    tile=builder.get_by_role("button",name=word,exact=True)
                    if width>=1000 and exercise==0 and position==0:
                        tile.focus()
                        tile.press("Enter")
                        assert builder.locator(".word:focus").count()==1, "keyboard focus lost after selecting a word"
                    else:
                        tile.click()
                click("Проверить")
                assert "Правильно" in page.locator(".draft-builder-host #status").inner_text()
                click("К Street Challenge" if words[0]=="你" else "Далее →")
            capture("07-challenge")
            assert page.locator(".challenge-scene img").get_attribute("src").endswith("/challenge-scene.webp")
            assert page.locator(".challenge-icon").count()==4
            assert page.locator(".challenge-icon").first.evaluate("""async el => {const src=getComputedStyle(el).backgroundImage.slice(5,-2);const image=new Image();image.src=src;try{await image.decode();return image.naturalWidth===192&&image.naturalHeight===48}catch{return false}}""")
            assert page.locator(".challenge-progress-dots i").count()==8
            assert page.locator(".challenge-progress-dots i[data-state=current]").count()==1
            assert page.locator(".challenge-mic svg.challenge-native-mic").count()==1
            assert page.get_by_role("button",name="Говорить",exact=True).is_visible()
            assert page.get_by_role("button",name="Написать",exact=True).is_visible()
            assert page.get_by_role("button",name="Подсказка",exact=True).is_visible()
            assert not page.locator("#view textarea").is_visible()
            click("Написать")
            assert page.get_by_role("textbox",name="Ответ для Street Challenge").is_visible()
            page.locator("#view textarea").fill("马马虎虎。你呢？");click("Проверить")
            assert "Выполнено самостоятельно." in page.get_by_role("status").inner_text()
            page.locator("#view textarea").fill("");click("Проверить")
            assert "Скажи или напиши ответ." in page.get_by_role("status").inner_text()
            page.locator("#view textarea").fill("北京");click("Проверить")
            assert "Не все части ответа понятны." in page.get_by_role("status").inner_text()
            click("К итогам");capture("08-recap")
            assert page.locator(".recap-scene img").get_attribute("src").endswith("/recap-scene.webp")
            if height>=720:
                assert page.locator(".recap-topic").is_visible()
                assert page.locator(".recap-actions").evaluate("(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length === 1"), "recap action cards must be stacked as in the reference"
                assert page.locator(".recap-scene").evaluate("(el) => el.getBoundingClientRect().height >= 100"), "recap illustration too small"
            assert page.locator(".recap-actions > details").count()==3
            assert page.locator(".recap-progress-dots i").count()==8
            assert page.locator(".recap-stage").inner_text()=="8/8"
            assert page.locator("#view > h1").evaluate("(el) => getComputedStyle(el, '::before').backgroundImage.includes('08-recap.png')"), "recap title must use original book artwork"
            assert page.locator("#nav button.green").evaluate("(el) => getComputedStyle(el, '::before').backgroundImage.includes('08-recap.png')"), "finish button must use original flag artwork"
            assert page.locator("#nav").evaluate("""el => {
                const back=el.querySelector('button:first-child').getBoundingClientRect();
                const progress=el.querySelector('.recap-progress').getBoundingClientRect();
                const finish=el.querySelector('button.green').getBoundingClientRect();
                return Math.abs(back.top-progress.top)<20 && finish.top>=Math.max(back.bottom,progress.bottom)-1 && finish.width>=back.width+progress.width;
            }"""), "recap navigation must place back and progress above the full-width finish button"
            assert page.locator(".recap-actions > details > summary").evaluate_all(
                """els => els.length === 3 && els.every(el => getComputedStyle(el, '::before').backgroundImage.includes('08-recap.png')) && new Set(els.map(el => getComputedStyle(el, '::before').backgroundPosition)).size === 3"""
            ), "recap actions must use three distinct original reference icon crops"


            assert "马马虎虎。" in page.locator(".recap-story .zh").first.inner_text()
            assert "По ответу в Street Challenge" in page.locator(".recap-story").inner_text()
            assert not page.get_by_text("忙死了！",exact=True).is_visible()
            page.get_by_text("История из звонка",exact=True).click()
            assert page.get_by_text("忙死了！",exact=True).is_visible()
            page.get_by_text("История из звонка",exact=True).click()
            page.get_by_text("Разбор ошибок",exact=True).click()
            assert "Оценка тонов пока недоступна" in page.locator(".recap-actions details[open]").inner_text()
            page.get_by_text("Мой прогресс",exact=True).click()
            assert "Street Challenge: выполнен самостоятельно" in page.locator(".recap-actions details[open]").inner_text()
            assert page.locator(".recap-actions details[open]").count()==1
            page.get_by_text("Мой прогресс",exact=True).click()
            before=page.evaluate("JSON.parse(localStorage.getItem('panda-street-hsk2-lesson1-flow'))")
            assert before["mission"] and before["said"] and before["builder"]["total"]==3
            assert not before["listening"], "text-assisted listening must not be credited as audio"
            click("Завершить урок")
            assert page.get_by_role("button",name="Начать урок").is_visible()
            page.reload()
            assert page.get_by_role("button",name="Начать урок").is_visible()
            assert page.evaluate("JSON.parse(localStorage.getItem('panda-street-hsk2-lesson1-flow'))")==before
            open_stage(4)
            assert page.locator(".message-learner-text").inner_text()=="你先忙吧！"
            open_stage(7)
            capture("08-recap-empty")
            page.get_by_text("Мой прогресс",exact=True).click()
            assert "Street Challenge: ранее выполнен" in page.locator(".recap-actions details[open]").inner_text()
            assert "Конструктор: 3" in page.locator(".recap-actions details[open]").inner_text()
            assert "Пока нет подтверждённых ответов для рассказа" in page.locator(".recap-story").inner_text()
        except Exception as e:
            FAIL.append(f"{width}: {format_exc()}")
            page.screenshot(path=str(OUT/f"{width}-failure.png"),full_page=True)
        finally:
            context.close()
    # Separate deterministic test: simulate browser audio and ASR lifecycle, not
    # microphone acoustics or the quality of the actual MP3 recordings.
    context=browser.new_context(viewport={"width":393,"height":740},is_mobile=True,has_touch=True)
    page=context.new_page()
    try:
        page.add_init_script("""(() => {
          window.__callAudioStarts=[];
          window.__callMicStarts=0;
          window.__callMicAborts=0;
          window.__callMicStops=0;
          window.__ringNotes=0;
          window.__ringCloses=0;
          window.AudioContext=class {
            constructor(){this.state='suspended';this.currentTime=0;this.destination={};}
            resume(){this.state='running';return Promise.resolve();}
            close(){this.state='closed';window.__ringCloses++;return Promise.resolve();}
            createOscillator(){return {frequency:{},connect(){},disconnect(){},start(){window.__ringNotes++;},stop(){}};}
            createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
          };
          window.Audio=class {
            constructor(src){this.src=src;}
            play(){window.__callAudioStarts.push(this.src);window.__lastAudio=this;this.onplaying?.();return Promise.resolve();}
            pause(){this.onpause?.();}
          };
          window.SpeechRecognition=class {
            start(){window.__callMicStarts++;window.__lastRecognizer=this;}
            abort(){window.__callMicAborts++;this.onend?.();}
            stop(){window.__callMicStops++;this.onend?.();}
          };
        })();""")
        # Explicit missing-file scenario; production must still ask the next question.
        page.route("**/panda-street-hsk2-audio/L01-037.mp3",lambda route: route.fulfill(status=404,body=""))
        page.clock.install()
        page.goto(URL)
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
        page.clock.run_for(2500)
        assert page.evaluate("window.__ringNotes")>=4, "incoming ringtone did not repeat"
        page.get_by_role("button",name="Ответить",exact=True).click()
        ring_notes=page.evaluate("window.__ringNotes")
        page.clock.run_for(1500)
        assert page.evaluate("window.__ringCloses")==1, "answer did not stop ringtone"
        assert page.evaluate("window.__ringNotes")==ring_notes, "ringtone continued after answering"
        page.wait_for_function("window.__callAudioStarts.length>0",timeout=5000)
        assert page.evaluate("window.__callAudioStarts.length")>0, "automatic question did not start"
        assert page.locator(".street-face-patch").count()==0, "rejected artificial face deformation returned"
        assert page.locator("body").get_attribute("data-audio-playing")=="yes"
        page.evaluate("window.__lastAudio.onwaiting?.()")
        assert page.locator("body").get_attribute("data-audio-playing")=="no"
        page.evaluate("window.__lastAudio.onplaying?.()")
        assert page.locator("body").get_attribute("data-audio-playing")=="yes"
        page.emulate_media(reduced_motion="reduce")
        assert page.locator(".street-face-patch").count()==0
        page.emulate_media(reduced_motion="no-preference")
        page.evaluate("window.__lastAudio.onended?.()")
        if page.locator("body").get_attribute("data-audio-playing")=="yes":
            page.evaluate("window.__lastAudio.onended?.()")
        assert page.locator("body").get_attribute("data-audio-playing")=="no"
        page.locator("#home").click()
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
        page.get_by_role("button",name="Ответить",exact=True).click()
        page.get_by_role("button",name="Написать",exact=True).click()
        page.evaluate("window.__callAudioStarts.length=0")
        page.clock.run_for(1500)
        assert page.evaluate("window.__callAudioStarts.length")==0, "delayed audio interrupted typing"
        page.locator("#home").click()
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
        page.get_by_role("button",name="Ответить",exact=True).click()
        page.get_by_role("button",name="Говорить",exact=True).click()
        page.evaluate("window.__callAudioStarts.length=0")
        page.clock.run_for(1500)
        assert page.evaluate("window.__callMicStarts")==1, "simulated microphone did not start"
        assert page.evaluate("window.__callAudioStarts.length")==0, "delayed audio interrupted microphone"
        assert page.locator(".street-face-patch").count()==0
        assert page.locator("body").get_attribute("data-audio-playing")=="no"
        page.get_by_role("button",name="Послушать Панду",exact=True).click()
        assert page.evaluate("window.__callMicAborts")==1, "replay did not abort microphone"
        assert page.locator("body").get_attribute("data-listening")=="no"
        page.evaluate("window.__lastRecognizer.onresult({results:[[{transcript:'迟到的结果'}]]})")
        assert page.locator(".call textarea").input_value()!="迟到的结果", "late recognition replaced learner input"
        page.get_by_role("button",name="Говорить",exact=True).click()
        stop=page.get_by_role("button",name="Стоп",exact=True)
        assert stop.get_attribute("data-recording")=="true"
        stop.click()
        assert page.evaluate("window.__callMicStops")==1, "stop did not finish recognition"
        assert page.get_by_role("button",name="Говорить",exact=True).is_enabled()
        page.get_by_role("button",name="Подсказка",exact=True).click()
        page.get_by_role("button",name="Скорость ×1.0",exact=True).click()
        page.get_by_role("button",name="Выключить звук",exact=True).click()
        page.get_by_role("button",name="Закрыть подсказки",exact=True).click()
        page.get_by_role("button",name="Послушать Панду",exact=True).click()
        assert page.evaluate("window.__lastAudio.playbackRate===0.9 && window.__lastAudio.muted")
        page.get_by_role("button",name="Подсказка",exact=True).click()
        page.get_by_role("button",name="Включить звук",exact=True).click()
        page.get_by_role("button",name="Скорость ×0.9",exact=True).click()
        page.get_by_role("button",name="Закрыть подсказки",exact=True).click()
        page.get_by_role("button",name="Написать",exact=True).click()
        page.locator(".call textarea").fill("你呢？")
        page.evaluate("window.__stablePortrait=document.querySelector('.call-portrait');window.__stableTimer=document.querySelector('.call-timer')")
        page.get_by_role("button",name="Отправить",exact=True).click()
        assert page.evaluate("window.__stablePortrait===document.querySelector('.call-portrait') && window.__stableTimer===document.querySelector('.call-timer')"), "call shell recreated after reply"
        assert page.locator(".call-response").get_by_text("我挺好的，谢谢！",exact=True).is_visible()
        assert page.locator(".call-response").get_by_text("Ответ пока доступен только по тексту.",exact=True).is_visible() or page.get_by_role("button",name="Послушать ответ Панды",exact=True).is_visible()
        assert page.locator(".call-phrase").get_by_text("最近怎么样？",exact=True).is_visible()
        page.get_by_role("button",name="Написать",exact=True).click()
        page.locator(".call textarea").fill("再见")
        page.get_by_role("button",name="Отправить",exact=True).click()
        assert page.get_by_text("好，我们下次再聊吧！",exact=True).is_visible()
        assert page.locator("body").get_attribute("data-call-state")=="ended"
        page.locator("#home").click()
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
        page.clock.run_for(100)
        page.get_by_role("button",name="Отклонить",exact=True).click()
        ring_notes=page.evaluate("window.__ringNotes")
        page.clock.run_for(3000)
        assert page.evaluate("window.__ringNotes")==ring_notes, "ringtone continued after decline"
        assert page.locator("body").get_attribute("data-stage")=="5", "declined call did not open constructor"
        builder=page.locator(".draft-builder-host")
        builder.get_by_role("button",name="Говорить",exact=True).click()
        page.evaluate("window.__lastRecognizer.onresult({results:[[{transcript:'我有点累'}]]});window.__lastRecognizer.onend()")
        assert builder.get_by_role("textbox",name="Распознанный текст").input_value()=="我有点累"
        builder.get_by_role("button",name="Сверить текст").click()
        assert "Тоны не оценивались" in builder.locator(".voice-status").inner_text()
        assert builder.locator("#next").is_disabled(), "ASR must not bypass sentence assembly"
        builder.get_by_role("button",name="Говорить",exact=True).click()
        page.evaluate("window.__oldBuilderRecognizer=window.__lastRecognizer")
        builder.get_by_role("button",name="Назад",exact=True).click()
        assert page.locator("body").get_attribute("data-stage")=="4", "constructor back did not return to dialogue"
        assert page.locator("body").get_attribute("data-listening")=="no", "builder microphone not cancelled on leave"
        page.evaluate("window.__oldBuilderRecognizer.onresult({results:[[{transcript:'迟到的结果'}]]})")
        assert page.locator(".draft-builder-host").count()==0
        page.locator("#home").click()
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
        page.clock.run_for(19000)
        ring_notes=page.evaluate("window.__ringNotes")
        page.clock.run_for(5000)
        assert page.evaluate("window.__ringNotes")==ring_notes, "ringtone exceeded duration limit"
        print("Call lifecycle: simulated ringtone, typing, microphone and replay checks passed")
    except Exception as e:
        FAIL.append(f"call audio cancellation: {e}")
        page.screenshot(path=str(OUT/"call-audio-cancellation-failure.png"),full_page=True)
    finally:
        context.close()
    # Positive-path test with actual uploaded MP3 bytes and browser decoding.
    # Muting output in headless CI avoids noise; no claim about phone acoustics.
    context=browser.new_context(viewport={"width":393,"height":740},is_mobile=True,has_touch=True)
    page=context.new_page()
    page.on("pageerror",lambda e: FAIL.append(str(e)))
    try:
        page.add_init_script("""(() => {
          const OriginalAudio=window.Audio;
          window.__realCallAudio=[];
          window.Audio=class extends OriginalAudio {
            constructor(src){
              super(src);this.muted=true;
              const info={src,started:false,ended:false,error:false,rate:1,duration:null};
              window.__realCallAudio.push(info);
              this.addEventListener('playing',()=>{info.started=true;info.rate=this.playbackRate;info.duration=this.duration;});
              this.addEventListener('ended',()=>{info.ended=true;});
              this.addEventListener('error',()=>{info.error=true;});
            }
          };
        })();""")
        page.goto(URL)
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).openLessonCall()")
        page.get_by_role("button",name="Ответить",exact=True).click()
        page.wait_for_function("window.__realCallAudio?.length>=2 && window.__realCallAudio[1].started",timeout=20000)
        audio=page.evaluate("window.__realCallAudio")
        assert audio[0]["src"].startswith("blob:"), "first clip must be the hash-verified greeting"
        assert audio[0]["started"] and audio[0]["ended"] and not audio[0]["error"], "greeting did not decode and finish"
        assert abs(audio[0]["duration"]-2.016)<0.15, "unexpected greeting duration"
        assert audio[0]["rate"]==1, "approved greeting must not be slowed down again"
        assert audio[1]["src"].endswith("/05.mp3"), "the approved opening question must follow the greeting"
        assert audio[1]["rate"]==1 and not audio[1]["error"]
        page.wait_for_function("window.__realCallAudio[1]?.ended",timeout=10000)
        hint_play=page.get_by_role("button",name="Прослушать 你可以说：还行。",exact=True)
        assert not hint_play.is_visible()
        page.get_by_role("button",name="Подсказка",exact=True).click()
        assert page.get_by_text("你可以说：还行。",exact=True).is_visible()
        hint_play.click()
        page.wait_for_function("window.__realCallAudio[2]?.ended",timeout=10000)
        hint_audio=page.evaluate("window.__realCallAudio[2]")
        assert hint_audio["src"].endswith("/12_you_can_say_okay.mp3") and hint_audio["started"] and not hint_audio["error"]
        assert page.get_by_text("你可以说：我有点累。",exact=True).is_visible()
        assert page.locator(".call-hints-list .call-hint-row").count()>=7
        page.get_by_role("button",name="Прослушать 你可以说：我有点累。",exact=True).click()
        page.wait_for_function("window.__realCallAudio[3]?.ended",timeout=10000)
        tired_audio=page.evaluate("window.__realCallAudio[3]")
        assert tired_audio["src"].endswith("/13_you_can_say_tired.mp3") and tired_audio["started"] and not tired_audio["error"]
        page.get_by_role("button",name="Закрыть подсказки",exact=True).click()
        assert not page.locator(".call-help").is_visible()
        page.get_by_role("button",name="Написать",exact=True).click()
        page.get_by_role("textbox",name="Ответ Панде").fill("我有点累。")
        page.get_by_role("button",name="Отправить",exact=True).click()
        assert page.get_by_text("为什么有点累？",exact=True).is_visible()
        page.wait_for_function("window.__realCallAudio[4]?.ended",timeout=10000)
        followup=page.evaluate("window.__realCallAudio[4]")
        assert followup["src"].endswith("/L01-029.mp3") and followup["started"] and not followup["error"]
        page.get_by_role("button",name="Завершить",exact=True).click()
        assert page.locator("body").get_attribute("data-audio-playing")=="no"
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).go(2)")
        page.get_by_role("button",name="Воспроизвести фразу",exact=True).click()
        page.wait_for_function("window.__realCallAudio[5]?.ended",timeout=10000)
        assert page.evaluate("window.__realCallAudio[5].src.endsWith('/01.mp3') && !window.__realCallAudio[5].error")
        page.locator(".approved-listening-host .choice[data-answer=B]").click()
        assert page.evaluate("JSON.parse(localStorage.getItem('panda-street-hsk2-lesson1-flow')).listening")
        page.get_by_role("button",name="К диалогу",exact=True).click()
        page.get_by_role("button",name="Воспроизвести диалог",exact=True).click()
        page.wait_for_function("window.__realCallAudio[7]?.ended",timeout=12000)
        listening=page.evaluate("window.__realCallAudio.slice(6)")
        assert [x["src"].split("/")[-1] for x in listening]==["05.mp3","06.mp3"]
        assert all(x["started"] and x["ended"] and not x["error"] for x in listening)
        page.locator(".approved-listening-host .choice[data-answer=B]").click()
        assert page.evaluate("JSON.parse(localStorage.getItem('panda-street-hsk2-lesson1-flow')).listening")
        page.get_by_role("button",name="Далее",exact=True).click()
        page.get_by_role("button",name="Слушать образец",exact=False).click()
        page.wait_for_function("window.__realCallAudio[8]?.ended",timeout=10000)
        example=page.evaluate("window.__realCallAudio[8]")
        assert example["src"].endswith("/01.mp3") and example["started"] and not example["error"]
        page.locator(".approved-tones-host #mic").click()
        page.wait_for_function("document.querySelector('.approved-tones-host').shadowRoot.querySelector('#mic').dataset.recording === 'true'")
        page.wait_for_timeout(350)
        page.locator(".approved-tones-host #mic").click()
        page.wait_for_function("""() => document.querySelector('.approved-tones-host').shadowRoot.querySelector('#recorded').src.startsWith('blob:')""")
        page.locator(".approved-tones-host .record-preview").click()
        page.wait_for_function("""() => {const audio=document.querySelector('.approved-tones-host').shadowRoot.querySelector('#recorded');return audio.currentTime>0 && !audio.error}""")
        page.get_by_role("button",name="Скорость эталона",exact=True).click()
        page.get_by_role("button",name="Слушать образец",exact=True).click()
        page.wait_for_function("window.__realCallAudio[9]?.started",timeout=10000)
        assert page.evaluate("window.__realCallAudio[9].rate")==.9
        page.evaluate("async () => (await import('./assets/panda-street-hsk2-lesson1-flow.mjs')).go(1)")
        for _ in range(2):
            page.get_by_role("button",name="Далее",exact=True).click()
        page.get_by_role("button",name="Прослушать пример: 忙死了！",exact=True).click()
        page.wait_for_function("window.__realCallAudio[10]?.ended",timeout=10000)
        secret_audio=page.evaluate("window.__realCallAudio[10]")
        assert secret_audio["src"].endswith("/L01-014.mp3") and secret_audio["started"] and not secret_audio["error"]
        print("Real browser media: verified MP3 playback and MediaRecorder with a simulated input device")
    except Exception as e:
        FAIL.append(f"real lesson media playback: {e}")
        page.screenshot(path=str(OUT/"real-lesson-media-failure.png"),full_page=True)
    finally:
        context.close()
    browser.close()
(OUT/"report.json").write_text(json.dumps({"screens":REPORT,"errors":FAIL,"vertical_overflow":[{"screen":x["screen"],"viewport":x["viewport"],"extra_px":x["scrollHeight"]-x["height"]} for x in REPORT if x["scrollHeight"]>x["height"]+1]},ensure_ascii=False,indent=2))
overflows=[x for x in REPORT if x["scrollHeight"]>x["height"]+1]
print(f"Captured {len(REPORT)} screens; failures: {len(FAIL)}; vertical overflow: {len(overflows)}")
for x in overflows:
    print(f"OVERFLOW {x['viewport']} {x['screen']}: +{x['scrollHeight']-x['height']}px")

# Export a self-contained side-by-side review. A comparison is not approval.
from html import escape
from shutil import copyfile
ref_root=Path("docs/design-lock/references")
ref_out=OUT/"references"
ref_out.mkdir(exist_ok=True)
pairs={
 "00-cover":("01","00-cover.png"),"01-words":("01","01-words.png"),"01-words-page2":("01","01-words.png"),
 "02-1":("01","02a-phrases.png"),"02-2":("01","02b-secrets.png"),"02-3":("01","02c-builder.png"),"02-4":("01","02d-practice.png"),
 "03-listening":("01","03-listening.png"),"04-tones":("01","04-tones.png"),"05-messages":("02","05-messages.png"),
 "05-incoming":("02","06a-incoming.png"),"06-active":("02","06b-active.png"),"06-builder":("01","02c-builder.png"),
 "07-challenge":("02","07-challenge.png"),"08-recap-empty":("02","08-recap.png")}
# Require the complete mobile comparison matrix, independently of interaction checks.
# A complete matrix is evidence availability only, never visual approval.
visual_widths=(360,393,412,430,1366)
comparison_rows=[]
for screen,(part,name) in pairs.items():
    source=ref_root/f"hsk2-v1-part-{part}"/name
    for width in visual_widths:
        shot=OUT/f"{width}-{screen}.png"
        exists=source.is_file() and source.stat().st_size>0
        captured=shot.is_file() and shot.stat().st_size>0
        comparison_rows.append({
            "screen":screen,"width":width,"reference":name,
            "reference_available":exists,"capture_available":captured,
            "reference_kind":"proxy" if screen in ("06-builder","01-words-page2") else "direct",
            "visual_verdict":"pending" if exists and captured else "missing_evidence"
        })
        if not (exists and captured):
            FAIL.append(f"{width} {screen}: incomplete visual comparison evidence")
(OUT/"visual-coverage.json").write_text(json.dumps({
    "commit":environ.get("GITHUB_SHA","local"),
    "expected_pairs":len(pairs)*len(visual_widths),
    "available_pairs":sum(r["reference_available"] and r["capture_available"] for r in comparison_rows),
    "direct_pairs":sum(r["reference_kind"]=="direct" for r in comparison_rows),
    "available_direct_pairs":sum(r["reference_kind"]=="direct" and r["reference_available"] and r["capture_available"] for r in comparison_rows),
    "visual_approval":False,"pairs":comparison_rows
},ensure_ascii=False,indent=2),encoding="utf-8")
# Use the same displayed width and preserve native aspect ratios. The
# bottom of a taller viewport remains visible in the difference layer.
sections=[]
for screen,(part,name) in pairs.items():
    source=ref_root/f"hsk2-v1-part-{part}"/name
    captures=sorted(OUT.glob(f"*-{screen}.png"))
    if source.is_file():
        copyfile(source,ref_out/name)
    reference=f"references/{escape(name)}"
    comparison=""
    mobile=OUT/f"393-{screen}.png"
    if source.is_file() and mobile.is_file():
        actual=escape(mobile.name)
        comparison=f'''<div class="row">
<figure><img src="{reference}" alt="Утверждённый эталон"><figcaption>Эталон</figcaption></figure>
<figure><img src="{actual}" alt="Скриншот приложения 393 × 740"><figcaption>Приложение · 393 × 740</figcaption></figure>
<figure><div class="difference"><img src="{actual}" alt=""><img src="{reference}" alt="Карта различий"></div>
<figcaption>Карта различий · одинаковая ширина, выравнивание сверху</figcaption></figure></div>'''
    other=" · ".join(f'<a href="{escape(p.name)}">{escape(p.name.split("-",1)[0])} px</a>' for p in captures)
    sections.append(f'<section><h2>{escape(name)} / {escape(screen)}</h2>{comparison}<p>{other}</p></section>')
unmatched=[p for p in sorted(OUT.glob("*.png")) if p.name.split("-",1)[-1] not in {k+".png" for k in pairs}]
sections.append('<section><h2>Дополнительные состояния урока</h2><div class="row">'+''.join(f'<figure><img src="{escape(p.name)}"><figcaption>{escape(p.name)}</figcaption></figure>' for p in unmatched)+'</div></section>')
(OUT/"visual-review.html").write_text('''<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Panda Street HSK2 · визуальная проверка</title>
<style>
body{font:16px system-ui;background:#f5eee4;color:#35271a;margin:24px}
.row{display:grid;grid-template-columns:repeat(3,minmax(0,393px));gap:10px}
figure{margin:0;min-width:0}img{display:block;width:100%;height:auto}
section{border-bottom:1px solid #c8b49a;padding:20px 0}
figcaption{overflow-wrap:anywhere}.difference{position:relative;isolation:isolate;background:#000}
.difference img+img{position:absolute;inset:0 auto auto 0;mix-blend-mode:difference}
@media(max-width:600px){body{margin:8px}figcaption{font-size:12px}}
</style><h1>Panda Street HSK2 · эталоны и скриншоты</h1>
<p>Карта показывает все различия, включая динамические данные и неодинаковую высоту экранов. Дополнительный экран слов и отдельный конструктор используют ближайшие эталоны. Визуальная приёмка остаётся открытой.</p>
'''+''.join(sections),encoding="utf-8")

# Include evidence failures in the final machine-readable report as well.
report_path=OUT/"report.json"
final_report=json.loads(report_path.read_text(encoding="utf-8"))
final_report["errors"]=FAIL
final_report["visual_coverage"]="visual-coverage.json"
report_path.write_text(json.dumps(final_report,ensure_ascii=False,indent=2),encoding="utf-8")
if FAIL: raise SystemExit("\n".join(FAIL))
