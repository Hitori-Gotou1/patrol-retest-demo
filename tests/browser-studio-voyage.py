"""Board the ferry, watch from the bow and reproduce the exact whale exposure."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_VOYAGE_SHOTS')


def voyage(browser, phone):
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
        if point == 'chart':
            shot('map')
        press(f'[data-point={point}]')
        if target:
            expect(root).to_have_attribute('data-focus', target)

    def act():
        press('.studio-act') if phone else key('f')

    def signal():
        press('.studio-hide') if phone else key('g')

    def cross(scene):
        press('.cape-trip') if phone else key('b')
        ready(scene)

    def frame(index, at):
        if phone:
            press(f'.train-strip button[aria-keyshortcuts="{index}"]')
        else:
            key(str(index))
        expect(root).to_have_attribute('data-voyage', str(at))

    p.goto(URL + '#/studio?scene=cape', wait_until='domcontentloaded')
    ready('cape')
    expect(loc('.sail-trip')).to_have_count(0)
    act()
    expect(root).to_have_attribute('data-upper', 'true')
    signal()
    if phone:
        expect(loc('.sail-trip')).to_have_count(0)
        signal()
    expect(loc('.sail-trip')).to_be_visible()
    shot('tower')
    go('pier', 'ferry')
    shot('pier')
    press('.sail-trip') if phone else act()
    ready('voyage')
    expect(root).to_have_attribute('data-focus', 'wheel')
    shot('helm')
    go('chart', 'chart')
    shot('chart')
    act()
    press('[data-point=bell]')
    expect(root).to_have_attribute('data-focus', 'bell')
    act()
    shot('bell')
    go('start', 'wheel')
    act()
    if phone:
        expect(root).to_have_attribute('data-voyage', '0.191')
    else:
        expect(root).to_have_attribute('data-sailing', 'true')
        p.wait_for_timeout(1240)
        signal()
    expect(root).to_have_attribute('data-sailing', 'false')
    press('.voyage-view') if phone else key('v')
    expect(loc('.voyage-view')).to_contain_text('回驾驶舱')
    shot('sail')
    signal()
    expect(root).to_have_attribute('data-voyage', '0.54')
    expect(root).to_have_attribute('data-sailing', 'false')
    shot('bay')
    signal()
    if phone:
        expect(root).to_have_attribute('data-voyage', '0.77')
    else:
        expect(root).to_have_attribute('data-voyage', '1')
        expect(loc('.studio-hide')).to_contain_text('再看鲸跃')
        signal()
        expect(root).to_have_attribute('data-sailing', 'true')
    press('.studio-compose') if phone else key('c')
    expect(root).to_have_attribute('data-sailing', 'false')
    frame(0, 0)
    frame(1, 0.191)
    shot('gate')
    frame(3, 0.934)
    shot('tail')
    frame(2, 0.77)
    key('Escape')
    shot('sun')
    press('.studio-tools button:nth-child(2)')
    expect(root).to_have_attribute('data-look', '1')
    p.wait_for_timeout(970)
    shot('whale')
    press('.studio-compose') if phone else key('c')
    press('button[data-format="16:9"]')
    shot('camera')
    press('.shutter')
    original = download('raw')
    expect(loc('.prints figcaption')).to_contain_text('鲸跃')
    press('.ticket-toggle')
    expect(loc('figure.souvenir')).to_be_visible()
    card = download('card')
    assert original != card
    preview = loc('figure.souvenir .snapshot')
    previous = preview.get_attribute('src')
    for line in ('写给你', '鲸见湾的月亮，分你一半。'):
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
    ready('voyage')
    expect(root).to_have_attribute('data-voyage', '0.77')
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-sailing', 'false')
    expect(root).to_have_attribute('data-format', '16:9')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    expect(root).to_have_attribute('data-camera', 'false')
    cross('cape')
    expect(loc('.sail-trip')).to_be_visible()
    press('.studio-act') if phone else key('n')
    ready('voyage')
    expect(root).to_have_attribute('data-voyage', '0.77')
    press('.voyage-view') if phone else key('v')
    expect(loc('.studio-act')).to_contain_text('回到港口')
    act()
    expect(root).to_have_attribute('data-voyage', '0')
    press('.studio-rain')
    expect(root).to_have_attribute('data-rain', 'true')
    shot('rain')
    assert not errors, errors
    p.close()
    print('PASS', width, 'boarding, voyage, whale, postcard, exact recall and return', flush=True)


if __name__ == '__main__':
    expect.set_options(timeout=45000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            voyage(browser, phone)
        browser.close()
