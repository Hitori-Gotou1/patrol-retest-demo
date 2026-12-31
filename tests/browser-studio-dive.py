"""Board the submarine, admit the train and revisit a frame via the photo wall."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')
OUT = os.getenv('HITORI_DIVE_SHOTS')


def dive(browser, phone):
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
        expect(root).to_have_attribute('data-dive', str(at))
        expect(root).to_have_attribute('data-sailing', 'false')

    def proceed():
        use('.studio-hide', 'g')

    def point(name):
        use('.studio-tools button', 'm')
        if name == 'lights':
            shot('map')
        press('[data-point='+name+']')

    p.goto(URL + '#/studio?scene=reef', wait_until='domcontentloaded')
    ready('reef')
    if not phone and root.get_attribute('data-sailing') == 'true':
        proceed()
    shot('tunnel')
    point('hatch')
    expect(root).to_have_attribute('data-focus', 'hatch')
    shot('hatch')
    tide = root.get_attribute('data-tide')
    use('.dive-trip', 'n')
    ready('dive')
    expect(root).to_have_attribute('data-rain', 'false')
    expect(root).to_have_attribute('data-focus', 'ballast')
    hold(0)
    shot('start')
    if not phone:
        # Exercise a tap and a reversal between two rendered frames. A
        # multi-second software GPU stall must not swallow these inputs.
        for burst in ('vs', 'vv'):
            p.evaluate("""letters=>{
                const canvas=document.querySelector('.studio-view canvas')
                for(const key of letters){
                    for(const type of ['keydown','keyup']){
                        canvas.dispatchEvent(new KeyboardEvent(type,{
                            key,code:'Key'+key.toUpperCase(),bubbles:true,cancelable:true
                        }))
                    }
                }
            }""", burst)
            p.wait_for_timeout(970)
            p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
            expect(root).to_have_attribute('data-focus', 'ballast')
            expect(loc('.dive-view')).to_contain_text('去前窗')
    use('.dive-view', 'v')
    if not phone:
        p.wait_for_timeout(960)
    shot('glass')
    use('.dive-view', 'v')
    if not phone:
        p.wait_for_timeout(960)
    use('.studio-act', 'f')
    if phone:
        hold(0.16)
    else:
        expect(root).to_have_attribute('data-sailing', 'true')
        proceed()
        expect(root).to_have_attribute('data-sailing', 'false')
    use('.dive-view', 'v')
    if not phone:
        p.wait_for_timeout(960)
    if phone:
        shot('bloom')
    proceed()
    hold(0.4)
    shot('platform')
    proceed()
    if phone:
        hold(0.532)
        shot('arrive')
        proceed()
    hold(0.76)
    shot('doors')
    proceed()
    if phone:
        hold(0.88)
        proceed()
    hold(1)
    shot('end')
    proceed()
    hold(0)
    point('lights')
    expect(root).to_have_attribute('data-focus', 'lights')
    use('.studio-act', 'f')
    expect(root).to_have_attribute('data-look', '1')
    use('.dive-view', 'v')
    if not phone:
        p.wait_for_timeout(960)
    compose()
    expect(loc('.train-strip input')).to_have_attribute('aria-label', '潜航位置')
    for i, value in enumerate([0, 0.16, 0.4, 0.76]):
        use('[data-time="'+str(value)+'"]' if i else '.train-view', str(i))
        hold(value)
        if i in (0, 1):
            shot(['turtle', 'jellies'][i])
    loc('.train-strip input').fill('532')
    hold(0.532)
    shot('arrival')
    use('[data-time="0.76"]', '3')
    press('button[data-format="16:9"]')
    shot('camera')
    press('.shutter')
    expect(loc('.prints figcaption')).to_contain_text('水母下车')
    original = download('raw')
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
    ready('dive')
    hold(0.76)
    expect(root).to_have_attribute('data-camera', 'true')
    expect(root).to_have_attribute('data-look', '1')
    expect(root).to_have_attribute('data-format', '16:9')
    press('.shutter')
    assert original == download('again')
    key('Escape')
    expect(loc('.studio-sheet')).not_to_be_visible()
    use('.cape-trip', 'b')
    ready('reef')
    expect(root).to_have_attribute('data-tide', tide)
    expect(root).to_have_attribute('data-focus', 'hatch')
    use('.dive-trip', 'n')
    ready('dive')
    hold(0.76)
    point('hatch')
    use('.studio-act', 'f')
    ready('reef')
    use('.studio-act', 'f')
    ready('voyage')
    expect(root).to_have_attribute('data-voyage', '0.54')
    assert not errors, errors
    p.close()
    print('PASS', width, 'dive, train, ascent, souvenir, exact photo restoration and return', flush=True)


if __name__ == '__main__':
    expect.set_options(timeout=90000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (True, False):
            dive(browser, phone)
        browser.close()
