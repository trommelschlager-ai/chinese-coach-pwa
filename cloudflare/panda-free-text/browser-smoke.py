from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[2]
ORIGIN='https://trommelschlager-ai.github.io'
BASE=ORIGIN+'/chinese-coach-pwa'
PAGE=BASE+'/panda-ai-free-text-preview.html'
ENDPOINT='https://panda-free-text-pilot.anton-tuchinn.workers.dev/api/'
questions=['你喜欢俄罗斯的城市吗？','你今天过得怎么样？']
answers=[
 {'zh':'我喜欢圣彼得堡。你呢？','py':'Wǒ xǐhuan Shèng Bǐdébǎo. Nǐ ne?','ru':'Мне нравится Санкт-Петербург. А тебе?'},
 {'zh':'今天很开心！','py':'Jīntiān hěn kāixīn!','ru':'Сегодня я в хорошем настроении!'}
]
calls=[]
def api(route):
 request=route.request
 cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'authorization, content-type, x-panda-consent'}
 if request.method=='OPTIONS': return route.fulfill(status=204,headers=cors)
 assert request.headers['authorization']=='Bearer fake-test-code'
 if request.url.endswith('/status'):return route.fulfill(json={'ready':True},headers=cors)
 sent=request.post_data_json
 assert request.headers['x-panda-consent']=='yes'
 assert set(sent)=={'text','history'}
 assert sent['text']==questions[len(calls)]
 calls.append(sent)
 return route.fulfill(json=answers[len(calls)-1],headers=cors)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':390,'height':740},has_touch=True,is_mobile=True)
 errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.route('**/panda-ai-free-text-preview.html',lambda r:r.fulfill(path=ROOT/'panda-ai-free-text-preview.html',content_type='text/html'))
 q.route('**/panda-ai-free-text-pilot.mjs',lambda r:r.fulfill(path=ROOT/'assets/panda-ai-free-text-pilot.mjs',content_type='application/javascript'))
 q.route('**/panda-ai-call-portrait-20261207.webp',lambda r:r.fulfill(path=ROOT/'assets/panda-ai-call-portrait-20261207.webp',content_type='image/webp') if (ROOT/'assets/panda-ai-call-portrait-20261207.webp').is_file() else r.abort())
 q.route(ENDPOINT+'**',api)
 q.goto(PAGE)
 q.locator('#mic').click()
 q.locator('#message').fill(questions[0]);q.locator('#message').press('Enter')
 assert q.locator('#consent').evaluate('d=>d.open')
 assert not calls
 q.locator('#owner-code').fill('fake-test-code');q.locator('#asr-consent').check();q.locator('#consent-form button[type=submit]').click()
 q.wait_for_function('(zh)=>document.querySelector("#zh").textContent===zh',arg=answers[0]['zh'])
 q.locator('#message').fill(questions[1]);q.locator('#message').press('Enter')
 q.wait_for_function('(zh)=>document.querySelector("#zh").textContent===zh',arg=answers[1]['zh'])
 assert [x['role'] for x in calls[1]['history']]==['user','assistant']
 assert q.evaluate('localStorage.length===0 && sessionStorage.length===0')
 q.locator('#end').click()
 assert q.locator('#zh').inner_text()=='你好！'
 assert not errors,errors
 print('Mobile-size test: consent, two text turns, context, no browser persistence, clear on exit; model replies simulated.')
 b.close()
