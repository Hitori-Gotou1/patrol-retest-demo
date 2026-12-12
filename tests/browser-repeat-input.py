"""Run after npm run build. All data and pointer tests stay in isolated local contexts."""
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


def check(page, base, width):
    locate = page.locator
    press = page.touchscreen.tap if width < 800 else page.mouse.click

    def go(route, selector):
        page.goto(base + '#/' + route)
        expect(locate(selector).first).to_be_visible()
        page.wait_for_timeout(600)

    def place(element, top):
        element.evaluate("""(el,y) => window.scrollBy({top:el.getBoundingClientRect().top-y,behavior:'instant'})""", top)

    def point(element, fraction=.5):
        box = element.bounding_box()
        return round(box['x'] + box['width'] * fraction), round(box['y'] + box['height'] / 2)

    go('#video', '#video-title')
    page.get_by_role('button', name='练习唱片', exact=True).click()
    expect(locate('.music-play')).to_be_visible()
    page.wait_for_timeout(350)
    place(locate('.music-player'), 120)
    page.wait_for_timeout(350)

    def music_bounds():
        return [*point(locate('.music-skip').last), locate('#music-progress').bounding_box()['y'],
                locate('.music-tracklist').bounding_box()['y']]

    initial = music_bounds()
    for index in [1, 2, 0]:
        press(*initial[:2])
        expect(locate('.music-tracklist button').nth(index)).to_have_attribute('aria-current', 'true')
        assert all(abs(a-b) <= 1 for a,b in zip(initial, music_bounds()))
        assert locate('.music-player audio').evaluate('el=>el.paused')

    go('room/stories', '.story-stage')
    page.get_by_role('button', name='雨夜，多走一站').click()
    for speaker, index in [('虹夏', 0), ('喜多', 1)]:
        locate('.story-choice').nth(1-index).click()
        for fraction in [.18, .5, .85]:
            choice = locate('.story-choice').nth(index)
            page.wait_for_timeout(220)
            if width == 1440:
                place(locate('.story-stage'), 143)
            else:
                place(choice, 330)
            page.wait_for_timeout(90)
            frame = locate('.story-stage > .story-frame')
            top = frame.bounding_box()['y']
            bounds = choice.bounding_box()
            at = point(choice, fraction)
            press(*at)
            page.wait_for_timeout(100)
            press(*at)
            expect(locate('.story-ticket')).to_contain_text(speaker)
            expect(locate('.story-copy h3')).to_have_text('雨声里的四人接力')
            assert abs(frame.bounding_box()['y'] - top) <= 2, (width, speaker, fraction, top, frame.bounding_box()['y'])
            assert locate('.story-ending-actions').bounding_box()['y'] >= bounds['y'] + bounds['height']
            locate('.story-ending-actions button').first.press('Enter')
        page.get_by_role('button', name='从头再读').click()

    go('collections/four-friends', '.collection-picture')
    leaf = locate('.collection-picture')
    count = locate('#lightbox-count')
    history = page.evaluate('history.length')
    leaf.last.press('Enter')
    expect(count).to_have_text('02 / 02')
    locate('#lightbox-next').click()
    expect(count).to_have_text('01 / 02')
    page.keyboard.press('ArrowLeft')
    expect(count).to_have_text('02 / 02')
    locate('.album-strip button').first.click()
    expect(count).to_have_text('01 / 02')
    assert page.evaluate('history.length') == history + 1
    page.keyboard.press('Escape')
    expect(leaf.first).to_be_focused()
    assert page.url.endswith('/collections/four-friends')

    page.clock.set_fixed_time('2026-12-12T12:00:00Z')
    go('room/calendar', '.calendar-month')
    for _ in range(2):
        page.get_by_role('button', name='下个月').press('Enter')
    dates = locate('.calendar-date')
    dates.nth(19).press('Enter')
    place(locate('.calendar-sheet'), 110)
    page.wait_for_timeout(260)
    control = locate('.calendar-filters' if width < 800 else '#calendar-export')

    def position():
        return control.evaluate('el=>[el.getBoundingClientRect().top, scrollY]')

    initial = position()
    for target in [dates.nth(20), dates.nth(19), locate('.calendar-nearest')]:
        target.click()
        page.wait_for_timeout(230)
        current = position()
        assert abs(sum(current)-sum(initial)) <= 1, (initial, current)
        if width >= 390:
            assert abs(current[0]-initial[0]) <= 1
        print('agenda', width, current, flush=True)
    expect(locate('#event-hitori-birthday')).to_be_visible()

    go('room/photobooth', '#photo-caption')
    locate('#photo-caption').fill('放学后，去排练！')
    page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
    trigger = locate('.room-quick-nav button')
    paper = locate('.photo-paper')
    top = paper.bounding_box()['y']
    trigger.press('Enter')
    panel = locate('#room-directory')
    expect(panel.locator('a[aria-current=page]')).to_have_count(1)
    expect(panel.locator('a')).to_have_count(39)
    for index, size in enumerate([12, 10, 8, 9]):
        panel.locator('.quick-groups button').nth(index).click()
        expect(panel.locator('a:visible')).to_have_count(size)
        assert abs(paper.bounding_box()['y']-top) <= 1
    page.keyboard.press('Escape')
    expect(trigger).to_be_focused()
    expect(trigger).to_have_attribute('aria-expanded', 'false')
    expect(locate('#photo-caption')).to_have_value('放学后，去排练！')

    go('room/jigsaw', '.jigsaw-board')
    first = locate('[data-tile="0"]')
    if first.get_attribute('data-slot') != '7':
        first.click()
        locate('[data-slot="7"]').click()
    if locate('[data-slot="0"]').get_attribute('data-tile') == '7':
        locate('[data-slot="0"]').click()
        locate('[data-slot="3"]').click()
    locate('#jigsaw-hint').press('Enter')
    page.emulate_media(reduced_motion='reduce')
    expect(locate('.hint-slip')).to_contain_text('8 → 1')
    expect(locate('.hint-fixed')).to_have_attribute('data-slot', '0')
    expect(locate('.hint-origin')).to_have_attribute('data-slot', '7')
    locate('[data-slot="7"]').click()
    expect(locate('.hint-slip')).to_have_count(0)


if __name__ == '__main__':
    dist = Path(os.getenv('DIST', 'dist')).resolve()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(dist)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM_EXECUTABLE') or None)
        for width, height in [(390, 844), (1440, 900), (320, 700)]:
            context = browser.new_context(viewport=dict(width=width, height=height), has_touch=width<800, is_mobile=width<800)
            if width == 320:
                context.add_init_script("""localStorage.setItem('hitori-room:preferences:v1',
                    JSON.stringify({version:1,font:1.3,line:2.4,motion:'reduce'}));
                    document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='19px')""")
            page = context.new_page()
            page.set_default_timeout(5000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            check(page, f'http://127.0.0.1:{server.server_port}/patrol-retest-demo/', width)
            assert not errors, errors
            print(width, 'PASS', flush=True)
            context.close()
        browser.close()
    server.shutdown()
