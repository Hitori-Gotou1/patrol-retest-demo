"""Touch viewfinder, exact PNG output, two-finger zoom and durable camera recall."""
import os
import struct
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def camera(browser):
    page = browser.new_page(viewport=dict(width=390, height=844), locale='zh-CN',
                            reduced_motion='reduce', is_mobile=True, has_touch=True)
    page.set_default_timeout(45000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    cdp = page.context.new_cdp_session(page)
    loc = page.locator
    view = loc('.studio-view')
    canvas = loc('.studio-view > canvas')
    zoom = loc('.finder-base input')

    def touch(kind, *points):
        cdp.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=[
            dict(id=i, x=x, y=370) for i, x in enumerate(points)]))

    def check_controls(selector):
        # Hit test the centres and edges, including joystick vs. camera vs. action.
        conflicts = loc(selector).evaluate_all("""nodes => {
            const issues=[];
            for(const node of nodes) {
                const {left,right,top,bottom,width,height}=node.getBoundingClientRect();
                if(width<44 || height<44)issues.push('small '+node.className);
                for(const x of [left+6,right-6,left+width/2]){
                    const hit=document.elementFromPoint(x,top+height/2);
                    if(!node.contains(hit))issues.push([node.className,hit?.className]);
                }
            }
            return issues;
        }""")
        assert not conflicts, (page.viewport_size, conflicts)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    def frame(fmt, ratio):
        expect(loc('.finder-formats [aria-pressed=true]')).to_have_attribute('data-format', fmt)
        box = canvas.bounding_box()
        guides = loc('.finder-frame').bounding_box()
        assert abs(box['width']/box['height'] - ratio) < .001, box
        assert all(abs(guides[k]-box[k]) < 1 for k in box), (box, guides)
        assert loc('.finder-top').bounding_box()['y']+44 <= box['y']
        assert box['y']+box['height'] <= loc('.finder-base').bounding_box()['y']

    def photo(size):
        loc('.shutter').tap()
        img = loc('.snapshot')
        img.wait_for()
        with page.expect_download() as download:
            loc('.studio-download').tap()
        data = download.value.path().read_bytes()
        assert data[:8] == b'\x89PNG\r\n\x1a\n'
        assert struct.unpack('>II', data[16:24]) == size
        assert img.evaluate('i=>[i.naturalWidth,i.naturalHeight]') == list(size)
        print('PASS PNG', *size)

    page.goto(URL+'#/studio')
    loc('[data-scene=stage][data-ready=true]').wait_for()
    for width, height in [(320, 640), (568, 320), (390, 844)]:
        page.set_viewport_size(dict(width=width, height=height))
        expect(loc('.studio-act')).to_be_visible()
        check_controls('.studio-stick,.studio-compose,.studio-act,.studio-mix')
        loc('.studio-compose').tap()
        expect(canvas).to_be_focused()
        check_controls('.viewfinder button')
        loc('button[data-format="3:4"]').tap()
        frame('3:4', .75)
        if width != 390:
            loc('.finder-top button').first.tap()
            expect(view).to_have_attribute('data-camera', 'false')
    touch('touchStart', 150, 240)
    touch('touchMove', 105, 285)
    expect(zoom).to_have_value('2')
    touch('touchMove', 55, 335)
    expect(zoom).to_have_value('2.5')
    touch('touchEnd')
    expect(loc('.studio-mix b')).to_have_text('0 / 4')
    loc('[aria-label="恢复一倍镜头"]').tap()
    expect(zoom).to_have_value('1')
    zoom.fill('1.4')
    photo((1200, 1600))
    expect(loc('.prints figcaption')).to_contain_text('3:4')
    loc('.pin-print').tap()
    expect(loc('.pin-print')).to_contain_text('去照片墙')
    page.reload()
    loc('[data-scene=stage][data-ready=true]').wait_for()
    loc('.studio-camera').tap()
    expect(loc('.snapshot')).to_be_visible(timeout=30000)
    expect(loc('.view-album')).to_contain_text('1/6')
    loc('.view-album').tap()
    loc('.print-grid button').first.tap()
    loc('.reframe').tap()
    expect(zoom).to_have_value('1.4')
    frame('3:4', .75)
    for fmt, size in [('1:1', (1440, 1440)), ('16:9', (1920, 1080))]:
        loc(f'button[data-format="{fmt}"]').tap()
        frame(fmt, size[0]/size[1])
        photo(size)
        loc('.reframe').tap()
        frame(fmt, size[0]/size[1])
    loc('.finder-top button').first.tap()
    expect(view).to_have_attribute('data-format', 'native')
    expect(canvas).to_be_focused()
    assert canvas.bounding_box()['height'] == 844
    page.close()
    assert not errors, errors
    print('PASS narrow and landscape controls, pinch, focus, print sizes and saved camera')


if __name__ == '__main__':
    with sync_playwright() as api:
        b = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                args=['--enable-unsafe-swiftshader'])
        camera(b)
        b.close()
