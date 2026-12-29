"""Exercise both ways to play the guitar without replacing a saved mix or photo."""
import os
import struct
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def workshop(browser, phone):
    page = browser.new_page(viewport=dict(width=390, height=844) if phone else dict(width=1440, height=900),
                            is_mobile=phone, has_touch=phone, locale='zh-CN',
                            reduced_motion='reduce' if phone else 'no-preference')
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""{
      window.strikes=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        strikes.push({loop:this.loop, samples:this.buffer?.length});
        return start.apply(this,args);
      };
    }""")
    loc, key = page.locator, page.keyboard.press
    room = loc('.studio-view')
    editor = loc('.luthier')
    ready = loc('[data-scene=home][data-ready=true]')

    def click(selector):
        button = loc(selector).first
        button.tap() if phone else button.click()

    def goto(point):
        if phone:
            click('.studio-tools button')
        else:
            key('m')
        click(f'[data-point={point}]')
        expect(room).to_have_attribute('data-focus', point)

    def open_bench():
        click('.studio-hide') if phone else key('g')
        expect(editor).to_have_attribute('data-lens', 'body')

    def command(action):
        click(f'[data-bench-action={action}]')

    def download(selector):
        with page.expect_download() as dl:
            click(selector)
        return dl.value.path().read_bytes()

    def poster():
        command('poster')
        data = download('.sleeve a')
        assert data[:4] == b'\x89PNG' and struct.unpack('>II', data[16:24]) == (1350, 1800)
        click('.sleeve button')
        return data

    page.goto(URL + '#/studio?scene=home')
    ready.wait_for()
    goto('guitar')
    expect(loc('.studio-act')).to_contain_text('加入电吉他')
    click('.studio-act') if phone else key('f')
    expect(loc('.studio-act')).to_contain_text('停下电吉他')
    open_bench()
    click('[data-color="1"]')
    click('[data-part=metal1]')
    click('[data-part=guard2]')
    expect(editor).to_have_attribute('data-spec', '11')
    if phone:
        front = poster()
        command('flip')
        assert poster() != front
        command('front')
        assert poster() == front
        click('[data-lens-btn=play]')
        click('[data-wire="1"]')
        assert not page.evaluate('strikes.length')
        command('listen')
        expect(loc('[data-bench-action=listen]')).to_have_attribute('aria-pressed', 'true')
        # Send one continuous touch crossing every string in a single move.
        x, y, w, h = loc('.surface').bounding_box().values()
        cdp = page.context.new_cdp_session(page)
        for kind, fraction in [('touchStart', .08), ('touchMove', .92), ('touchEnd', None)]:
            points = [] if fraction is None else [dict(x=x+w*.45, y=y+h*fraction)]
            cdp.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))
        page.wait_for_function('strikes.length >= 6')
        assert page.evaluate('strikes.length === 6 && strikes.every(s=>!s.loop)')
        command('listen')
        click('[data-wire="5"]')
        assert page.evaluate('strikes.length === 6')
        command('apply')
        expect(editor).to_be_hidden()
        expect(loc('.studio-act')).to_contain_text('停下电吉他')
        click('.studio-act')
        click('.studio-camera')
        original = download('.studio-download')
        click('.pin-print')
        expect(loc('.pin-print')).to_contain_text('去照片墙')
        key('Escape')
        open_bench()
        expect(editor).to_have_attribute('data-spec', '11')
        click('[data-color="2"]')
        command('apply')
        expect(editor).to_be_hidden()
        click('.studio-camera')
        assert original != download('.studio-download')
        key('Escape')
        page.reload()
        ready.wait_for()
        goto('board')
        click('.studio-act')
        click('.print-grid button')
        click('.reframe')
        click('.shutter')
        assert original == download('.studio-download')
        key('Escape')
        goto('guitar')
        open_bench()
        expect(editor).to_have_attribute('data-spec', '17')
        command('leave')
    else:
        command('undo')
        expect(editor).to_have_attribute('data-spec', '0')
        key('5')
        key('v')
        expect(editor).to_have_attribute('data-lens', 'full')
        key('ArrowLeft')
        key('b')
        key('v')
        expect(editor).to_have_attribute('data-lens', 'play')
        key('1')
        expect(editor).to_have_attribute('data-spec', '24')
        key('Escape')
        expect(editor).to_be_hidden()
        open_bench()
        expect(editor).to_have_attribute('data-spec', '0')
        key('4')
        key('f')
        expect(editor).to_be_hidden()
        expect(loc('.studio-act')).to_contain_text('停下电吉他')
        open_bench()
        expect(editor).to_have_attribute('data-spec', '18')
        key('g')
    expect(editor).to_be_hidden()
    goto('crane')
    click('.studio-act') if phone else key('f')
    expect(loc('.catcher')).to_have_attribute('data-mode', 'pick')
    click('[data-play=close]')
    assert not errors, errors
    page.close()
    print('PASS', 'swipe, sound isolation, poster and photo recall' if phone else 'desktop keys, cancel and apply')


if __name__ == '__main__':
    expect.set_options(timeout=30000)
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        for phone in (False, True):
            workshop(browser, phone)
        browser.close()
