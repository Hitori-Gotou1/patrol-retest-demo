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


def check_characters(page, base):
    # Hold the actual Q-version node after native decode. The thumbnail in the
    # tab is a separate node and must not satisfy readiness for this sheet.
    page.add_init_script("""(() => {
      const decode = HTMLImageElement.prototype.decode;
      window.decoded = [];
      HTMLImageElement.prototype.decode = async function() {
        await decode.call(this);
        if (!this.closest('.cast-poster')) return;
        decoded.push(this);
        if (this.src.includes('ryo-portrait')) await new Promise(r => window.releaseMain = r);
        if (this.src.includes('ryo-thumbnail')) await new Promise(r => window.releaseRyo = r);
        if (this.src.includes('kita-portrait') && !window.allowKita) throw new Error('decode failed');
      };
    })()""")
    page.goto(base + '#/#about')
    about = page.locator('#about')
    page.wait_for_function('window.releaseRyo && window.releaseMain && decoded.length === 8')
    page.wait_for_timeout(750)
    def choose(member):
        page.locator('#tab-' + member).evaluate('el => el.click()')
    def settled(member):
        expect(about).to_have_attribute('data-transitioning', 'false')
        expect(about).to_have_attribute('data-member', member)
        expect(page.locator('.cast-poster:visible')).to_have_count(1)
        expect(page.locator('.cast-poster:visible')).to_have_attribute('data-id', member)
        expect(page.locator('.cast-tabs [aria-selected=true]')).to_have_id('tab-' + member)

    choose('nijika')
    settled('nijika')
    for target in ['nijika', 'kita']:
        choose('ryo')
        page.wait_for_timeout(270)
        expect(page.locator('#tab-ryo')).to_have_attribute('data-pending', 'true')
        expect(about).to_have_attribute('data-member', 'nijika')
        expect(page.locator('.cast-poster:visible')).to_have_attribute('data-id', 'nijika')
        expect(page.locator('.cast-identity')).to_have_css('opacity', '1')
        if target == 'kita':
            page.evaluate('releaseMain()')
            page.wait_for_timeout(200)
            expect(about).to_have_attribute('data-member', 'nijika')
            expect(page.locator('#tab-ryo')).to_have_attribute('data-pending', 'true')
        choose(target)
        settled(target)
    page.evaluate('releaseRyo()')
    expect(page.locator('.cast-unavailable')).to_contain_text('喜多郁代')
    page.evaluate('window.allowKita = true')
    page.locator('.cast-retry').click()
    expect(page.locator('.cast-retry')).to_have_count(0)
    settled('kita')
    assert page.evaluate("decoded.filter(img=>img.src.includes('ryo-thumbnail')).length") == 1
    choose('nijika')
    settled('nijika')

    # Sample browser frames, not only end states. Capture after Vue's microtask
    # flush so the painted copy, instrument, art and caption must agree.
    frames = page.evaluate("""async () => {
      const $ = s => document.querySelector(s);
      const frames = [], startY = scrollY, tabY = $('#tab-ryo').getBoundingClientRect().top;
      const panel = $('#character-panel'), art = $('.cast-art').getBoundingClientRect();
      $('#tab-ryo').click();
      do {
        await new Promise(requestAnimationFrame);
        const posters = [...document.querySelectorAll('.cast-poster')].filter(p => p.offsetWidth);
        const ryo = posters.find(p => p.dataset.id === 'ryo');
        const boxes = $('.cast-art').getBoundingClientRect();
        frames.push({
          name: $('.cast-identity h3').textContent, instrument: $('.instrument-panel').dataset.instrument,
          caption: $('.cast-art-caption span').textContent, count: $('#character-counter').textContent,
          image: $('.cast-portrait-image').src, weight: ryo ? +ryo.style.opacity : 0,
          status: $('#character-status').textContent, busy: $('#about').dataset.transitioning,
          solid: posters.some(p => +p.style.opacity === 1),
          complete: posters.every(p => p.inert && p.getAttribute('aria-hidden') === 'true' &&
            p.querySelector('.cast-score') && p.querySelector('.cast-english-name') &&
            [...p.querySelectorAll('img')].every(img => decoded.includes(img) && img.naturalWidth && img.src.includes(p.dataset.id))),
          ink: ['.cast-identity','.cast-bio','.cast-quote','.cast-details','.cast-art-caption span']
            .map(s => +getComputedStyle($(s)).opacity),
          stable: panel === $('#character-panel') && document.querySelectorAll('#about [role=tabpanel]').length === 1 &&
            document.querySelectorAll('.cast-description').length === 1 && startY === scrollY &&
            tabY === $('#tab-ryo').getBoundingClientRect().top && boxes.y === art.y && boxes.height === art.height
        });
      } while ($('#about').dataset.transitioning === 'true' && frames.length < 80);
      return frames;
    }""")
    assert any(0 < f['weight'] < 1 for f in frames), frames
    for f in frames:
        assert f['solid'] and f['complete'] and f['stable'], f
        assert min(f['ink']) >= .349 and len(set(f['ink'])) == 1, f
        if f['busy'] == 'true':
            assert '虹夏' in f['status'], f
        if f['weight'] >= .5:
            assert f['name'] == '山田凉' and 'ryo-portrait' in f['image'], f
            assert f['instrument'] == 'bass' and '蓝色' in f['caption'] and f['count'] == '03 / 04', f
        else:
            assert f['name'] == '伊地知虹夏' and 'nijika-portrait' in f['image'], f
            assert f['instrument'] == 'drums' and '金色' in f['caption'] and f['count'] == '02 / 04', f
    settled('ryo')
    for delay, last in [(35, 'nijika'), (65, 'kita'), (80, 'nijika'), (100, 'kita')]:
        choose('nijika')
        settled('nijika')
        assert page.evaluate("""async ([delay, last]) => {
          const select = id => document.getElementById('tab-'+id).click();
          select('ryo');
          await new Promise(done => setTimeout(done, delay));
          const state = () => [...document.querySelectorAll('.cast-poster, .cast-identity, .cast-tab-line')]
            .map(n => [getComputedStyle(n).opacity, getComputedStyle(n).transform]);
          const before = state();
          select(last);
          select(last);
          return JSON.stringify(before) === JSON.stringify(state());
        }""", [delay, last])
        settled(last)
    page.locator('#tab-kita').focus()
    for key in ['Home', 'ArrowRight', 'ArrowRight', 'End', 'Home']:
        page.keyboard.press(key)
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('#tab-hitori')).to_be_focused()
    settled('hitori')
    choose('nijika')
    settled('nijika')
    expect(page.locator('.cast-poster:visible')).to_have_css('transform', 'none')
    page.emulate_media(reduced_motion='no-preference')


def check(page, base):
    page.set_default_timeout(5000)
    check_characters(page, base)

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
    expect(page.locator('.gallery-image-button').nth(1)).to_be_focused()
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
