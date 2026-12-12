"""Run after npm run build. Uses a fresh local Chromium context per viewport."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.path = self.path.removeprefix('/patrol-retest-demo')
        super().do_GET()

    def log_message(self, *args):
        pass


def check(page, base):
    page.set_default_timeout(5000)
    page.goto(base + '#/#about')
    about = page.locator('#about')
    expect(page.locator('#tab-ryo')).to_be_visible()
    page.wait_for_timeout(750)
    for ms in [80, 180, 250, 80, 190]:
        page.locator('#tab-hitori').evaluate('el=>el.click()')
        expect(about).to_have_attribute('data-transitioning', 'false')
        result = page.evaluate("""async delay => {
          const select = id => document.getElementById('tab-'+id).click();
          select('ryo');
          await new Promise(done => setTimeout(done, delay));
          const layer = document.querySelector('.cast-background-reveal');
          const before = layer.style.clipPath;
          select('kita');
          return !before || [...document.querySelectorAll('.cast-handoff')].some(
            node => node.style.clipPath === before && node.style.opacity === '1');
        }""", ms)
        assert result, ms
        expect(about).to_have_attribute('data-transitioning', 'false')
        expect(about).to_have_attribute('data-member', 'kita')
        expect(page.locator('.cast-portrait-image')).to_have_attribute('src', '/patrol-retest-demo/assets/characters/kita-portrait.webp')
        expect(page.locator('.cast-tabs [aria-selected=true]')).to_have_count(1)
        expect(page.locator('.cast-handoff')).to_have_count(0)
    page.locator('#tab-kita').focus()
    for key in ['Home', 'ArrowRight', 'ArrowRight', 'End', 'Home']:
        page.keyboard.press(key)
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('#tab-hitori')).to_be_focused()
    expect(about).to_have_attribute('data-member', 'hitori')
    expect(page.locator('.cast-handoff')).to_have_count(0)
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("""() => {
        const decode = HTMLImageElement.prototype.decode;
        HTMLImageElement.prototype.decode = function(){
          if(this.src.includes('ryo-portrait')) return new Promise(r=>window.releaseRyo=r);
          if(this.src.includes('nijika-portrait')) return Promise.reject();
          return decode.call(this);
        };
    }""")
    page.locator('#tab-ryo').click()
    page.wait_for_timeout(300)
    expect(about).to_have_attribute('data-member', 'hitori')
    page.locator('#tab-nijika').click()
    page.evaluate('releaseRyo()')
    expect(about).to_have_attribute('data-transitioning', 'false')
    expect(about).to_have_attribute('data-member', 'nijika')
    assert 'nijika-thumbnail' in page.locator('.cast-portrait-image').get_attribute('src')

    page.goto(base + '#/#gallery')
    trigger = page.locator('.gallery-image-button').first
    trigger.click()
    surface = page.locator('.lightbox-zoom-surface')
    image = page.locator('#lightbox-image')
    count = page.locator('#lightbox-count')
    expect(image).to_be_visible()
    expect(page.locator('.photo-flight')).to_have_count(0)
    expect(image).to_have_attribute('data-state', 'ready')
    first = page.url
    history = page.evaluate('history.length')

    def pointer(kind, x, y=265, pid=1):
        surface.dispatch_event(kind, dict(pointerId=pid, pointerType='touch', clientX=x, clientY=y, button=0))

    start = image.bounding_box()['x']
    for end, dx, dy in [('pointerup', 30, 0), ('pointercancel', 134, 0),
                        ('lostpointercapture', 134, 0), ('pointerup', 134, 180),
                        ('reverse', 134, 0), ('pinch', 134, 0), ('pointerup', 134, 0)]:
        pointer('pointerdown', 296)
        pointer('pointermove', 296-dx, 265+dy)
        # Sample at the next paint, even on a busy software renderer.
        actual = image.evaluate("el=>new Promise(r=>requestAnimationFrame(()=>r(el.getBoundingClientRect().x)))")
        assert abs(actual - start + (0 if dy else dx)) < 1, (end, dx, dy, start, actual)
        assert page.url == first and count.inner_text().startswith('01')
        if end == 'reverse':
            pointer('pointermove', 296)
            pointer('pointerup', 296)
        elif end == 'pinch':
            pointer('pointerdown', 200, pid=2)
            pointer('pointermove', 270, pid=2)
            pointer('pointerup', 270, pid=2)
            pointer('pointerup', 162)
            assert 'is-zoomed' in surface.get_attribute('class')
            pointer('pointerdown', 260)
            pointer('pointermove', 130)
            pointer('pointerup', 130)
            page.locator('.lightbox-fit').click()
        else:
            pointer(end, 296-dx, 265+dy)
        surface.evaluate("""async el => {
            await new Promise(requestAnimationFrame);
            await Promise.allSettled(el.querySelector('.lightbox-track').getAnimations().map(a=>a.finished));
        }""")
        if (end, dx, dy) != ('pointerup', 134, 0):
            assert page.url == first
    assert count.inner_text().startswith('02')
    for key in ['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowLeft']:
        page.keyboard.press(key)
    expect(count).to_have_text('01 / ' + count.inner_text().split('/')[-1].strip())
    pointer('pointerdown', 296)
    pointer('pointermove', 162)
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('.lightbox-track')).to_have_css('transform', 'none')
    pointer('pointerup', 162)
    expect(count).to_contain_text('02 /')
    assert page.evaluate('history.length') == history
    page.keyboard.press('Escape')
    expect(trigger).to_be_focused()
    search = page.locator('#gallery-search')
    search.fill('今天的频率，是粉色')
    expect(page.locator('.gallery-image-button')).to_have_count(1)
    trigger.click()
    pointer('pointerdown', 296)
    pointer('pointermove', 162)
    pointer('pointerup', 162)
    expect(count).to_have_text('01 / 01')


if __name__ == '__main__':
    dist = Path(os.getenv('DIST', 'dist')).resolve()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(dist)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM_EXECUTABLE') or None)
        for width, height in [(390, 844), (1440, 900)]:
            context = browser.new_context(viewport=dict(width=width,height=height), has_touch=width<900, is_mobile=width<900)
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            check(page, f'http://127.0.0.1:{server.server_port}/patrol-retest-demo/')
            assert not errors, errors
            print(width, 'PASS', flush=True)
            context.close()
        browser.close()
    server.shutdown()
