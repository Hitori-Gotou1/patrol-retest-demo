"""Take the train to Hoshimidai, ring the sky bell and restore the photograph."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_MOON_SHOTS')


def moon(browser, phone):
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

    def proceed():
        use('.studio-hide', 'g')

    def finish_walk():
        # Opening the camera cancels movement. Let at least two frames
        # actually render past the longest glide, even on a software GPU.
        if not phone:
            p.evaluate('''() => new Promise(resolve => {
                const after = performance.now() + 1100;
                function check(now) {
                    if (now > after) requestAnimationFrame(() => resolve());
                    else requestAnimationFrame(check);
                }
                requestAnimationFrame(check);
            })''')

    def point(name):
        use('.studio-tools button', 'm')
        if name == "bell":
            shot('map')
        press('[data-point='+name+']')

    p.goto(URL + '#/studio?scene=dive', wait_until='domcontentloaded')
    ready('dive')
    use('.dive-view', 'v')
    finish_walk()
    expect(loc('.moon-trip')).to_have_count(0)
    compose()
    use('[data-time="0.76"]', '3')
    key('Escape')
    expect(root).to_have_attribute('data-focus', 'trainDoor')
    expect(loc('.studio-hide')).to_contain_text('发车送行')
    shot('doors')
    use('.moon-trip', 'f')
    ready('moon')
    hold(0)
    expect(root).to_have_attribute('data-focus', 'lever')
    shot('coach')
    use('.studio-tools button', 'm')
    expect(loc('[data-point=post]')).to_have_count(0)
    shot('line-map')
    press('[data-point=lights]')
    expect(root).to_have_attribute('data-focus', 'lights')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-look', '1')
    point('start')
    shot('blue')
    use('.studio-act', 'f')
    if phone:
        hold(0.13)
    else:
        expect(root).to_have_attribute('data-sailing', 'true')
        proceed()
    use('.moon-view', 'v')
    finish_walk()
    expect(root).to_have_attribute('data-focus', '')
    compose()
    for i, at in enumerate([0, 0.3, 0.49, 0.72]):
        use('[data-time="'+str(at)+'"]' if i else '.train-view', str(i))
        hold(at)
        shot(['sea', 'portal', 'city', 'moon'][i])
    loc('.train-strip input').fill('619')
    hold(0.619)
    key('Escape')
    proceed()
    hold(0.72)
    shot('stop')
    point('gate')
    expect(root).to_have_attribute('data-focus', 'gate')
    shot('gate')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-pier', 'true')
    finish_walk()
    expect(loc('.moon-again')).to_have_count(0)
    point('return')
    shot('train')
    point('bell')
    expect(root).to_have_attribute('data-focus', 'bell')
    shot('bell')
    use('.studio-act', 'f')
    if phone:
        hold(0.802)
        proceed()
    hold(0.87)
    shot('whale')
    compose()
    field = loc('.train-strip input')
    expect(field).to_have_attribute('min', '720')
    for i, at in enumerate([0.72, 0.802, 0.87, 0.912]):
        use('[data-time="'+str(at)+'"]' if i else '.train-view', str(i))
        hold(at)
        if i == 3:
            shot('tail')
    use('[data-time="0.87"]', '2')
    shot('camera')
    press('.shutter')
    expect(loc('.prints figcaption')).to_contain_text('星鲸巡游')
    original = download('raw')
    loc('.cape-note input').fill('从海月站来，带了一小片星空。')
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
    ready('moon')
    hold(0.87)
    expect(root).to_have_attribute('data-pier', 'true')
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-look', '1')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    expect(loc('.studio-sheet')).not_to_be_visible()
    proceed()
    if phone:
        hold(0.912)
        proceed()
    hold(1)
    point('post')
    expect(root).to_have_attribute('data-focus', 'post')
    shot('post')
    use('.studio-act', 'f')
    expect(loc('.ticket-toggle')).to_have_attribute('aria-pressed', 'true')
    key('Escape')
    use('.moon-view', 'v')
    expect(root).to_have_attribute('data-pier', 'false')
    use('.moon-again', 'n')
    hold(0)
    use('.cape-trip', 'b')
    ready('dive')
    expect(root).to_have_attribute('data-dive', '0.76')
    proceed()
    expect(loc('.moon-trip')).to_have_count(0)
    assert not errors, errors
    p.close()
    print('PASS', width, 'train, sky platform, bell, postcard, exact photo restoration and return', flush=True)


if __name__ == '__main__':
    expect.set_options(timeout=90000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            moon(browser, phone)
        browser.close()
