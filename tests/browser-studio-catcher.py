"""Use the prize cabinet, print two angles, then recover a bedside photo after a swap."""
import os
import struct
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def run(browser, phone):
    width, height = (390, 844) if phone else (1050, 700)
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=phone,
                            is_mobile=phone, locale='zh-CN', reduced_motion='reduce' if phone else 'no-preference')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(60000)
    loc, key = page.locator, page.keyboard.press
    view, game = loc('.studio-view'), loc('.catcher')
    ready = loc('[data-scene=home][data-ready=true]')

    def jump(place):
        if phone:
            loc('.studio-tools button').first.tap()
        else:
            key('m')
        loc(f'[data-point={place}]').click()
        expect(view).to_have_attribute('data-focus', place)

    def act():
        if phone:
            loc('.studio-act').tap()
        else:
            key('f')

    def mode(name):
        expect(game).to_have_attribute('data-mode', name)

    def push(name):
        loc(f'[data-play={name}]').tap()

    def download(selector):
        with page.expect_download() as d:
            loc(selector).tap()
        return d.value.path().read_bytes()

    def card():
        push('card')
        data = download('.catcher-print a')
        assert data[:4] == b'\x89PNG' and struct.unpack('>II', data[16:24]) == (1200, 1600)
        loc('.catcher-print button').tap()
        return data

    page.goto(URL + '#/studio?scene=home')
    ready.wait_for()
    jump('crane')
    act()
    mode('pick')
    if phone:
        # Real geometry in both rows, not the portrait shortcuts.
        page.touchscreen.tap(192, 433)
        expect(game).to_have_attribute('data-target', '2')
        page.touchscreen.tap(195, 501)
        expect(game).to_have_attribute('data-target', '5')
        push('grab')
        mode('prize')
        expect(game).to_have_attribute('data-owned', '1')
        front = card()
        push('left')
        assert front != card()
        push('view')
        assert front == card()
        push('grab')
        expect(view).to_have_attribute('data-focus', 'couch')
        loc('.studio-camera').tap()
        first = download('.studio-download')
        loc('.pin-print').tap()
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        key('Escape')
        jump('crane')
        act()
        mode('pick')
        loc('[data-plush="2"]').tap()
        push('grab')
        mode('prize')
        push('grab')
        expect(view).to_have_attribute('data-focus', 'couch')
        page.reload()
        ready.wait_for()
        jump('board')
        act()
        loc('.print-grid button').first.tap()
        loc('.reframe').tap()
        loc('.shutter').tap()
        assert first == download('.studio-download')
        key('Escape')
        jump('crane')
        act()
        expect(game).to_have_attribute('data-owned', '2')
        expect(loc('[data-plush="2"]')).to_have_accessible_name('查看蜜桃兔，在床边')
        loc('[data-plush="5"]').tap()
        mode('prize')
        expect(game).to_have_attribute('data-target', '5')
        push('close')
    else:
        key('v')
        expect(loc('[data-play=view]')).to_contain_text('看正面')
        key('ArrowUp')
        key('f')
        mode('catch')
        key('3')
        key('f')
        mode('prize')
        expect(game).to_have_attribute('data-target', '2')
        expect(game).to_have_attribute('data-owned', '1')
        key('r')
        mode('pick')
        key('6')
        key('f')
        key('g')  # Leaving before a grab completes must not grant a second toy.
        expect(game).to_be_hidden()
        expect(view).to_have_attribute('data-focus', 'crane')
        act()
        mode('pick')
        expect(game).to_have_attribute('data-owned', '1')
        key('Escape')
    expect(game).to_be_hidden()
    jump('notebook')
    act()
    expect(loc('.studio-page')).to_have_count(3)
    assert not errors, errors
    page.close()
    print('PASS', 'touch, card, bed, photo recall' if phone else 'desktop claw, keys and cancellation')


if __name__ == '__main__':
    expect.set_options(timeout=35000)
    with sync_playwright() as api:
        b = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                args=['--enable-unsafe-swiftshader'])
        for phone in (False, True):
            run(b, phone)
        b.close()
