"""Exercise the five home chapters on a production preview, without posting data."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
OUT = Path(os.getenv("HITORI_QA_OUTPUT", "/tmp/hitori-home-sequence"))
OUT.mkdir(parents=True, exist_ok=True)


def check(browser, width):
    mobile, reduced = width < 700, width == 320
    ctx = browser.new_context(viewport={"width":width, "height":844 if mobile else 900},
                              has_touch=mobile, is_mobile=mobile, locale="zh-CN",
                              reduced_motion="reduce" if reduced else "no-preference")
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    loc, wait = p.locator, p.wait_for_timeout
    nav = p.get_by_role("navigation", name="主导航")

    def tap(el):
        if isinstance(el, str):
            el = loc(el)
        el.tap() if mobile else el.click()

    def tap_visible(el):
        # Don't let Playwright scroll the player into the middle of the viewport.
        # We want to verify that the controls already respond exactly where drawn.
        if isinstance(el, str):
            el = loc(el)
        expect(el).to_be_visible()
        box = el.bounding_box()
        x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
        assert el.evaluate("(el,[x,y])=>el.contains(document.elementFromPoint(x,y))", [x,y])
        (p.touchscreen.tap if mobile else p.mouse.click)(x,y)

    def go(target):
        tap(nav.locator(f'a[href$="#{target}"]'))
        p.wait_for_function("""id => Math.abs(document.getElementById(id).getBoundingClientRect().top) < 2
                           && !document.documentElement.classList.contains('scene-jump')""", arg=target, timeout=8000)
        expect(nav.locator(f'a[href$="#{target}"]')).to_have_attribute("aria-current","location")

    def snap(name):
        wait(450)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), name
        p.screenshot(path=OUT / f"{width}-{name}.png")

    p.goto(URL, wait_until="networkidle")
    snap("home")
    assert loc("#hero-image").bounding_box()["y"] >= loc(".site-navigation-header").bounding_box()["height"] - 10
    go("video")
    # Emulate a late gallery row after the first direct jump.
    wall = loc("#gallery")
    wall.evaluate("""el => {
        const row = document.createElement('div')
        row.id = 'late-print'
        row.style.height = '128px'
        el.append(row)
    }""")
    wait(350)
    assert abs(loc("#video").bounding_box()["y"]) < 2
    p.keyboard.press("Shift")
    p.evaluate("scrollBy({top:150,behavior:'instant'})")
    loc("#late-print").evaluate("row => row.style.height='192px'")
    wait(350)
    assert loc("#video").bounding_box()["y"] < -20, "Jump overrode manual reading"
    loc("#late-print").evaluate("row => row.remove()")
    go("home")
    p.evaluate("""() => {
      window.stops = []
      new MutationObserver(() => stops.push(document.body.dataset.activeScene))
        .observe(document.body, {attributes:true, attributeFilter:['data-active-scene']})
    }""")
    # Simulate a pending cloud page independently of the short, settled-wall check.
    wall.evaluate("""el => {
        el.setAttribute('data-gallery-loading', '')
        document.documentElement.style.overflowAnchor = 'none'
    }""")
    go("video")
    assert set(p.evaluate("stops")) <= {"video","home"}
    tap_visible(p.get_by_role("button", name="私人放映", exact=True))
    with p.expect_file_chooser() as picker:
        loc("#choose-video").press("Enter")
    picker.value.set_files([])
    wall.evaluate("""el => {
        const row = document.createElement('div')
        row.id = 'delayed-print'
        row.style.height = '600px'
        el.append(row)
        el.removeAttribute('data-gallery-loading')
    }""")
    p.wait_for_function("Math.abs(document.getElementById('video').getBoundingClientRect().top) < 2", timeout=5000)
    expect(nav.locator('a[href$="#video"]')).to_have_attribute('aria-current','location')
    loc("#delayed-print").evaluate("row => row.remove()")
    p.wait_for_function("Math.abs(document.getElementById('video').getBoundingClientRect().top) < 2", timeout=5000)
    p.evaluate("document.documentElement.style.removeProperty('overflow-anchor')")
    tap_visible(p.get_by_role("button", name="原曲导听", exact=True))
    snap("video")
    if mobile:
        tap(loc(".track-index button").last)
        expect(loc(".listening-grid article").last).to_be_focused()
        snap("track4")
        go("video")
    tap_visible(p.get_by_role("button", name="练习唱片", exact=True))
    tap_visible(".music-play")
    p.wait_for_function("!document.querySelector('.music-player audio').paused")
    tap_visible(p.get_by_role("button", name="私人放映", exact=True))
    assert loc(".music-player audio").evaluate("el=>el.paused")
    snap("film")
    assert abs(loc('#video').bounding_box()['y']) < 3, "Switching media moved the chapter"
    assert loc('#choose-video').evaluate("""b => {
        const r=b.getBoundingClientRect(), screen=b.closest('#video-empty').getBoundingClientRect()
        return r.right < screen.left+screen.width*.61 && r.height>=44
    }""")
    with p.expect_file_chooser() as fc:
        tap("#choose-video")
    assert fc.value.element.get_attribute("id") == "video-file"
    go("gallery")
    loc("#gallery-search").fill("一起，走向晴天")
    expect(loc(".gallery-image-button")).to_have_count(1)
    wait(650)
    loc(".gallery-filter-chips").evaluate("(e,y)=>scrollBy({top:e.getBoundingClientRect().top-y,behavior:'instant'})",140 if mobile else 108)
    snap("print")
    tap(".gallery-image-button")
    tap("#lightbox-close")
    expect(loc(".gallery-image-button")).to_be_focused()
    go("theater")
    for scene in ("name","box","guitar"):
        tap(f'.scene-controls button[data-scene="{scene}"]')
        expect(loc('#bocchi-theater')).to_have_attribute('data-scene',scene)
    snap("last")
    art = loc(".theater-visual").bounding_box()
    bubble = loc(".thought-bubble").bounding_box()
    assert (art["y"]+art["height"] <= bubble["y"]+1 if mobile else art["x"]+art["width"] <= bubble["x"]+1)
    go("about")
    framing = "full" if mobile else "close"
    tap(f'[data-lens="{framing}"]')
    for member in ("ryo","kita","hitori","nijika"):
        tap("#tab-"+member)
        expect(loc("#about")).to_have_attribute("data-member",member)
        expect(loc("#about")).to_have_attribute("data-transitioning","false")
        expect(loc(".cast-art")).to_have_attribute("data-framing",framing)
    snap("lens")
    tap(".cast-portrait-trigger")
    expect(loc(".cast-response p")).to_be_visible()
    snap("reaction")
    assert not errors, errors
    ctx.close()
    print(width, "PASS", flush=True)


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM_EXECUTABLE","/usr/bin/chromium"))
    for width in os.getenv("WIDTHS","390 1440 320").split():
        check(browser, int(width))
    browser.close()
