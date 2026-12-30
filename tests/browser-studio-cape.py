"""Follow a boat, make a postcard and return to the original gallery exposure."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_CAPE_SHOTS')


def cape(browser, phone):
    width, height = (390, 844) if phone else (1440, 900)
    p = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone,
                         locale='zh-CN', reduced_motion='reduce' if phone else 'no-preference')
    p.set_default_timeout(65000)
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

    def go(point, target=None):
        if phone:
            press('.studio-tools button')
        else:
            key('m')
        if point == 'post':
            shot('map')
        press(f'[data-point={point}]')
        if target is not None or point not in ('pier',):
            expect(root).to_have_attribute('data-focus', target or point)

    def act():
        press('.studio-act') if phone else key('f')

    def signal():
        press('.studio-hide') if phone else key('g')

    def cross(scene):
        press('.cape-trip') if phone else key('b')
        ready(scene)

    p.goto(URL + '#/studio?scene=coast', wait_until='domcontentloaded')
    ready('coast')
    shot('coast')
    act()
    expect(root).to_have_attribute('data-focus', 'couch')
    act()
    expect(root).to_have_attribute('data-seated', 'true')
    if not phone:
        key('v')
    expect(root).to_have_attribute('data-riding', 'false')
    shot('window')
    cross('cape')
    expect(root).to_have_attribute('data-focus', 'tower')
    shot('start')
    press('.studio-tools button:nth-child(2)')
    expect(root).to_have_attribute('data-look', '1')
    p.wait_for_timeout(1000)
    shot('night')
    press('.studio-rain')
    expect(root).to_have_attribute('data-rain', 'true')
    press('.studio-rain')
    go('post')
    shot('post')
    act()
    expect(loc('figure.souvenir')).to_be_visible()
    shot('gift')
    key('Escape')
    go('lamp')
    shot('lamp')
    go('start', 'tower')
    act()
    expect(root).to_have_attribute('data-upper', 'true')
    expect(root).to_have_attribute('data-focus', 'down')
    shot('deck')
    signal()
    if not phone:
        expect(root).to_have_attribute('data-sailing', 'true')
        p.wait_for_timeout(5260)
        signal()
    expect(root).to_have_attribute('data-sailing', 'false')
    press('.watch-boat') if phone else key('v')
    shot('ship')
    press('.studio-compose') if phone else key('c')
    press('button[data-format="16:9"]')
    shot('camera')
    press('.shutter')
    original = download('raw')
    expect(loc('.prints figcaption')).to_contain_text('塔顶')
    press('.ticket-toggle')
    expect(loc('figure.souvenir')).to_be_visible()
    card = download('card')
    assert original != card
    preview = loc('figure.souvenir .snapshot')
    previous = preview.get_attribute('src')
    for line in ('写给你', '等你靠岸，我们一起去听海。'):
        loc('.cape-note input').fill(line)
    expect(preview).not_to_have_attribute('src', previous)
    expect(loc('.studio-download')).to_have_attribute('aria-disabled', 'false')
    signed = download('signed')
    assert signed not in (original, card)
    shot('letter')
    press('.pin-print')
    expect(loc('.pin-print')).to_contain_text('去照片墙')
    press('.pin-print')
    ready('home')
    expect(root).to_have_attribute('data-focus', 'board')
    shot('wall')
    act()
    press('.print-grid button')
    expect(loc('.cape-note input')).to_have_value('')
    press('.reframe')
    ready('cape')
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-sailing', 'false')
    expect(root).to_have_attribute('data-format', '16:9')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    expect(root).to_have_attribute('data-upper', 'true')
    expect(root).to_have_attribute('data-focus', 'down')
    signal()
    expect(loc('.studio-hide')).to_contain_text('送船出海')
    act()
    expect(root).to_have_attribute('data-upper', 'false')
    expect(root).to_have_attribute('data-focus', 'tower')
    press('.studio-tools button:nth-child(2)')
    go('pier')
    shot('pier')
    cross('coast')
    expect(root).to_have_attribute('data-seated', 'true')
    expect(root).to_have_attribute('data-riding', 'false')
    cross('cape')
    expect(loc('.studio-hide')).to_contain_text('送船出海')
    go('deck', 'down')
    signal()
    expect(loc('.studio-hide')).to_contain_text('到外海' if phone else '暂停引航')
    go('tower')
    expect(root).to_have_attribute('data-sailing', 'false')
    assert not errors, errors
    p.close()
    print('PASS', width, 'gallery, passage, postcard, exact recall and train return', flush=True)


if __name__ == '__main__':
    expect.set_options(timeout=45000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            cape(browser, phone)
        browser.close()
