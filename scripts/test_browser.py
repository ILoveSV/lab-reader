"""Exercise offline behavior in fresh Chrome, without visiting a third-party page."""
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os, tempfile, threading, sys
from pathlib import Path

site=os.getenv('LAB_URL','http://127.0.0.1:8765/').rstrip('/')+'/'
hosts={'assets.claude.com','images.ctfassets.net','cdn.openai.com','alignment.anthropic.com','www.anthropic.com','institute.anthropic.com','cdn.sanity.io','openai.com','deploymentsafety.openai.com','img.youtube.com','storage.googleapis.com','blogger.googleusercontent.com','lh3.googleusercontent.com','antigravity.google','www.janelia.org','www.imec-int.com','www.cos.io','assets.aboutamazon.com','prod-assets.cosmic.aws.dev'}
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
    p.wait_for_selector('.saveText.marked')
    click('#savedOpen')
    p.wait_for_selector('.savedList .row')
    assert p.locator('.row').count()==1
    p.reload(wait_until='domcontentloaded')
    click('.savedItem [data-save]')
    p.wait_for_selector('.empty')
    click('.sitehead .hamb summary')
    click('.swap[href="#openai"]')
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
        for path in ['#anthropic','#anthropic?section=research','#anthropic?section=engineering','#openai','#openai?cat=engineering','#read/f0247d2be6d23fda','#read/062ab09e0119b326','#read/0bd92d5ec1998d78','#about','#google','#google?channel=research','#google?channel=deepmind','#google?channel=antigravity','#google?view=listing','#read/f854e02452e197ae','#read/6b0f99ec695480ad','#read/682aca50f98353f5','#saved','#classics','#classics?topic=dev','#read/9e5e9682128d06c8','#read/37ee7c598376f45a','#read/67bcc7f0597adb97']:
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
        click('#guideOpen')
        click('.gPast')
        p.wait_for_selector('.classics')
        assert p.locator('.cStory').count()==34
        assert p.locator('.cStory .translation.done').count()==34
        click('.classics nav a[href$="topic=new"]')
        p.wait_for_selector('.classics nav [aria-current=page][href$="topic=new"]')
        assert p.locator('.cStory').count()==7
        for topic,count in [('agents',7),('rsi',10),('dev',14),('eval',3)]:
            click('.classics nav a[href$="topic='+topic+'"]')
            p.wait_for_selector('.classics nav [aria-current=page][href$="topic='+topic+'"]')
            assert p.locator('.cJump').count()==count
            for link in p.locator('.cJump').all():
                target=link.get_attribute('href')
                section=link.inner_text().split('「')[-1].split('」')[0]
                num=target.split('?p=')[1]
                link.click()
                anchor=p.locator('#para'+num+'.arrived')
                anchor.wait_for()
                assert section in anchor.inner_text(),(target,section,anchor.inner_text())
                width_check(target)
                p.go_back(wait_until='commit')
                p.wait_for_selector('.classics .cStory')
        goto('#read/10b59b402b80208a?p=38','.rubric')
        assert p.locator('.rubric').count()==3
        click('.rubric summary')
        p.locator('.rubric[open] p').first.wait_for()
        assert p.locator('.sourcePlot').count()==6
        assert p.locator('.barTrack').count()==49
        assert p.locator('.barSet').count()==23
        assert p.locator('.chartKey').count()==3
        assert p.locator('.sourcePlot').nth(1).locator('.barSet').first.inner_text().startswith('0')
        assert p.locator('.sourcePlot').nth(4).locator('.barSet').count()==5
        assert '23.3%' in p.locator('.barTrack').first.inner_text()
        assert '问题陈述' in p.locator('.sourcePlot figcaption').first.inner_text()
        click('.paired a')
        p.wait_for_url('**/*#read/33e5e5bcd68981ac',wait_until='commit')
        p.locator('#para95').wait_for()
        click('.paired a')
        p.wait_for_selector('.rubric')
        goto('#read/bd68567228d606f3?p=40','[rowspan="2"]')
        assert p.locator('#para40 [colspan="2"]').count()==1
        assert p.locator('.barTrack').count()==6
        goto('#read/b8397818825a87be?p=83','.imageNote')
        assert p.locator('.imageNote').count()==5
        goto('#read/678054878ca13d53?p=38','.blockGrid')
        assert p.locator('.blockGrid tr').count()==5
        assert p.locator('.blockGrid th').count()==3
        assert p.locator('.blockGrid td').count()==12
        goto('#read/37ee7c598376f45a','.oral')
        assert p.locator('.speaker').count()==76
        assert p.locator('.oral #chapters a').count()==7
        click('[data-oral=dark]')
        p.wait_for_selector('html.terminalMode')
        click('[data-oral=light]')
        assert not p.locator('html.terminalMode').count()
        for key,count in [('9e5e9682128d06c8',8),('67bcc7f0597adb97',14)]:
            goto('#read/'+key,'.reader')
            p.wait_for_function('id=>doc?.id===id',arg=key)
            assert p.locator('.footnote').count()==count
            assert p.locator('#copy sup a').count()==count
            assert p.locator('.footnote a[data-jump]').count()==count
        for key,count in [('3d99cf87d464b7af',25),('db9d0913513df69e',64)]:
            goto('#read/'+key,'.matrix')
            p.wait_for_function('id=>doc?.id===id',arg=key)
            cells=p.locator('.matrix td').all_inner_texts()
            assert len(cells)==count and all(t.endswith('%') for t in cells)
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
        p.locator('.gList[href^="#openai"]').click()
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
    goto('#read/10b59b402b80208a?p=38','.rubric')
    for w in [1025,1080,1181,1220,1280,1440]:
        p.set_viewport_size({'width':w,'height':900})
        rect=p.locator('#chapters summary').bounding_box()
        assert rect['x']>=20 and rect['x']+rect['width']<p.locator('#copy').bounding_box()['x'],(w,rect)
    # The OS preference is used only until a reader makes their own choice.
    p.emulate_media(color_scheme='dark')
    p.wait_for_selector('html[data-theme=dark]')
    p.emulate_media(color_scheme='light')
    p.wait_for_selector('html[data-theme=light]')
    for width in [320,390,1440]:
        p.set_viewport_size({'width':width,'height':870})
        goto('?theme=dark#read/ea7cfd31aaf21dbe?p=28','#para28.arrived')
        assert 'theme=' not in p.url
        assert p.locator('html').get_attribute('data-theme')=='dark'
        position=p.evaluate('scrollY')
        click('#themeToggle')
        assert p.locator('html').get_attribute('data-theme')=='light'
        assert p.evaluate('scrollY')==position
        click('#themeToggle')
        assert p.evaluate('scrollY')==position
        assert p.locator('#themeToggle').get_attribute('aria-label')=='切换到日间模式'
        p.reload(wait_until='domcontentloaded')
        p.wait_for_selector('#para28.arrived')
        assert p.locator('html').get_attribute('data-theme')=='dark'
        for path,selector in [('#classics','.cStory'),('#anthropic','.newslead'),('#openai','.openhome'),('#read/3d99cf87d464b7af','.matrix')]:
            goto(path,selector)
            assert p.locator('html').evaluate('el=>getComputedStyle(el).colorScheme')=='dark'
            width_check(path)
        click('#guideOpen')
        assert p.locator('.gHeader').evaluate('e=>e.scrollWidth<=e.clientWidth')
        click('.gHeader [data-switch-theme]')
        assert p.locator('html').get_attribute('data-theme')=='light'
        click('#guideClose')
        p.reload(wait_until='domcontentloaded')
        p.wait_for_selector('.matrix')
        assert p.locator('html').get_attribute('data-theme')=='light'
    for width in [320,390,768,1440]:
        p.set_viewport_size({'width':width,'height':860})
        goto('#fields','.fieldIndex')
        assert p.locator('.fieldGroup').count()==8
        assert p.locator('.fieldRow .excerpt').count()==4
        width_check('fields')
        click('.fieldNav a[href$="channel=cos"]')
        p.wait_for_selector('.fieldHead h1:text("科研方法")')
        assert p.locator('.fieldGroup').count()==1
        goto('#read/25425796587ca0fa','.blockGrid')
        assert p.locator('.blockGrid .piece').count()==24
        width_check('table')
        goto('#read/884cf74fc5b1d3a0','.fieldExcerpt')
        width_check('excerpt')
        assert p.locator('a[href$="#page=4"]').count()==1
    click('.saveText')
    p.wait_for_selector('.saveText.marked')
    click('#savedOpen')
    p.wait_for_selector('.savedStory')
    p.reload(wait_until='domcontentloaded')
    click('.savedStory')
    p.wait_for_selector('.fieldExcerpt')
    click('.saveText.marked')
    p.wait_for_selector('.saveText:not(.marked)')
    click('#guideOpen')
    click('.fieldEntry')
    p.wait_for_selector('.fieldIndex')
    click('.fieldFilter a[href$="view=ready"]')
    p.wait_for_selector('.fieldFilter .chosen[href$="view=ready"]')
    assert not p.locator('.fieldRow .excerpt').count()
    assert not errors,errors
    assert external and all(kind=='image' and urlsplit(url).hostname in hosts and not ref for kind,url,ref in external),external[:4]
    print('Passed: original grid positions, controls, language modes, size, bookmarks, search, filters, offline fallback, no third-party scripts or referrers, seven responsive sizes, guide and section links, eight publications, excerpt bookmarks and 24 research-table cells, 34 older articles and jumps, oral history, 22 footnotes, 89 table values, theme persistence and scroll position')
    p.close()
if __name__=='__main__':
    # Exercise real writes without ever touching the reader's own collection.
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
        os.environ['LAB_PRIVATE_DIR']=folder
        sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
        from app import ReadingServer,Reader
        with ReadingServer(('127.0.0.1',0),Reader) as server:
            site=f'http://127.0.0.1:{server.server_port}/'
            threading.Thread(target=server.serve_forever,daemon=True).start()
            browser=pw.chromium.launch(channel='chrome',headless=True)
            try:test(browser)
            finally:
                browser.close()
                server.shutdown()
