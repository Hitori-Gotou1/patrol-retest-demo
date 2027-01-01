"""Ride the whale, collect the chimes and return to the same frame."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_SOAR_SHOTS')


def soar(browser, phone):
    width, height = (390, 844) if phone else (1440, 900)
    p = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone,
                         locale='zh-CN', reduced_motion='reduce' if phone else 'no-preference')
    p.set_default_timeout(95000)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    p.on('console', lambda msg: errors.append(msg.text) if 'Shader Error' in msg.text else None)
    loc, key = p.locator, p.keyboard.press
    root = loc('.studio-view')

    def press(selector):
        button = loc(selector).first
        button.tap() if phone else button.click()

    def shot(name):
        if OUT:
            p.wait_for_timeout(520)
            p.screenshot(path=str(Path(OUT) / f'{width}-{name}.png'))
        print('OK', width, name, flush=True)

    def download(name):
        with p.expect_download() as save:
            press('a.studio-download')
        data = save.value.path().read_bytes()
        assert data[:4] == b'\x89PNG'
        if OUT:
            (Path(OUT) / f'{width}-{name}.png').write_bytes(data)
        return data

    def ready(scene):
        loc(f'.studio-view[data-ready=true][data-scene={scene}]').wait_for()

    def compose():
        press('.studio-compose') if phone else key('c')
        expect(root).to_have_attribute('data-camera', 'true')

    def use(button, shortcut):
        press(button) if phone else key(shortcut)

    def hold(at):
        expect(root).to_have_attribute('data-moon', str(at))
        expect(root).to_have_attribute('data-sailing', 'false')

    def fly(chime=True):
        use('.studio-hide', 'g')
        expect(root).to_have_attribute('data-flight', '')
        if chime:
            expect(root).to_have_attribute('data-focus', 'chime')

    p.goto(URL + '#/studio?scene=moon', wait_until='domcontentloaded')
    ready('moon')
    compose()
    use('[data-time="0.72"]', '3')
    hold(0.72)
    key('Escape')
    use('.moon-view', 'v')
    expect(root).to_have_attribute('data-pier', 'true')
    expect(loc('.sky-trip')).to_have_count(0)
    compose()
    use('[data-time="0.87"]', '2')
    hold(0.87)
    key('Escape')
    expect(root).to_have_attribute('data-focus', 'whale')
    shot('whale')
    use('.sky-trip', 'f')
    ready('soar')
    expect(root).to_have_attribute('data-rings', '0')
    shot('start')
    if not phone:
        key('g')
        expect(root).to_have_attribute('data-flight', 'mill')
        key('ArrowRight')
        expect(root).to_have_attribute('data-flight', '')
        key('m')
        press('[data-point=start]')
    fly()
    shot('mill')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-rings', '1')
    use('.soar-view', 'v')
    expect(root).to_have_attribute('data-front', 'true')
    if not phone:
        p.wait_for_timeout(2500)
    shot('bell')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-rings', '1')
    use('.soar-view', 'v')
    fly()
    shot('clock')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-rings', '3')
    press('.studio-tools button:nth-child(2)')
    expect(root).to_have_attribute('data-look', '1')
    if not phone:
        p.wait_for_timeout(2550)
    shot('night')
    fly()
    shot('bloom')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-rings', '7')
    if not phone:
        p.wait_for_timeout(2450)
    shot('sakura')
    use('.bell-marks', 'm')
    shot('sky-map')
    press('[data-point=bloom]')
    fly(False)
    expect(root).to_have_attribute('data-height', '67')
    shot('arch')
    compose()
    shot('compose')
    press('.shutter')
    expect(loc('.prints figcaption')).to_contain_text('望虹湾')
    original = download('raw')
    loc('.cape-note input').fill('我听见云海的风铃了。')
    press('.ticket-toggle')
    expect(loc('.ticket-toggle')).to_have_attribute('aria-pressed', 'true')
    shot('voucher')
    assert original != download('ticket')
    press('.ticket-toggle')
    press('.pin-print')
    expect(loc('.pin-print')).to_contain_text('去照片墙')
    press('.pin-print')
    ready('home')
    expect(root).to_have_attribute('data-focus', 'board')
    use('.studio-act', 'f')
    press('.print-grid button')
    press('.reframe')
    ready('soar')
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-look', '1')
    expect(root).to_have_attribute('data-rings', '7')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    expect(loc('.studio-sheet')).not_to_be_visible()
    use('.cape-trip', 'b')
    ready('moon')
    hold(0.87)
    use('.sky-trip', 'n')
    ready('soar')
    expect(root).to_have_attribute('data-rings', '7')
    expect(root).to_have_attribute('data-height', '67')
    assert not errors, errors
    p.close()
    print('PASS', width, 'boarding, navigation, three chimes, postcard, exact photo restoration and return')


if __name__ == '__main__':
    expect.set_options(timeout=90000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            soar(browser, phone)
        browser.close()
