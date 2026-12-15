"""Check the opening cue, instrument, stage, contact strip and player on a built preview."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
OUT = Path(os.getenv("HITORI_QA_OUTPUT", "/tmp/hitori-home-encore"))
OUT.mkdir(exist_ok=True, parents=True)


def check(browser, width, height):
    mobile = width < 700
    p = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile,
                         is_mobile=mobile, locale="zh-CN", reduced_motion="reduce" if width == 320 else "no-preference")
    loc = p.locator
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))

    def press(target):
        element = loc(target) if isinstance(target, str) else target
        element.tap() if mobile else element.click()

    def go(scene):
        press(p.get_by_role("navigation", name="主导航").locator(f'a[href$="#{scene}"]'))
        p.wait_for_function("""id => Math.abs(document.getElementById(id).getBoundingClientRect().top)<2 &&
                            !document.documentElement.classList.contains('scene-jump')""", arg=scene)
        p.wait_for_timeout(300)

    def snap(name, delay=440):
        p.wait_for_timeout(delay)
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        p.screenshot(path=OUT / f"{width}-{name}.png")

    def visible(selector):
        assert loc(selector).evaluate("""el => {
            const r = el.getBoundingClientRect()
            return r.top >= document.querySelector('.site-navigation-header').getBoundingClientRect().bottom-1
                && r.bottom <= innerHeight+1
        }"""), (width, selector, loc(selector).bounding_box())

    p.goto(URL, wait_until="networkidle")
    for _ in range(3):
        press(".pick")
    expect(loc(".scroll-cue")).to_contain_text("山田凉")
    snap("cue", 980)
    press(".scroll-cue")
    expect(loc("#about")).to_have_attribute("data-member", "ryo")
    expect(loc("#tab-ryo")).to_have_attribute("aria-selected", "true")
    snap("handoff", 900)
    press(".instrument-toggle")
    snap("bass", 800)
    visible(".instrument-console")
    press(loc(".instrument-pad").first)
    expect(loc(".instrument-status")).to_contain_text("静音")
    press("#tab-kita")
    expect(loc("#about")).to_have_attribute("data-member", "kita")
    expect(loc(".instrument-console")).to_have_count(0)
    go("home")
    press(".hero-actions .button")
    expect(loc("#about")).to_have_attribute("data-member", "ryo")
    # The previous smooth scroll may still be moving when the long jump starts.
    go("theater")
    assert abs(loc("#theater").bounding_box()["y"]) < 2
    press("#enter-starry")
    dlg = loc("#starry-live-dialog")
    expect(dlg).to_have_attribute("data-phase", "ready", timeout=8500)
    snap("stage")
    assert dlg.evaluate("el=>el.scrollWidth <= el.clientWidth+1")
    for person in ("nijika", "kita", "hitori", "ryo"):
        press(f'[data-stage-member="{person}"]')
        expect(dlg).to_have_attribute("data-selected-member", person)
        expect(loc(".starry-solo-portrait")).to_be_visible()
    snap("solo")
    for i in (1, 2, 3, 4, 1):
        press("#starry-beat")
        expect(loc(".beat-count .current")).to_have_text(str(i))
        if i == 1:
            snap("beat", 95)
        p.wait_for_timeout(215)
    press("#starry-replay")
    if width != 320:
        press("#starry-skip")
    expect(loc(".beat-count .current")).to_have_count(0)
    press("#starry-exit")
    expect(loc("#enter-starry")).to_be_focused()
    go("gallery")
    press('[data-photo-id="quiet-guitar"]')
    snap("light", 780)
    press(".contact-toggle")
    snap("strip", 750)
    press(loc(".contact-strip button").nth(2))
    expect(loc("#lightbox-count")).to_contain_text("03 /")
    # Keyboard navigation should move the one tab stop as well as the selected image.
    loc(".contact-strip button").nth(2).focus()
    p.keyboard.press("ArrowRight")
    expect(loc(".contact-strip button").nth(3)).to_be_focused()
    expect(loc(".contact-strip button").nth(3)).to_have_attribute("aria-current", "true")
    p.wait_for_function("document.querySelector('#lightbox-image').naturalWidth > 0")
    press("#lightbox-close")
    expect(loc(".gallery-image-button").nth(3)).to_be_focused()
    loc("#gallery-search").fill("把心事，弹给夜晚听")
    expect(loc(".gallery-image-button")).to_have_count(1)
    press(".gallery-image-button")
    expect(loc("#lightbox-close")).to_be_visible()
    expect(loc(".contact-toggle")).to_have_count(0)
    press("#lightbox-close")
    go("video")
    press(p.get_by_role("button", name="练习唱片", exact=True))
    snap("album")
    visible(".music-tracklist")
    press(".music-play")
    p.wait_for_function("!document.querySelector('.music-player audio').paused")
    y = p.evaluate("scrollY")
    press(loc(".music-tracklist button").last)
    expect(loc(".music-tracklist button").last).to_have_attribute("aria-current", "true")
    p.wait_for_function("!document.querySelector('.music-player audio').paused")
    snap("song", 790)
    assert abs(p.evaluate("scrollY") - y) < 2
    for selector in (".music-sleeve", ".music-transport", "#music-progress", ".music-tracklist"):
        visible(selector)
    assert not errors, errors
    print(width, "PASS", flush=True)
    p.close()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
    for w in map(int, os.getenv("WIDTHS", "390 1440 320").split()):
        check(browser, w, {390: 844, 1440: 900, 320: 640}[w])
    browser.close()
