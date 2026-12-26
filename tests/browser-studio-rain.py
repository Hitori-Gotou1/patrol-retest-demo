"""Check physical photo clips, cross-room camera recall and idle rain in Chromium."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def tour(browser):
    p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                         is_mobile=True, locale='zh-CN', reduced_motion='reduce')
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.set_default_timeout(45000)
    p.add_init_script("""{
      window.draws=0;
      const gl = WebGL2RenderingContext.prototype;
      for(const key of ['drawArrays','drawElements']){
        const draw = gl[key];
        gl[key] = function(...args) { draws++; return draw.apply(this,args); };
      }
    }""")
    l = p.locator
    view = l('.studio-view')

    def ready(where):
        l(f'[data-scene={where}][data-ready=true]').wait_for()

    def jump(name):
        l('.studio-tools button').first.tap()
        l(f'.studio-jumps [data-point={name}]').tap()

    def idle():
        p.wait_for_timeout(700)
        count = p.evaluate('draws')
        p.wait_for_timeout(450)
        assert count and count == p.evaluate('draws'), 'Expected the renderer to sleep'

    p.goto(URL+'#/studio')
    ready('stage')
    jump('street')
    l('.studio-act').tap()
    expect(view).to_have_attribute('data-rain', 'true')
    expect(l('.studio-audio')).to_have_attribute('aria-pressed', 'false')
    idle()
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_function('n=>draws>n', arg=p.evaluate('draws'))
    p.wait_for_function('n=>draws>n', arg=p.evaluate('draws'))
    jump('drums')
    idle()
    p.emulate_media(reduced_motion='reduce')
    jump('street')
    l('.studio-tools button').nth(1).tap()
    l('.studio-camera').tap()
    l('.reframe').tap()
    expect(l('.studio-controls')).to_be_hidden()
    l('.finder-base input').fill('1.3')
    l('.finder-top button').last.tap()
    expect(l('.thirds')).to_have_count(0)
    p.touchscreen.tap(197, 416)
    expect(view).to_have_attribute('data-rain', 'true')
    l('.shutter').tap()
    expect(l('figcaption')).to_contain_text('1.3×', timeout=30000)
    with p.expect_download() as download:
        l('.studio-download').tap()
    photo = download.value.path().read_bytes()
    assert photo[:8] == b'\x89PNG\r\n\x1a\n'
    l('.pin-print').tap()
    expect(l('.pin-print')).to_contain_text('去照片墙')
    l('.pin-print').tap()
    ready('home')
    expect(view).to_have_attribute('data-focus', 'board')
    expect(view).to_have_attribute('data-rain', 'true')
    p.reload()
    ready('home')
    jump('board')
    # First paper print on the real 3D wall, bypassing the album grid.
    p.touchscreen.tap(114, 374)
    expect(l('figcaption')).to_contain_text('下北泽雨夜')
    with p.expect_download() as stored:
        l('.studio-download').tap()
    assert stored.value.path().read_bytes() == photo
    l('.reframe').tap()
    ready('stage')
    expect(view).to_have_attribute('data-camera', 'true')
    expect(view).to_have_attribute('data-look', '1')
    expect(view).to_have_attribute('data-rain', 'true')
    expect(l('.finder-base input')).to_have_value('1.3')
    expect(l('.studio-audio')).to_have_attribute('aria-pressed', 'false')
    p.keyboard.press('Escape')
    expect(view).to_have_attribute('data-camera', 'false')
    expect(view).to_have_attribute('data-focus', 'street')
    l('.studio-camera').tap()
    l('.view-album').tap()
    l('.print-grid button').first.tap()
    l('.remove-print').tap()
    l('.print-tools').get_by_text('取消').tap()
    expect(l('.snapshot')).to_be_visible()
    l('.remove-print').tap()
    l('.remove-print').tap()
    expect(l('.print-grid button:disabled')).to_have_count(6)
    l('.print-footer button').tap()
    expect(l('.pin-print')).to_be_enabled()
    p.reload()
    ready('stage')
    l('.studio-camera').tap()
    expect(l('.view-album')).to_contain_text('0/6', timeout=30000)
    p.close()
    assert not errors, errors
    print('PASS offscreen and static rain, lens, physical print, stored PNG, cross-room recall, removal')


if __name__ == '__main__':
    with sync_playwright() as api:
        b = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                args=['--enable-unsafe-swiftshader'])
        tour(b)
        b.close()
