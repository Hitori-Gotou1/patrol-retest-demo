"""Tour the home planetarium in the production preview and reproduce a saved PNG."""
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
    jump('closet')
    act()
    other()
    expect(view).to_have_attribute('data-seated', 'nook')
    act()
    expect(view).to_have_attribute('data-focus', 'closet')
    expect(loc('.studio-hide')).to_contain_text('躲进去')
    other()
    other()
    expect(view).to_have_attribute('data-projection', '1')
    command('.sky-view', 'v')
    expect(view).to_have_attribute('data-seated', 'true')
    other()
    expect(view).to_have_attribute('data-projection', '2')
    command('.sky-view', 'v')
    expect(view).to_have_attribute('data-seated', 'nook')
    other()
    expect(view).to_have_attribute('data-projection', '0')
    expect(view).to_have_attribute('data-look', '0')
    expect(loc('.sky-view')).to_have_count(0)
    if phone:
        other()
        command('.studio-compose', 'c')
        loc('button[data-format="3:4"]').tap()
        command('.star-shot', 'f')
        expect(loc('.star-shot')).to_have_attribute('aria-pressed', 'true')
        original = printed()
        loc('.pin-print').tap()
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        page.reload()
        ready.wait_for()
        jump('board')
        act()
        loc('.print-grid button').first.tap()
        loc('.reframe').tap()
        expect(view).to_have_attribute('data-seated', 'nook')
        expect(view).to_have_attribute('data-projection', '1')
        expect(loc('.star-shot')).to_have_attribute('aria-pressed', 'true')
        assert printed() == original, 'the slide, sky and meteor should reproduce the original PNG'
    else:
        act()
        jump('projector')
        act()
        expect(view).to_have_attribute('data-projection', '1')
        key('v')
        key('c')
        key('f')
        expect(loc('.star-shot')).to_have_attribute('aria-pressed', 'true')
        key('g')
        expect(loc('.thirds')).to_have_count(0)
        key('f')
        expect(loc('.star-shot')).to_have_attribute('aria-pressed', 'false')
        key('c')
        expect(view).to_have_attribute('data-seated', 'true')
        page.keyboard.down('w')
        expect(view).to_have_attribute('data-seated', 'false')
        page.keyboard.up('w')
        if view.get_attribute('data-input') == 'look':
            key('q')
        expect(view).to_have_attribute('data-input', 'cursor')
        expect(view).to_have_attribute('data-locked', 'false')
        loc('.studio-rain').click()
        jump('couch')
        act()
        other()
        other()
        expect(view).to_have_attribute('data-projection', '0')
        expect(view).to_have_attribute('data-rain', 'true')
        expect(view).to_have_attribute('data-look', '1')
        key('c')
        expect(loc('.star-shot')).to_have_count(0)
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
