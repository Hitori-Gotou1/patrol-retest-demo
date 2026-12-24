"""Exercise stool selection, a paired order, ticket export and stored views."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def order(browser, mobile):
    size = dict(width=390, height=844) if mobile else dict(width=960, height=600)
    p = browser.new_page(viewport=size, has_touch=mobile, is_mobile=mobile, locale='zh-CN',
                         reduced_motion='reduce' if mobile else 'no-preference')
    p.set_default_timeout(60000)
    p.add_init_script("""{
      window.draws=0;
      const clear=WebGL2RenderingContext.prototype.clear;
      WebGL2RenderingContext.prototype.clear=function(...args){
        draws++;
        return clear.apply(this,args);
      };
    }""")
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    l, key = p.locator, p.keyboard.press
    view = l('.studio-view')

    def tap(selector, index=0):
        button = l(selector).nth(index)
        button.tap() if mobile else button.click()

    def go(name):
        tap('.studio-tools button') if mobile else key('m')
        tap(f'[data-point={name}]')
        expect(view).to_have_attribute('data-focus', name)

    def change():
        tap('.studio-hide') if mobile else key('g')
        l('.soba-menu').wait_for()

    def chosen(selector, index):
        expect(l(selector).nth(index)).to_have_attribute('aria-pressed', 'true')

    def serving(meal, seat):
        expect(view).to_have_attribute('data-seated', 'true')
        expect(view).to_have_attribute('data-meal', str(meal))
        expect(view).to_have_attribute('data-stool', str(seat))

    def idle():
        before = p.evaluate('draws')
        p.wait_for_timeout(700)
        assert before == p.evaluate('draws') and before > 0

    p.goto(URL + '#/studio?scene=street')
    l('[data-scene=street][data-ready=true]').wait_for()
    go('couch')
    if mobile:
        box = l('[data-id=cornerSeat]').bounding_box()
        p.touchscreen.tap(box['x']+7, box['y']+7)
        serving(2, 0)
        p.wait_for_timeout(1400)
        idle()
    else:
        key('f')
        serving(0, 1)
        p.wait_for_timeout(5400)
        idle()
    change()
    tap('.soba-dish', 1)
    tap('.soba-seat', 2)
    tap('.soba-drinks')
    tap('.soda-order button')
    chosen('.soba-dish', 1)
    chosen('.soba-seat', 2)
    tap('.soba-drinks')
    tap('.soda-select', 2)
    tap('.soda-take')
    serving(1, 2)
    tap('.studio-camera')
    l('.snapshot').wait_for()
    original = l('.snapshot').get_attribute('src')
    tap('.ticket-toggle')
    chosen('.ticket-toggle', 0)
    with p.expect_download() as download:
        tap('.studio-download')
    assert '天妇罗荞麦面' in download.value.suggested_filename
    assert Path(download.value.path()).read_bytes().startswith(b'\x89PNG')
    tap('.ticket-toggle')
    expect(l('.snapshot')).to_have_attribute('src', original)
    if mobile:
        tap('.pin-print')
        expect(l('.pin-print')).to_contain_text('去照片墙')
        tap('.pin-print')
        l('[data-scene=home][data-ready=true]').wait_for()
        p.reload()
        l('[data-scene=home][data-ready=true]').wait_for()
        go('board')
        tap('.studio-act')
        tap('.print-grid button')
        tap('.reframe')
        l('[data-scene=street][data-ready=true]').wait_for()
        serving(1, 2)
        tap('.finder-top button')
    else:
        key('Escape')
    change()
    chosen('.soba-seat', 2)
    chosen('.soba-dish', 1)
    tap('.soba-drinks')
    chosen('.soda-select', 2)
    tap('.soda-clear')
    serving(1, 2)
    change()
    tap('.soba-drinks')
    expect(l('.soda-take')).to_be_disabled()
    tap('.soda-order button')
    tap('.soba-seat', 0)
    tap('.soba-order')
    serving(1, 0)
    tap('.studio-act') if mobile else key('f')
    expect(view).to_have_attribute('data-seated','false')
    expect(view).to_have_attribute('data-focus','cornerSeat')
    assert not errors, errors
    print('PASS soba', 'touch' if mobile else 'desktop')
    p.close()


if __name__ == '__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM','/usr/bin/chromium'),
                                    args=['--enable-unsafe-swiftshader'])
        for mobile in [True, False]:
            order(browser, mobile)
        browser.close()
