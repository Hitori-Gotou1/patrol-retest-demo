"""Goldfish interaction, camera shortcuts and cross-room print recall in Chromium."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def visit(browser, phone):
    width, height = (390, 844) if phone else (1440, 900)
    page = browser.new_page(viewport=dict(width=width, height=height), is_mobile=phone,
                            has_touch=phone, locale='zh-CN', reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(60000)
    loc, key = page.locator, page.keyboard.press
    view = loc('.studio-view')

    def ready(room):
        loc(f'[data-scene={room}][data-ready=true]').wait_for()

    def print_photo():
        loc('.shutter').click()
        image = loc('.snapshot')
        image.wait_for()
        expect(image).to_have_js_property('naturalWidth', 1200, timeout=15000)
        expect(image).to_have_js_property('naturalHeight', 1600)
        expect(image).to_have_attribute('alt', '金鱼屋 · 晚霞的无界面照片')
        with page.expect_download() as received:
            loc('.studio-download').click()
        return received.value.path().read_bytes()

    page.goto(URL + '#/studio?scene=street' + ('&spot=fish' if phone else ''))
    ready('street')
    if not phone:
        key('m')
        loc('[data-point=fish]').click()
    expect(view).to_have_attribute('data-focus', 'fish')
    expect(loc('.studio-act')).to_contain_text('投喂金鱼')
    if phone:
        before = loc('canvas').screenshot()
        page.touchscreen.tap(115, 406)
        left = loc('canvas').screenshot()
        page.touchscreen.tap(272, 410)
        right = loc('canvas').screenshot()
        assert before != left and left != right
        loc('.studio-hide').tap()
        expect(loc('.studio-hide')).to_have_text('换成月夜')
        loc('.studio-compose').tap()
        loc('button[data-format="3:4"]').tap()
        loc('.fish-portraits button').nth(1).tap()
        expect(loc('.train-strip')).to_have_count(0)
        original = print_photo()
        loc('.pin-print').tap()
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        loc('.pin-print').tap()
        ready('home')
        page.reload()
        ready('home')
        loc('.studio-tools button').first.tap()
        loc('[data-point=board]').tap()
        loc('.studio-act').tap()
        loc('.print-grid button').first.tap()
        loc('.reframe').tap()
        ready('street')
        expect(view).to_have_attribute('data-format','3:4')
        expect(loc('.fish-portraits button')).to_have_count(4)
        assert original == print_photo(), 'the restored camera must reproduce the same PNG'
    else:
        key('f')
        key('g')
        expect(loc('.studio-hide')).to_contain_text('换成月夜')
        key('c')
        key('g')
        expect(loc('.thirds')).to_have_count(0)
        key('r')
        expect(view).to_have_attribute('data-format','1:1')
        for i in ('1', '2', '3'):
            key(i)
            expect(loc('.finder-base input')).not_to_have_value('1')
        key('0')
        expect(loc('.finder-base input')).to_have_value('1')
        key('c')
        key('m')
        loc('[data-point=train]').click()
        key('c')
        expect(loc('.train-strip')).to_have_count(1)
        expect(loc('.fish-portraits')).to_have_count(0)
    assert not errors, errors
    print('PASS', 'mobile feeding, reload and identical print' if phone else 'desktop controls and train isolation')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for mobile in (False, True):
            visit(browser, mobile)
        browser.close()
