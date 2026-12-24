"""Walk into B-SIDE, pick a sleeve and revisit a photo on a touch screen."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def tour(browser, mobile):
    p = browser.new_page(viewport=dict(width=390, height=844) if mobile else dict(width=960, height=600),
                         has_touch=mobile, is_mobile=mobile, reduced_motion='reduce', locale='zh-CN')
    p.set_default_timeout(60000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script("""{
      window.voices=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        voices.push(this);
        return start.apply(this,args);
      };
    }""")
    l, key = p.locator, p.keyboard
    view = l('.studio-view')

    def jump(name):
        if mobile:
            l('.studio-tools button').first.tap()
        else:
            key.press('m')
        button = l(f'[data-point={name}]')
        button.tap() if mobile else button.click()
        expect(view).to_have_attribute('data-focus', name)

    def touch(name):
        marker = l(f'.studio-markers [data-id={name}]')
        expect(marker).to_be_visible()
        box = marker.bounding_box()
        p.touchscreen.tap(box['x']+7, box['y']+7)

    p.goto(URL + '#/studio?scene=street')
    l('[data-scene=street][data-ready=true]').wait_for()
    jump('records')
    if mobile:
        touch('entry')
        expect(view).to_have_attribute('data-shop', 'true')
        for i, name in enumerate(['night', 'shelf', 'last']):
            touch(name)
            expect(l('.record-select').nth(i)).to_have_attribute('aria-pressed', 'true')
            assert l('.record-sleeve img').evaluate('el=>el.decode().then(()=>el.naturalWidth>0)')
            if i < 2:
                l('.studio-sheet header button').tap()
        l('.record-mount').tap()
        expect(view).to_have_attribute('data-disc', '2')
        expect(view).to_have_attribute('data-focus', 'turntable')
        assert p.evaluate('voices.length') == 0
        touch('turntable')
        p.wait_for_function('voices.some(v=>!v.loop && v.buffer.duration===4)')
        p.wait_for_function('voices[0].context.state==="closed"')
        expect(view).to_have_attribute('data-listening', '-1')
        l('.studio-camera').tap()
        l('.pin-print').tap()
        expect(l('.pin-print')).to_contain_text('去照片墙')
        l('.pin-print').tap()
        l('[data-scene=home][data-ready=true]').wait_for()
        p.reload()
        l('[data-scene=home][data-ready=true]').wait_for()
        jump('board')
        l('.studio-act').tap()
        l('.print-grid button').first.tap()
        expect(l('figcaption')).to_contain_text('最后一班车')
        l('.reframe').tap()
        l('[data-scene=street][data-ready=true]').wait_for()
        expect(view).to_have_attribute('data-shop', 'true')
        expect(view).to_have_attribute('data-camera', 'true')
        expect(view).to_have_attribute('data-disc', '2')
        assert p.evaluate('voices.length') == 0
        l('.finder-top button').first.tap()
        l('.studio-hide').tap()
        expect(view).to_have_attribute('data-disc', '0')
    else:
        # Approach through the actual opening (not via the jump action).
        p.mouse.move(480, 300)
        p.mouse.move(420, 300)
        expect(view).to_have_attribute('data-focus', 'entry')
        key.down('Shift')
        key.down('w')
        p.wait_for_selector('[data-shop=true]')
        key.up('w')
        key.down('s')
        p.wait_for_selector('[data-shop=false]')
        key.up('s')
        key.up('Shift')
        jump('records')
        key.press('g')
        expect(view).to_have_attribute('data-focus', 'shelf')
        key.press('f')
        expect(l('.record-select').nth(1)).to_have_attribute('aria-pressed', 'true')
        l('.record-mount').click()
        expect(view).to_have_attribute('data-focus', 'turntable')
        expect(view).to_have_attribute('data-disc', '1')
        assert p.evaluate('voices.length') == 0
        p.emulate_media(reduced_motion='no-preference')
        key.press('f')
        p.wait_for_function('voices.length===1')
        key.press('g')
        expect(view).to_have_attribute('data-disc', '2')
        p.wait_for_function('voices[0].context.state==="closed"')
        key.press('f')
        p.wait_for_function('voices.length===2')
        key.press('m')
        p.wait_for_function('voices[1].context.state==="closed"')
        l('[data-point=records]').click()
        expect(view).to_have_attribute('data-shop', 'false')
        key.press('f')
        expect(l('.record-select').nth(2)).to_have_attribute('aria-pressed', 'true')
    assert not errors, errors
    print('PASS shop', 'touch' if mobile else 'desktop')
    p.close()


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for mobile in [False, True]:
            tour(browser, mobile)
        browser.close()
