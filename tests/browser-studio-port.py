"""Land at Clock Port, play the clockwork band and revisit the same exposure."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_PORT_SHOTS')


def port(browser, phone):
    width, height = (390, 844) if phone else (1440, 900)
    p = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone,
                         locale='zh-CN', reduced_motion="reduce")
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

    def use(button, shortcut):
        press(button) if phone else key(shortcut)

    def jump(name):
        use('.studio-tools button', 'm')
        if name == 'wheel':
            shot('map')
        press('[data-point='+name+']')

    def check(name, value):
        expect(root).to_have_attribute('data-'+name, str(value))

    p.goto(URL + '#/studio?scene=soar', wait_until='domcontentloaded')
    ready('soar')
    for mask in [1, 3]:
        use('.studio-hide', 'g')
        check('focus', 'chime')
        expect(loc('.port-trip')).to_have_count(0)
        use('.studio-act', 'f')
        check('rings', mask)
    expect(loc('.port-trip')).to_be_visible()
    shot('day')
    press('.studio-tools button:nth-child(2)')
    check('look', 1)
    shot('night')
    if phone:
        # Landing adds an extra shortcut beside the bell stamps.
        p.set_viewport_size({'width': 320, 'height': 568})
        bells = loc('.bell-marks').bounding_box()
        mixer = loc('.studio-mix').bounding_box()
        assert bells['x'] + bells['width'] < mixer['x'], (bells, mixer)
        p.set_viewport_size({'width': width, 'height': height})
    use('.port-trip', 'n')
    ready('port')
    check('look', 1)
    check('focus', 'dial')
    if not phone:
        p.emulate_media(reduced_motion='no-preference')
    shot('facade')
    use('.port-view', 'v')
    check('focus', 'dial')
    shot('dial')
    use('.studio-act', 'f')
    check('curtain', 'true')
    check('focus', 'drums')
    shot('cast')
    use('.studio-act', 'f')
    expect(loc('.studio-mix')).to_have_attribute('aria-label', '调音台，已加入 1 个声部')
    use('.port-view', 'v')
    expect(loc('.studio-mix')).to_have_attribute('aria-label', '调音台，已加入 4 个声部')
    press('.studio-audio')
    expect(loc('.studio-audio')).to_have_attribute('aria-pressed', 'true')
    use('.port-set', 'r')
    check('set', 1)
    p.wait_for_timeout(1450)
    shot('live')
    press('.studio-audio')
    expect(loc('.studio-audio')).to_have_attribute('aria-pressed', 'false')
    jump('wheel')
    check('focus', 'wheel')
    use('.studio-act', 'f')
    check('set', 2)
    shot('wheel')
    jump('start')
    shot('square')
    jump('portrait')
    check('focus', 'lensBox')
    shot('camera')
    use('.studio-act', 'f')
    check('camera', 'true')
    shot('compose')
    press('.shutter')
    expect(loc('.prints figcaption')).to_contain_text('发条剧场')
    original = download('raw')
    press('.ticket-toggle')
    expect(loc('.ticket-toggle')).to_have_attribute('aria-pressed', 'true')
    shot('ticket')
    assert original != download('stub')
    press('.ticket-toggle')
    press('.pin-print')
    expect(loc('.pin-print')).to_contain_text('去照片墙')
    press('.pin-print')
    ready('home')
    check('focus', 'board')
    use('.studio-act', 'f')
    press('.print-grid button')
    press('.reframe')
    ready('port')
    check('camera', 'true')
    check('look', 1)
    check('set', 2)
    check('curtain', 'true')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    expect(loc('.studio-sheet')).not_to_be_visible()
    use('.port-view', 'v')
    use('.studio-hide', 'g')
    check('curtain', 'false')
    jump('alley')
    check('focus', 'lights')
    use('.studio-act', 'f')
    check('look', 0)
    jump('start')
    if not phone:
        p.wait_for_timeout(2800)
    shot('plaza')
    jump('wharf')
    check('focus', 'wharf')
    shot('pier')
    use('.studio-act', 'f')
    ready('soar')
    check('rings', 3)
    check('focus', 'chime')
    use('.port-trip', 'n')
    ready('port')
    check('focus', 'wharf')
    check('set', 2)
    use('.cape-trip', 'b')
    ready('soar')
    use('.studio-hide', 'g')
    check('focus', 'chime')
    use('.studio-act', 'f')
    check('rings', 7)
    assert not errors, errors
    p.close()
    print('PASS', width, 'landing, stage, mix, scene change, ticket, restoration, ferry and third chime')


if __name__ == '__main__':
    expect.set_options(timeout=90000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            port(browser, phone)
        browser.close()
