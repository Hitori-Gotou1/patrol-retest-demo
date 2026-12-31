"""Dive, collect the four species, reframe an exposure and return to the ferry."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_REEF_SHOTS')


def reef(browser, phone):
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

    def compose():
        press('.studio-compose') if phone else key('c')
        expect(root).to_have_attribute('data-camera', 'true')

    def gallery():
        press('.reef-book') if phone else key('i')
        expect(loc('.reef-log')).to_be_visible()

    def wait_close():
        key('Escape')
        expect(loc('.studio-sheet')).not_to_be_visible()

    def toggle():
        press('.studio-hide') if phone else key('g')

    def frame(index, label, name):
        press('[data-subject='+name+']') if phone else key(str(index))
        expect(loc('.reef-target')).to_have_text(label)

    p.goto(URL + '#/studio?scene=voyage', wait_until='domcontentloaded')
    ready('voyage')
    expect(loc('.reef-trip')).to_have_count(0)
    press('.studio-act') if phone else key('f')
    press('.voyage-view') if phone else key('v')
    if phone:
        toggle()
    expect(root).to_have_attribute('data-voyage', '0.54')
    expect(loc('.reef-trip')).to_be_visible()
    shot('bay')
    toggle()
    if phone:
        toggle()
        toggle()
    expect(root).to_have_attribute('data-voyage', '1')
    shot('end')
    press('.studio-rain')
    press('.reef-trip') if phone else key('n')
    ready('reef')
    expect(root).to_have_attribute('data-rain', 'false')
    expect(loc('.studio-rain')).to_have_count(0)
    if phone:
        expect(root).to_have_attribute('data-tide', '0')
    else:
        # Software WebGL can take longer than one tide to present a frame.
        # Verify autoplay even when it has already finished on the first poll.
        running, tide = root.evaluate('e=>[e.dataset.sailing,e.dataset.tide]')
        if running == 'true':
            toggle()
        else:
            assert tide == '1'
    expect(root).to_have_attribute('data-sailing', 'false')
    shot('tunnel')
    press('.studio-tools button') if phone else key('m')
    shot('map')
    press('[data-point=start]')
    press('.reef-view') if phone else key('v')
    shot('shark')
    toggle()
    if phone:
        expect(root).to_have_attribute('data-tide', '0.25')
    gallery()
    expect(root).to_have_attribute('data-sailing', 'false')
    expect(loc('.reef-log img')).to_have_count(0)
    shot('empty')
    press('[data-watch=ray]')
    shot('ray')
    for i, (name, label) in enumerate([('shark', '鲸鲨'), ('ray', '蝠鲼'), ('clown', '小丑鱼'), ('jelly', '水母')]):
        if i == 3:
            press('.studio-tools button:nth-child(2)')
            expect(root).to_have_attribute('data-look', '1')
            p.wait_for_timeout(1100)
        compose()
        frame((1, 2, 4, 3)[i], label, name)
        loc('.train-strip input').fill(('0', '680', '125', '500')[i])
        expect(root).to_have_attribute('data-tide', ('0', '0.68', '0.125', '0.5')[i])
        shot('lens-'+name)
        press('.shutter')
        expect(loc('.prints figcaption')).to_contain_text(label)
        press('.add-species')
        expect(loc('.add-species')).to_have_text('查看图鉴')
        if i != 3:
            wait_close()
            expect(loc('.reef-book')).to_contain_text(str(i+1)+'/4')
    shot('print')
    press('.add-species')
    expect(loc('.reef-log img')).to_have_count(4)
    shot('complete')
    with p.expect_download() as save:
        press('.reef-download')
    poster = save.value.path().read_bytes()
    assert poster[:4] == b'\x89PNG'
    if OUT:
        (Path(OUT) / f'{width}-poster.png').write_bytes(poster)
    wait_close()
    compose()
    press('button[data-format="16:9"]')
    shot('camera')
    press('.shutter')
    original = download('raw')
    press('.pin-print')
    expect(loc('.pin-print')).to_contain_text('去照片墙')
    press('.pin-print')
    ready('home')
    expect(root).to_have_attribute('data-focus', 'board')
    press('.studio-act') if phone else key('f')
    press('.print-grid button')
    press('.reframe')
    ready('reef')
    expect(root).to_have_attribute('data-tide', '0.5')
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-sailing', 'false')
    expect(root).to_have_attribute('data-format', '16:9')
    press('.shutter')
    assert original == download('again')
    wait_close()
    press('.cape-trip') if phone else key('b')
    ready('voyage')
    expect(root).to_have_attribute('data-voyage', '1')
    expect(root).to_have_attribute('data-rain', 'true')
    shot('return')
    p.goto(URL + '#/studio?scene=reef')
    p.reload()
    ready('reef')
    gallery()
    expect(loc('.reef-log img')).to_have_count(4)
    press('.log-remove')
    expect(loc('.reef-log img')).to_have_count(4)
    press('.log-remove')
    expect(loc('.reef-log img')).to_have_count(3)
    assert not errors, errors
    p.close()
    print('PASS', width, 'dive, four observations, local guide, print, exact recall and weather', flush=True)


if __name__ == '__main__':
    expect.set_options(timeout=45000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            reef(browser, phone)
        browser.close()
