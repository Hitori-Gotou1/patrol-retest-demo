"""Walk through the seaside halt, ride the train and retrieve an exact exposure."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_COAST_SHOTS')


def seaside(browser, phone):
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
        if point == 'gate':
            shot('map')
        press(f'[data-point={point}]')
        expect(root).to_have_attribute('data-focus', target or point)

    def act():
        press('.studio-act') if phone else key('f')

    p.goto(URL + '#/studio?scene=home', wait_until='domcontentloaded')
    ready('home')
    shot('home')
    press('.coast-trip')
    ready('coast')
    expect(root).to_have_attribute('data-focus', 'tram')
    shot('start')
    go('scope')
    act()
    expect(root).to_have_attribute('data-camera', 'true')
    expect(loc('.finder-base input')).to_have_value('2.4')
    shot('island')
    press('.finder-top button')
    go('clock')
    act()
    expect(root).to_have_attribute('data-look', '1')
    go('start', 'tram')
    shot('moon')
    press('.studio-rain')
    expect(root).to_have_attribute('data-rain', 'true')
    press('.studio-rain')
    press('.studio-tools button:nth-child(2)')
    go('gate', 'tram')
    shot('gate')
    act()
    expect(root).to_have_attribute('data-aboard', 'true')
    expect(root).to_have_attribute('data-focus', 'couch')
    shot('aisle')
    act()
    expect(root).to_have_attribute('data-seated', 'true')
    expect(root).to_have_attribute('data-riding', 'false' if phone else 'true')
    if not phone:
        p.wait_for_timeout(1250)
        key('g')
        expect(root).to_have_attribute('data-riding', 'false')
        key('g')
        expect(root).to_have_attribute('data-riding', 'true')
        key('v')
        expect(root).to_have_attribute('data-riding', 'false')
    shot('beacon')
    press('.studio-compose') if phone else key('c')
    line = loc('.coast-strip input')
    expect(line).to_have_value('365')
    press('[data-time="0.655"]') if phone else key('3')
    expect(line).to_have_value('655')
    shot('torii')
    line.fill('1000')
    expect(line).to_have_value('1000')
    line.fill('478')
    expect(line).to_have_value('478')
    press('[data-time="0.51"]') if phone else key('2')
    expect(line).to_have_value('510')
    press('button[data-format="16:9"]')
    shot('camera')
    press('.shutter')
    original = download('bay')
    expect(loc('.prints figcaption')).to_contain_text('帆影湾')
    press('.ticket-toggle')
    expect(loc('figure.souvenir')).to_be_visible()
    assert download('pass') != original
    shot('ticket')
    press('.pin-print')
    expect(loc('.pin-print')).to_contain_text('去照片墙')
    press('.pin-print')
    ready('home')
    expect(root).to_have_attribute('data-focus', 'board')
    shot('wall')
    act()
    press('.print-grid button')
    press('.reframe')
    ready('coast')
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-riding', 'false')
    expect(root).to_have_attribute('data-format', '16:9')
    expect(line).to_have_value('510')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    act()
    expect(root).to_have_attribute('data-seated', 'false')
    press('.coast-trip')
    ready('home')
    expect(root).to_have_attribute('data-focus', 'board')
    assert not errors, errors
    p.close()
    print('PASS', width, 'boarding, journey, camera, ticket, exact recall, return', flush=True)


if __name__ == '__main__':
    expect.set_options(timeout=45000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            seaside(browser, phone)
        browser.close()
