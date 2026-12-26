"""Run with HITORI_QA_URL pointing at the production preview."""
import os
import struct
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
errors = []


def tour(browser):
    p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True,
                         locale='zh-CN', reduced_motion='reduce')
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""{
      window.draws=0;
      const gl = WebGL2RenderingContext.prototype;
      for(const key of ['drawArrays','drawElements']){
        const draw = gl[key];
        gl[key] = function(...args) { draws++; return draw.apply(this,args); };
      }
      window.stems=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args){
        if(this.loop) stems.push(this);
        return start.apply(this,args);
      };
    }""")
    l = p.locator
    view = l('.studio-view')
    close = l('.studio-sheet header button')

    def ready(scene):
        l(f'[data-scene={scene}][data-ready=true]').wait_for()

    def jump(name):
        l('.studio-tools button').first.tap()
        l('.studio-jumps').get_by_text(name, exact=True).tap()
        expect(l('.studio-sheet')).not_to_be_visible()

    def tap(id):
        point = l(f'.studio-markers [data-id={id}]')
        expect(point).to_be_visible()
        r = point.bounding_box()
        p.touchscreen.tap(r['x']+7, r['y']+7)

    p.goto(URL)
    l('.house-pass').tap()
    ready('home')
    assert not p.evaluate('stems.length')
    tap('window')
    expect(view).to_have_attribute('data-look', '1')
    jump('壁橱')
    tap('closet')
    l('.studio-hide').tap()
    expect(view).to_have_attribute('data-seated', 'nook')
    p.keyboard.press('f')
    expect(view).to_have_attribute('data-seated', 'false')
    jump('床边')
    tap('couch')
    expect(view).to_have_attribute('data-seated', 'true')
    jump('练习本')
    tap('notebook')
    l('.studio-page').nth(1).tap()
    note = l('.riff-grid button[aria-label="第4拍 E"]')
    note.tap()
    expect(note).to_have_attribute('aria-pressed', 'true')
    l('.riff-buttons button').first.tap()
    expect(l('.riff-pad [role=status]')).to_contain_text('下次')
    assert p.evaluate('stems.length') == 0
    for w, h in ((568, 320), (844, 390), (390, 844)):
        p.set_viewport_size(dict(width=w, height=h))
        assert l('.studio-sheet').evaluate('e=> e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight')
    l('.riff-buttons button').nth(1).tap()
    p.wait_for_function('stems.length === 1')
    l('.send-riff').tap()
    ready('stage')
    expect(view).to_have_attribute('data-demo', 'true')
    assert p.evaluate('stems.length === 1 && stems[0].context.state === "running"')
    l('.studio-mix').tap()
    l('.studio-bus button').first.tap()
    expect(l('.studio-channels')).to_contain_text('宅录小样')
    p.wait_for_function('stems.length === 4')
    l('.edit-riff').tap()
    l('.riff-pad [role=status] button').tap()
    expect(view).to_have_attribute('data-demo', 'false')
    p.wait_for_function('stems.length === 5')
    close.tap()
    p.wait_for_timeout(550)
    n = p.evaluate('draws')
    p.wait_for_timeout(330)
    assert n > 0 and p.evaluate('draws') == n, "Light response must stop under reduced motion"
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_function('n=>draws > n', arg=n)
    n = p.evaluate('draws')
    p.wait_for_function('n=>draws > n', arg=n)
    l('.studio-camera').tap()
    expect(l('.snapshot')).to_be_visible()
    with p.expect_download() as d:
        l('.studio-download').tap()
    path = d.value.path()
    data = path.read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n' and len(data) > 20000
    width, height = struct.unpack('>II', data[16:24])
    assert width >= 390 and abs(width/height-390/844) < .004
    close.tap()
    l('.studio-travel').tap()
    ready('home')
    expect(view).to_have_attribute('data-open-box', 'true')
    expect(view).to_have_attribute('data-look', '1')
    expect(view).to_have_attribute('data-focus', 'notebook')
    jump('房门')
    tap('door')
    ready('stage')
    l('.studio-exit').tap()
    expect(l('.house-pass')).to_be_in_viewport()
    p.wait_for_function('stems.every(s=>s.context.state==="closed")')
    p.goto(URL+'#/studio?scene=home')
    p.reload()
    ready('home')
    tap('recorder')
    expect(note).to_have_attribute('aria-pressed', 'true')
    assert p.evaluate('stems.length') == 0
    p.close()
    print('PASS home, nook, riff, storage, live round trip, reduced motion, clean PNG and exit')


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        tour(browser)
        browser.close()
    assert not errors, errors
