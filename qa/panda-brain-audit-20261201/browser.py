import json
from pathlib import Path
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:4173'
out = Path(__file__).parent
records = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=__import__('os').environ.get('AUDIT_CHROMIUM', '/tmp/chromium'), args=['--no-sandbox'])
    for width in (360, 393, 412):
        for route in ('panda-street-ai-preview.html?call=1&topic=daily', 'panda-voice-pilot.html'):
            context = browser.new_context(viewport={'width': width, 'height': 800}, is_mobile=True, has_touch=True)
            page = context.new_page()
            page.set_default_timeout(4500)
            report = dict(width=width, route=route, pageErrors=[], httpFailures=[], steps=[])
            records.append(report)
            page.on('pageerror', lambda e: report['pageErrors'].append(str(e)))
            page.on('response', lambda r: report['httpFailures'].append(r.url) if r.status >= 400 else None)
            def capture(name):
                page.screenshot(path=str(out / f'{width}-{name}.png'))
                report['steps'].append(name)
            try:
                page.goto(f'{base}/{route}', wait_until='domcontentloaded')
                if 'street' in route:
                    page.locator('#street-call-accept').wait_for()
                    capture('street-incoming')
                    page.locator('#street-call-accept').click()
                    capture('street-active')
                    page.locator('#street-call-topics-active').click()
                    page.locator('#street-call-topic-select').wait_for()
                    report['topicOptions'] = page.locator('#street-call-topic-select option').count()
                    report['personalityOptions'] = page.locator('#street-call-personality-select option').count()
                    capture('street-topics')
                    page.locator('#street-call-memory-enable').check()
                    page.locator('#street-call-memory-clear').click()
                    report['memoryCleared'] = not page.locator('#street-call-memory-enable').is_checked()
                    page.locator('#street-call-topic-back').click()
                    page.locator('#street-call-text').click()
                    page.locator('#entry').wait_for()
                    report['editor'] = page.locator('#entry').is_visible()
                    capture('street-editor')
                else:
                    page.wait_for_function('!!window.PandaApprovedBridge337')
                    page.evaluate("window.PandaApprovedBridge337.openTopicForChat(101)")
                    page.evaluate("window.PandaApprovedBridge337.send('我今天八点起床。')")
                    report['snapshot'] = page.evaluate("window.PandaApprovedBridge337.snapshot()")
                    capture('panda-ai')
                report['controls'] = page.locator('button:visible').evaluate_all("""buttons => buttons.map(b => {
                    const r = b.getBoundingClientRect();return {id:b.id,width:Math.round(r.width),height:Math.round(r.height)};
                }).filter(b=>b.id && b.width && b.height)""")
            except Exception as error:
                report['blocked'] = str(error)
            context.close()
(out / 'browser-results.json').write_text(json.dumps(records, ensure_ascii=False, indent=2)+'\n')
print(json.dumps([{k:v for k,v in x.items() if k not in ('snapshot','controls')} for x in records], ensure_ascii=False))
