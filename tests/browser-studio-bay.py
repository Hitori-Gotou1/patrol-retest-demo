"""Open the bay window and photograph the fireworks in the production preview and reproduce a saved PNG."""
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
    ready = loc('[data-scene=home][data-ready=true]')

    def command(selector, shortcut):
        if phone:
            loc(selector).first.tap()
        else:
            key(shortcut)

    def jump(name):
        command('.studio-tools button', 'm')
        loc(f'[data-point={name}]').click()
        expect(view).to_have_attribute('data-focus', name)

    def act():
        command('.studio-act', 'f')

    def other():
        command('.studio-hide', 'g')

    def printed():
        loc('.shutter').click()
        expect(loc('.snapshot')).to_have_js_property('naturalWidth', 1200)
        with page.expect_download() as received:
            loc('.studio-download').click()
        return received.value.path().read_bytes()

    page.goto(URL + '#/studio?scene=home')
    ready.wait_for()
    def state(number):
        expect(view).to_have_attribute('data-bay', str(number))

    state(-1)
    jump('recorder' if phone else 'window')
    if not phone:
        act()  # The closed window retains the original day/night control.
        expect(view).to_have_attribute('data-look', '1')
    other()
    state(0)
    expect(view).to_have_attribute('data-focus', 'window')
    if phone:
        page.touchscreen.tap(252, 365)
    else:
        act()
    state(1)
    command('.next-bloom', 'v')
    state(2)
    command('.studio-compose', 'c')
    command('.shutter-speed', 'f')
    expect(loc('.shutter-speed')).to_have_attribute('aria-pressed', 'true')
    command('.finder-bloom', 'v')
    state(3)
    if phone:
        loc('button[data-format="3:4"]').tap()
        original = printed()
        loc('.pin-print').tap()
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        page.reload()
        ready.wait_for()
        jump('board')
        act()
        loc('.print-grid button').first.tap()
        loc('.reframe').tap()
        state(3)
        expect(loc('.shutter-speed')).to_have_attribute('aria-pressed', 'true')
        assert printed() == original, 'the same bloom, aim, exposure and lighting must return'
    else:
        key('g')
        expect(loc('.thirds')).to_have_count(0)
        key('c')
        other()
        state(-1)
        expect(view).to_have_attribute('data-look', '1')
        act()
        expect(view).to_have_attribute('data-look', '0')
        if view.get_attribute('data-input') == 'look':
            key('q')
        loc('.studio-rain').click()
        expect(loc('.studio-hide')).to_contain_text('停雨推窗')
        other()
        state(0)
        expect(view).to_have_attribute('data-rain', 'false')
        key('c')
        expect(loc('.festival-shot')).to_have_count(0)
        key('c')
        act()
        state(1)
        loc('.studio-rain').click()
        state(-1)
        expect(view).to_have_attribute('data-rain', 'true')
    assert not errors, errors
    print('PASS', 'mobile touch and photo wall' if phone else 'desktop key scope and weather')
    page.close()


if __name__ == '__main__':
    expect.set_options(timeout=30000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for mobile in (False, True):
            visit(browser, mobile)
        browser.close()
