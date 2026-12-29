"""Exercise the notebook miniature, its controls and a saved ride on the production preview."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def visit(browser, phone):
    width, height = (390, 844) if phone else (1024, 680)
    page = browser.new_page(viewport=dict(width=width, height=height), is_mobile=phone,
                            has_touch=phone, locale='zh-CN', reduced_motion='reduce' if phone else 'no-preference')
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

    def action(name):
        return loc(f'[data-park-action={name}]')

    def photo():
        action('photo').tap()
        loc('.snapshot').wait_for()
        return download()

    def download():
        with page.expect_download() as received:
            loc('.studio-download').tap()
        return received.value.path().read_bytes()

    page.goto(URL + '#/studio?scene=home')
    ready.wait_for()
    jump('notebook')
    if not phone:
        key('f')
        loc('.park-pass').click()
        expect(view).to_have_attribute('data-park', 'full')
        key('f')
        expect(action('run')).to_have_attribute('aria-pressed', 'true')
        key('f')
        expect(action('run')).to_have_text('F继续')
        key('r')
        expect(view).to_have_attribute('data-park', 'horses')
        key('v')
        expect(view).to_have_attribute('data-park', 'ride')
        key('7')
        expect(loc('[data-cabin="7"]')).to_have_attribute('aria-pressed', 'true')
        key('l')
        expect(action('light')).to_have_attribute('aria-pressed', 'false')
        key('f')
        expect(action('run')).to_have_attribute('aria-pressed', 'true')
        expect(action('run')).to_have_text('F转一圈')
        key('g')
        loc('.paper-park').wait_for(state='hidden')
        expect(view).to_have_attribute('data-focus', 'notebook')
        key('f')
        expect(loc('.studio-page')).to_have_count(3)
    else:
        command('.studio-act', 'f')
        loc('.studio-page').nth(1).tap()
        loc('.practice-book').wait_for(state='hidden')
        key('Escape')
        command('.studio-hide', 'g')
        expect(view).to_have_attribute('data-park', 'full')
        fourth = loc('[data-cabin="4"]')
        expect(fourth).to_contain_text('休')
        expect(action('run')).to_have_text('转一格')
        action('run').tap()
        loc('[data-cabin="3"]').tap()
        expect(view).to_have_attribute('data-park', 'ride')
        original = photo()
        loc('.ticket-toggle').tap()
        expect(loc('.ticket-toggle')).to_have_attribute('aria-pressed', 'true')
        ticket = download()
        assert ticket.startswith(b'\x89PNG') and ticket != original
        loc('.pin-print').tap()
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        page.reload()
        ready.wait_for()
        jump('board')
        command('.studio-act', 'f')
        loc('.print-grid button').first.tap()
        loc('.reframe').tap()
        expect(view).to_have_attribute('data-park', 'ride')
        expect(loc('[data-cabin="3"]')).to_have_attribute('aria-pressed', 'true')
        expect(fourth).to_contain_text('休')
        assert photo() == original
        key('Escape')
        action('close').tap()
        jump('notebook')
        command('.studio-hide', 'g')
        expect(fourth).to_contain_text('B')
    assert not errors, errors
    print('PASS', 'mobile restore and ticket' if phone else 'desktop ride and return')
    page.close()


if __name__ == '__main__':
    expect.set_options(timeout=30000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for mobile in (False, True):
            visit(browser, mobile)
        browser.close()
