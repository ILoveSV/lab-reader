"""Exercise offline behavior in fresh Chrome, without visiting a third-party page."""
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os

site=os.getenv('LAB_URL','http://127.0.0.1:8765/').rstrip('/')+'/'
hosts={'assets.claude.com','images.ctfassets.net','cdn.openai.com','alignment.anthropic.com','www.anthropic.com','institute.anthropic.com','cdn.sanity.io','openai.com','deploymentsafety.openai.com'}
def test(browser):
    p=browser.new_page(viewport={'width':1440,'height':1000})
    p.set_default_timeout(5000)
    errors=[];external=[]
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    def restrict(route):
        request=route.request
        if request.url.startswith(site):
            route.continue_()
        else:
            external.append((request.resource_type,request.url,request.headers.get('referer')))
            route.abort()
    p.route('**/*',restrict)
    def goto(path,selector):
        p.goto(site+path,wait_until='domcontentloaded')
        p.locator(selector).first.wait_for()
    def click(selector):
        p.locator(selector).first.click()
    def width_check(name):
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (name,p.viewport_size)
    goto('#anthropic','.lead h2')
    assert p.locator('.feature').count()==5
    assert round(p.locator('.lead .photo').bounding_box()['x'])==404
    assert round(p.locator('.lead .photo').bounding_box()['y'])==238
    start=p.locator('.slideText h2').inner_text()
    click('[data-rotate="1"]')
    assert start!=p.locator('.slideText h2').inner_text()
    click('[data-rotate="-1"]')
    p.locator('#localq').fill('自我改进')
    assert '自我改进' in p.locator('.row b').first.inner_text()
    p.locator('#localq').fill('')
    goto('#anthropic?section=engineering','.engineering')
    click('.slider>a')
    p.locator('#copy h2').first.wait_for()
    assert 'Rust' in p.locator('.readerHead').inner_text()
    goto('#read/dddb47cfb9befdde','.readerHead')
    p.locator('.readerHead h1').filter(has_text='限速').wait_for()
    assert p.locator('.piece').count()==49
    click('#toolsToggle')
    if p.locator('[data-mode="both"]').count():
        click('[data-mode="both"]')
        assert p.locator('.parallel').count()>35
        click('#toolsToggle')
        click('[data-mode="en"]')
        assert p.locator('.parallel').count()==0
        click('#toolsToggle')
        click('[data-mode="zh"]')
        click('#toolsToggle')
    click('[data-font="1"]')
    assert p.locator('#copy').evaluate('el=>el.style.fontSize')=='19px'
    click('.readingtools .save')
    click('.sitehead .hamb summary')
    click('.navSave')
    p.wait_for_selector('.table .row')
    assert p.locator('.row').count()==1
    p.reload(wait_until='domcontentloaded')
    click('.row .dots summary')
    click('.row [data-save]')
    p.wait_for_selector('.empty')
    click('.sitehead .hamb summary')
    click('.swap')
    p.wait_for_selector('.openhome')
    card=p.locator('.tile .photo').first.bounding_box()
    assert card['x']==32 and round(card['y'])==328 and int(card['width'])==442
    assert p.locator('.tile').count()==9
    click('.more')
    assert p.locator('.tile').count()==18
    click('.categories a[href$="cat=engineering"]')
    p.wait_for_selector('.categories [aria-current="page"][href$="cat=engineering"]')
    click('[data-layout="list"]')
    p.wait_for_selector('.row')
    click('.filter summary')
    p.locator('select[data-param=month]').select_option('2026-12')
    p.wait_for_url('**/*month=2026-12*',wait_until='commit')
    assert '12月' in p.locator('.row time').first.inner_text()
    p.keyboard.press('Control+k')
    p.locator('#query').fill('递归自我改进')
    p.locator('#results p').filter(has_text='找到').wait_for()
    click('#results a')
    p.wait_for_selector('.readerHead')
    for width in [320,390,768,1024,1080,1280,1440]:
        p.set_viewport_size({'width':width,'height':844})
        for path in ['#anthropic','#anthropic?section=research','#anthropic?section=engineering','#openai','#openai?cat=engineering','#read/f0247d2be6d23fda','#read/062ab09e0119b326','#read/0bd92d5ec1998d78','#about']:
            p.goto(site+path,wait_until='commit')
            p.wait_for_timeout(135)
            width_check(path)
        p.goto(site+'#openai',wait_until='commit')
        p.locator('.openhome').wait_for()
        click('.filter summary')
        rect=p.locator('.filter .panel').bounding_box()
        assert rect['x']>=0 and rect['x']+rect['width']<=width+1,(width,rect)
        p.keyboard.press('Escape')
    for width in [390,1440]:
        p.set_viewport_size({'width':width,'height':870})
        goto('?guide=1#anthropic','#readingGuide[open]')
        click('#guideClose')
        for topic in [0,1,2]:
            for sub in [0,1,2]:
                click('#guideOpen')
                click('[data-guide-topic="'+str(topic)+'"]')
                anchor=p.locator('.gJumps a').nth(sub)
                url=anchor.get_attribute('href')
                para=url.split('?p=')[1]
                anchor.click()
                p.wait_for_url('**/*'+url,wait_until='commit')
                p.wait_for_selector('#para'+para+'.arrived')
                p.wait_for_timeout(100)
                rect=p.locator('#para'+para).bounding_box()
                assert 50<rect['y']<380,(url,rect)
                width_check(url)
        click('#guideOpen')
        click('[data-guide-action="body"]')
        click('#guideOpen')
        click('[data-guide-action="tools"]')
        p.wait_for_selector('.readingpanel[open]')
        click('#guideOpen')
        click('[data-guide-action="toc"]')
        p.wait_for_selector('#chapters details[open]')
        click('#guideOpen')
        click('.gFull')
        p.wait_for_selector('.row')
        assert p.locator('.row .translation:not(.done)').count()==0
        click('#guideOpen')
        p.locator('.gList').last.click()
        p.wait_for_selector('.openhome .tile')
        click('#guideOpen')
        click('[data-guide-action="find"]')
        p.wait_for_selector('#finder[open]')
        p.keyboard.press('Escape')
        p.wait_for_selector('#finder[open]',state='detached')
        p.wait_for_selector("#guideOpen:focus")
        p.keyboard.press('Shift+/')
        p.wait_for_selector('#readingGuide[open]')
        click('#guideClose')
    assert not errors,errors
    assert external and all(kind=='image' and urlsplit(url).hostname in hosts and not ref for kind,url,ref in external),external[:4]
    print('Passed: original grid positions, controls, language modes, size, bookmarks, search, filters, offline fallback, no third-party scripts or referrers, seven responsive sizes, guide and nine deep links')
    p.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True)
        test(browser)
        browser.close()
