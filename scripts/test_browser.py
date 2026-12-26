"""Smoke tests for the local server using an ephemeral Chrome profile."""
import os, sys
from playwright.sync_api import sync_playwright
site=os.getenv('LAB_URL','http://127.0.0.1:8765/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(viewport={'width':1340,'height':900})
    page.set_default_timeout(5000)
    errors=[];external=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('request',lambda r:external.append(r.url) if not r.url.startswith(site) else None)
    page.goto(site+'#anthropic')
    page.locator('.lead h2').wait_for()
    start=page.locator('.lead h2').inner_text()
    page.locator('[data-rotate="1"]').click()
    assert start!=page.locator('.lead h2').inner_text()
    page.locator('[data-rotate="-1"]').click()
    page.locator('.leadName').click()
    page.wait_for_selector('#copy h2')
    assert page.locator('.piece').count()==49
    if page.locator('[data-mode="both"]').count():
        page.locator('[data-mode="both"]').click()
        assert page.locator('.parallel').count()>35
        page.locator('[data-mode="en"]').click()
        assert page.locator('.parallel').count()==0
        page.locator('[data-mode="zh"]').click()
    page.locator('[data-font="1"]').click()
    assert page.locator('#copy').evaluate('el=>el.style.fontSize')=='20px'
    page.locator('.readingtools .save').click()
    page.locator('.navSave').click()
    page.wait_for_selector('.table .row')
    assert page.locator('.row .marked').count()==1
    page.reload()
    page.wait_for_selector('.row .marked')
    page.locator('.row .save').click()
    page.wait_for_selector('.empty')
    page.locator('.swap').click()
    page.locator('.openfeatured').wait_for()
    page.locator('[data-group="工程"]').click()
    page.wait_for_selector('[data-group="工程"].selected')
    page.locator('[data-layout]').click()
    page.wait_for_selector('.row')
    page.locator('select[data-param=month]').select_option('2026-12')
    page.wait_for_url('**/*month=2026-12')
    page.wait_for_timeout(300)
    assert '12月' in page.locator('.row time').first.inner_text()
    page.locator('[data-search]').click()
    page.locator('#query').fill('递归自我改进')
    page.wait_for_selector('#results a')
    page.locator('#results p').filter(has_text='找到').wait_for()
    page.locator('#results a').first.click()
    page.wait_for_selector('.readerHead')
    for width in [375,768,1080,1440]:
        page.set_viewport_size({'width':width,'height':844})
        for path in ['#anthropic','#openai','#read/dddb47cfb9befdde','#read/062ab09e0119b326','#about']:
            page.goto(site+path)
            page.wait_for_timeout(160)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (width,path)
    assert not errors,errors
    assert not external,external
    print('Browser checks passed: local-only, mobile, desktop, filters, navigation, search, bookmark, bilingual view, text size')
    browser.close()
