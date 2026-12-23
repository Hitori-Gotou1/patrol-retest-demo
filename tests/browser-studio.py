"""Real WebGL scene controls, audio, navigation and fallback in Chromium."""
import os
import re

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
ERRORS = []


def new_page(browser, phone=False):
    page = browser.new_page(viewport=dict(width=390, height=844) if phone else dict(width=1440, height=900),
                            has_touch=phone, is_mobile=phone, locale='zh-CN',
                            reduced_motion='reduce' if phone else 'no-preference')
    page.on('pageerror', lambda error: ERRORS.append(str(error)))
    page.add_init_script("""{
      const start = AudioBufferSourceNode.prototype.start;
      window.stems = [];
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (this.loop) window.stems.push(this);
        return start.apply(this, args);
      };
      window.gains = [];
      const set = AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime = function(value, ...args) {
        window.gains.push(value);
        return set.call(this, value, ...args);
      };
    }""")
    return page


def marker(page, name, touch=False):
    target = page.locator(f'.studio-markers [data-id="{name}"]')
    expect(target).to_be_visible(timeout=12000)
    r = target.bounding_box()
    # The markers ignore pointer events. Hit the actual projected geometry.
    tap = page.touchscreen.tap if touch else page.mouse.click
    tap(r['x'] + r['width']/2, r['y'] + r['height']/2)


def position(page):
    value = page.locator('.studio-plan path').get_attribute('transform')
    pose = re.match(r'translate\(([^ ]+) ([^)]+)\) rotate\(([^)]+)\)', value)
    assert pose, value
    return tuple(map(float, pose.groups()))


def walk_and_turn(page):
    session = page.context.new_cdp_session(page)
    stick = page.locator('.studio-stick')
    r = stick.bounding_box()
    first = dict(id=1, x=r['x']+r['width']/2, y=r['y']+r['height']/2-32)
    second = dict(id=2, x=206, y=505)

    def touch(event, *points):
        session.send('Input.dispatchTouchEvent', dict(type='touch'+event, touchPoints=list(points)))

    touch('Start', first)
    touch('Start', first, second)
    touch('Move', first, dict(second, x=302))
    page.wait_for_function("document.querySelector('.studio-stick').style.getPropertyValue('--dy')")
    page.wait_for_timeout(600)
    touch('End')
    page.wait_for_function("!document.querySelector('.studio-stick').style.getPropertyValue('--dy')")
    session.detach()
    page.locator('[aria-label="排练室导览"]').tap()
    x, z, yaw = position(page)
    assert x > 0 and z < 3.66 and yaw > 20, (x, z, yaw)


def phone_scene(browser):
    p = new_page(browser, True)
    requests = []
    p.on("request", lambda request: requests.append(request.url))
    p.goto(URL, wait_until='networkidle')
    assert not any(re.search(r'/(studio/|StudioView-|walk-|stems.worker)', url) for url in requests)
    l = p.locator
    l('.studio-pass').tap()
    expect(l('.studio-view')).to_have_attribute('data-ready', 'true', timeout=30000)
    for name in ('guitar', 'drums', 'mic', 'bass'):
        marker(p, name, True)
    expect(l('.studio-mix b')).to_have_text('4 / 4')
    assert p.evaluate('stems.length') == 0
    l('.studio-audio').tap()
    p.wait_for_function('stems.length === 4 && stems.every(s=>s.context.state === "running" && s.buffer.duration === 8)')
    marker(p, 'lights', True)
    expect(l('.studio-view')).to_have_attribute('data-look', '1')
    l('.studio-mix').tap()
    l('.studio-channels input').first.fill('27')
    p.wait_for_function('gains.some(g=>Math.abs(g-.27)<.001)')
    for width, height in ((844, 390), (568, 320)):
        p.set_viewport_size(dict(width=width, height=height))
        assert l('.studio-sheet').evaluate('e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight')
        expect(l('.studio-sheet header button')).to_be_in_viewport()
        expect(l('.studio-bus button').last).to_be_in_viewport()
    p.set_viewport_size(dict(width=390, height=844))
    l('.studio-sheet header button').tap()
    walk_and_turn(p)
    l('.studio-jumps button').get_by_text('休息区').tap()
    marker(p, 'box', True)
    expect(l('.studio-view')).to_have_attribute('data-open-box', 'true')
    marker(p, 'couch', True)
    expect(l('.studio-view')).to_have_attribute('data-seated', 'true')
    l('.studio-act').tap()
    expect(l('.studio-view')).to_have_attribute('data-seated', 'false')
    l('[aria-label="排练室导览"]').tap()
    l('.studio-jumps button').get_by_text('后门').tap()
    marker(p, 'door', True)
    expect(l('.studio-pass')).to_be_visible()
    p.wait_for_function('stems.every(s=>s.context.state === "closed")')
    p.close()
    print('PASS phone: lazy entry, four stems, gain, lights, two-finger walk, box, sofa, exit')


def desktop_scene(browser):
    p = new_page(browser)
    l = p.locator
    p.goto(URL + '#/#theater')
    l('#enter-starry').click()
    l('.studio-door').wait_for()
    y = p.evaluate('scrollY')
    l('.studio-door').click()
    expect(l('.studio-view')).to_have_attribute('data-ready', 'true', timeout=30000)
    # No mousedown. Turn towards the amplifier, then play it by key.
    p.mouse.move(720, 450)
    p.mouse.move(561, 461, steps=6)
    expect(l('.studio-view')).to_have_attribute('data-focus', 'amp', timeout=12000)
    p.keyboard.press('f')
    expect(l('.studio-mix b')).to_have_text('4 / 4')
    p.keyboard.down('w')
    p.wait_for_timeout(540)
    p.keyboard.up('w')
    p.keyboard.press('m')
    _, z, yaw = position(p)
    assert z < 3.66 and yaw < -10, (z, yaw)
    l('.studio-jumps button').get_by_text('调音台').click()
    expect(l('.studio-act')).to_contain_text('打开调音台')
    p.keyboard.press('f')
    expect(l('.studio-channels')).to_be_visible()
    p.keyboard.press('Escape')
    expect(l('.studio-sheet')).not_to_be_visible()
    p.keyboard.press('Escape')
    expect(l('.studio-view')).to_have_attribute('data-input','cursor')
    p.keyboard.press('Escape')
    expect(l('.rehearsal-link')).to_be_in_viewport(timeout=12000)
    p.wait_for_function('y=>Math.abs(scrollY-y)<12', arg=y, timeout=10000)
    assert p.evaluate("getComputedStyle(document.body).overflowY !== 'hidden'")
    p.close()
    print('PASS desktop: stage, amplifier, keyboard walk, free look, F key, mixer, return to ticket')


def fallback(browser):
    p = new_page(browser)
    p.add_init_script("""{
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : get.call(this,type,...args);
      };
    }""")
    p.goto(URL + '#/studio')
    expect(p.locator('.studio-wait')).to_contain_text('WebGL 2', timeout=15000)
    p.get_by_text('使用调音台').click()
    expect(p.locator('.studio-channels button')).to_have_count(4)
    p.locator('.studio-sheet header button').click()
    p.locator('.studio-exit').click()
    expect(p.locator('.studio-pass')).to_be_visible()
    p.close()
    print('PASS unsupported WebGL: mixer and home remain available')


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        phone_scene(browser)
        desktop_scene(browser)
        fallback(browser)
        browser.close()
    assert not ERRORS, ERRORS
