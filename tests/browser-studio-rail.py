"""Train controls, framing, and recall after leaving the street in Chromium."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def ride(browser, mobile):
    width, height = (390, 844) if mobile else (1160, 740)
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile,
                            is_mobile=mobile, locale='zh-CN', reduced_motion='reduce')
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    loc, key = page.locator, page.keyboard.press
    position = loc('.rail-line input')
    view = loc('.studio-view')

    def ready(scene):
        loc(f'[data-scene={scene}][data-ready=true]').wait_for()

    def jump(name):
        if mobile:
            loc('.studio-tools button').first.tap()
        else:
            key('m')
        loc(f'[data-point={name}]').click()
        expect(view).to_have_attribute('data-focus', name)

    page.goto(URL+'#/studio?scene=street')
    ready('street')
    jump('train')
    if mobile:
        loc('.studio-act').tap()
        loc('.studio-compose').tap()
    else:
        key('f')
        key('c')
    expect(position).to_have_value('280')
    if mobile:
        loc('.train-run').tap()
        expect(position).to_have_value('500')
        loc('.train-view').tap()
        expect(loc('.train-view')).to_contain_text('街口')
        loc('.train-strip [data-time]').last.tap()
        expect(position).to_have_value('720')
        position.fill('693')
        loc('.train-fold').tap()
        expect(position).to_be_hidden()
        loc('button[data-format="3:4"]').tap()
        loc('.shutter').tap()
        img = loc('.snapshot')
        img.wait_for()
        expect(img).to_have_js_property('naturalWidth', 1200)
        expect(img).to_have_js_property('naturalHeight', 1600)
        loc('.pin-print').tap()
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        loc('.pin-print').tap()
        ready('home')
        page.reload()
        ready('home')
        jump('board')
        loc('.studio-act').tap()
        loc('.print-grid button').first.tap()
        loc('.reframe').tap()
        ready('street')
        expect(view).to_have_attribute('data-format', '3:4')
        expect(position).to_have_value('693')
        expect(loc('.train-view')).to_contain_text('街口')
        loc('.finder-top button').first.tap()
        jump('shelf')
        loc('.studio-compose').tap()
        expect(loc('.train-strip')).to_have_count(0)
    else:
        key('3')
        key('v')
        expect(position).to_have_value('720')
        key('g')
        expect(loc('.thirds')).to_have_count(0)
        key('r')
        expect(view).to_have_attribute('data-format', '1:1')
        page.emulate_media(reduced_motion='no-preference')
        expect(loc('.train-run')).to_contain_text('继续')
        key('1')
        key('f')
        page.wait_for_function("Number(document.querySelector('.rail-line input').value)>280")
        key('f')
        frozen = position.input_value()
        assert 280 < int(frozen) < 1000, frozen
        page.wait_for_timeout(350)
        expect(position).to_have_value(frozen)
        key('f')
        expect(position).to_have_value('1000', timeout=15000)
        expect(loc('.train-run')).to_contain_text('重播')
        key('c')
        expect(view).to_have_attribute('data-camera', 'false')
    assert not errors, errors
    print('PASS', 'mobile photo, reload, pose, time and format' if mobile else 'desktop play, pause and finish')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (False, True):
            ride(browser, phone)
        browser.close()
