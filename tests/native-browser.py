"""Opt-in browser regression. Run against a local real llama.cpp / UI server."""
import sys,json,os,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
def wait_text(locator,text,timeout=60):
    until=time.monotonic()+timeout
    while time.monotonic()<until:
        if text in locator.inner_text(): return
        time.sleep(0.2)
    raise AssertionError(f"Missing {text!r}: {locator.inner_text()}")
log=Path(sys.argv[1]).read_text()
urls=re.findall(r'http://127\.0\.0\.1:18788[^\s\x1b]*',log)
url=max(urls,key=len) if urls else 'http://127.0.0.1:18788/'
endpoint=sys.argv[2]
evidence=Path(__file__).resolve().parent.parent/'evidence'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote'])
    context=browser.new_context(viewport={'width':1440,'height':1050},accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url,wait_until="domcontentloaded")
    page.get_by_text("LoRA Lab",exact=True).first.wait_for(timeout=60000)
    page.wait_for_timeout(1500)
    welcome=page.get_by_role('button',name='Continue',exact=True)
    if welcome.count() and welcome.first.is_visible():
        welcome.first.click()
    page.wait_for_timeout(1000)
    close=page.get_by_role("button",name="Close",exact=True)
    if close.count() and close.first.is_visible(): close.first.click()
    page.get_by_text("LoRA Lab",exact=True).first.click(timeout=15000)
    page.locator("[data-lora-lab-panel]").wait_for(timeout=15000)
    page.locator('#endpoint').fill(endpoint)
    page.wait_for_timeout(500)
    page.locator('#connect').click()
    try:
        wait_text(page.locator("#connection-tag"),"已连接",35)
    except Exception:
        print("CONNECT NOTICE",page.locator("#notice").inner_text())
        print("ERRORS",errors[:10])
        page.screenshot(path=str(evidence/"native-failure.png"))
        raise
    assert page.locator('.adapter').count()==2
    page.locator('#weight-value-0').fill('0.333')
    page.locator('#weight-value-0').press('Tab')
    assert page.locator('#slider-0').input_value()=='0.333'
    with page.expect_download() as d:
        page.locator('#save-weights').click()
    d.value.save_as(str(evidence/'release-weight-preset.json'))
    page.locator('#reset').click()
    page.locator('#weight-file').set_input_files(str(evidence/'release-weight-preset.json'))
    wait_text(page.locator('#notice'),'已导入权重预设',10)
    assert page.locator('#weight-value-0').input_value()=='0.333'
    page.locator('#slider-0').fill('1')
    page.locator('#prompt').fill('The capital of France is')
    page.locator('#compare-mode').select_option('completion')
    page.locator('#compare-tokens').fill('1')
    page.screenshot(path=str(evidence/'native-connected.png'),full_page=True)
    page.locator('#run-compare').click()
    wait_text(page.locator("#progress-phase"),"已完成",60)
    output=page.locator('#result-body').inner_text()
    print('COMPARE:',output)
    assert 'logprob -0.7966' in output and 'logprob -2.2646' in output
    assert '服务已确认实际 LoRA 权重' in output
    assert page.locator('.output-card').count()==2
    page.screenshot(path=str(evidence/'native-comparison.png'),full_page=True)
    with page.expect_download() as d:
        page.locator('#download-json').click()
    d.value.save_as(str(evidence/'native-real-comparison.json'))
    with page.expect_download() as d:
        page.locator('#download-report').click()
    d.value.save_as(str(evidence/'native-real-comparison.html'))
    page.locator('#tab-search').click()
    # Form-mode search: smallest two-axis grid, fixed one-token score.
    page.locator('#levels-0').fill('0, 1')
    page.locator('#levels-1').fill('0, 1')
    page.locator('#search-budget').fill('9')
    page.locator('#search-tokens').fill('16')
    page.locator('#train-cases .case-prompt').fill('What is the capital of France? Answer with the city name only.')
    page.locator('#train-cases .expect').fill('Paris')
    page.locator('#validation-cases .case-prompt').fill('What is the capital of Italy? Answer with the city name only.')
    page.locator('#validation-cases .expect').fill('Rome')
    page.screenshot(path=str(evidence/'native-search-setup.png'),full_page=True)
    page.locator('#run-search').click()
    wait_text(page.locator("#progress-phase"),"已完成",120)
    assert '两两 LoRA 交互' in page.locator('#result-body').inner_text()
    with page.expect_download() as d:
        page.locator('#download-json').click()
    d.value.save_as(str(evidence/'native-real-search.json'))
    r=json.loads((evidence/'native-real-search.json').read_text())
    assert r['valid'] and r['generations']==8 and r['globalStateUnchanged']
    with page.expect_download() as d:
        page.locator('#download-report').click()
    d.value.save_as(str(evidence/'native-real-search.html'))
    page.screenshot(path=str(evidence/'native-search-result.png'),full_page=True)
    # Check advanced JSON preset and mobile layout, no new inference triggered.
    page.locator('#load-example').click()
    assert 'trainCases' in page.locator('#search-json').input_value()
    page.locator('#basic-mode').click()
    page.set_viewport_size({'width':390,'height':844})
    page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
    page.screenshot(path=str(evidence/'native-mobile.png'),full_page=True)
    assert not errors,errors
    print('REAL_DSH_NATIVE_V031_OK: exact weights, preset import/export, confirmed scale, compare, grid search, HTML/JSON export, example and mobile viewport')
    browser.close()
