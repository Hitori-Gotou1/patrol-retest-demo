"""Regression checks for short screens, string gestures, the wall and the screening room."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
ERRORS = []


def page_for(browser, w, h, reduce=False):
    page = browser.new_page(viewport=dict(width=w, height=h), is_mobile=w < 1000, has_touch=w < 1000,
                            reduced_motion="reduce" if reduce else "no-preference", locale="zh-CN")
    page.on("pageerror", lambda error: ERRORS.append(str(error)))
    return page


def landscape(browser):
    p = page_for(browser, 667, 375, True)
    p.goto(URL, wait_until="networkidle")
    p.locator(".pick").tap()
    p.locator(".pick").tap()
    for w, h in [(568, 320), (667, 375), (740, 360), (812, 375), (844, 390), (932, 430), (960, 540)]:
        p.set_viewport_size(dict(width=w, height=h))
        p.wait_for_timeout(150)
        targets = p.locator(".pick, .hero-actions a, .band-pass, .hero-bottom .scroll-cue")
        expect(targets).to_have_count(8)
        assert targets.evaluate_all("""list => list.every(el => {
          const r = el.getBoundingClientRect();
          return r.top >= document.querySelector('.site-navigation-header').getBoundingClientRect().bottom &&
            r.bottom <= innerHeight && r.width >= 44 && r.height >= 44 &&
            el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        })"""), (w, h)
        assert p.evaluate("scrollY === 0 && document.documentElement.scrollWidth <= innerWidth")
    p.locator(".band-pass").nth(2).tap()
    expect(p.locator("#about")).to_have_attribute("data-member", "ryo")
    p.close()


def swipe(p, start, end, vertical=False):
    pads = p.locator(".string-pads button")
    a, b = pads.nth(start).bounding_box(), pads.nth(end).bounding_box()
    x, y = a["x"] + a["width"] / 2, a["y"] + 40
    tx, ty = (x, y - 105) if vertical else (b["x"] + b["width"] / 2, y)
    if p.viewport_size["width"] >= 1000:
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(tx, ty)
        p.mouse.up()
    else:
        session = p.context.new_cdp_session(p)
        for event, points in [("touchStart", [dict(x=x, y=y)]), ("touchMove", [dict(x=tx, y=ty)]), ("touchEnd", [])]:
            session.send("Input.dispatchTouchEvent", dict(type=event, touchPoints=points))
        session.detach()


def strings(browser, w, h, enabled):
    p = page_for(browser, w, h, w == 320)
    p.add_init_script("""{
      window.starts = 0;
      const native = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        window.starts++;
        return native.apply(this, args)
      };
    }""")
    if enabled:
        p.add_init_script("""localStorage.setItem('hitori-room:sound:v1', JSON.stringify({
          version:1, effectsEnabled:true, muted:false, music:.35, effects:.18, ambience:.18
        }))""")
    p.goto(URL + "#/#about", wait_until="networkidle")
    loc = p.locator
    loc(".instrument-toggle").click()
    expect(loc(".string-pads button")).to_have_count(6)
    p.wait_for_timeout(750)
    for start, end, expected in [(0, 5, "E₂ › A₂ › D₃ › G₃ › B₃ › E₄"), (5, 0, "E₄ › B₃ › G₃ › D₃ › A₂ › E₂")]:
        before = p.evaluate("starts")
        swipe(p, start, end)
        expect(loc(".instrument-phrase")).to_have_text(expected)
        expect(loc('.string-pads [data-played="true"]')).to_have_count(6)
        p.wait_for_timeout(380)
        assert p.evaluate("starts") == before + (6 if enabled else 0)
        expect(loc("#about")).to_have_attribute("data-member", "hitori")
    loc(".instrument-pad").first.press("Space")
    expect(loc(".instrument-phrase")).to_have_count(0)
    loc("#tab-ryo").click()
    expect(loc("#about")).to_have_attribute("data-member", "ryo")
    expect(loc(".instrument-toggle")).to_have_attribute("aria-expanded", "false")
    loc(".instrument-toggle").click()
    p.wait_for_timeout(750)
    expect(loc(".string-pads button")).to_have_count(4)
    expect(loc(".string-pads")).to_be_in_viewport(ratio=1)
    swipe(p, 3, 0)
    expect(loc(".instrument-phrase")).to_have_text("G₂ › D₂ › A₁ › E₁")
    if w < 1000:
        p.wait_for_timeout(320)
        loc(".instrument-pad").first.tap()
        expect(loc(".instrument-status")).to_contain_text("E₁")
        p.wait_for_timeout(120)
        before = p.evaluate("[starts, scrollY]")
        swipe(p, 2, 2, vertical=True)
        p.wait_for_function("y => scrollY > y + 10", arg=before[1])
        assert p.evaluate("starts") == before[0]
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.close()


def video(browser):
    p = page_for(browser, 390, 844, True)
    # Force a late wall resize without depending on a real cloud account or on
    # Chromium's optional automatic scroll anchoring.
    p.add_init_script("""document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.overflowAnchor = 'none';
        new MutationObserver((_, observer) => {
          const wall = document.querySelector('#gallery:not(.scene-pending)');
          if (wall) { wall.setAttribute('data-gallery-loading',''); observer.disconnect(); }
        }).observe(document.documentElement, {childList:true, subtree:true});
    })""")
    p.goto(URL + "#/#video", wait_until="networkidle")
    loc = p.locator
    at_top = "Math.abs(document.querySelector('#video').getBoundingClientRect().top) < 2"
    p.wait_for_function(at_top)
    loc("#gallery").evaluate("e => e.style.paddingBottom = '540px'")
    p.wait_for_timeout(200)
    assert p.evaluate(at_top)
    p.mouse.wheel(0, 240)
    p.wait_for_function("document.querySelector('#video').getBoundingClientRect().top < -160")
    loc("#gallery").evaluate("e => {e.style.paddingBottom = '600px'; e.removeAttribute('data-gallery-loading')}")
    p.wait_for_timeout(220)
    assert loc("#video").bounding_box()["y"] < -50
    expect(loc('.song-links a[href^="https://anxmusic.lnk.to/"]')).to_have_count(4)
    expect(loc('.song-links .song-note')).to_have_count(4)
    loc(".media-tabs button").nth(1).tap()
    third = loc(".music-tracklist button").nth(2)
    third.tap()
    loc(".closing-actions button").tap()
    expect(loc(".media-tabs button").nth(1)).to_be_focused()
    expect(third).to_have_attribute("aria-current", "true")
    p.close()


def favorites(browser):
    p = page_for(browser, 390, 844, True)
    p.goto(URL + "#/#gallery", wait_until="networkidle")
    loc = p.locator
    loc("#gallery-search").fill("站主提供")
    expect(loc(".gallery-card h3").first).to_have_text("开演之前")
    for index in [0, 2]:
        loc(".gallery-card .favorite").nth(index).tap()
    loc(".gallery-image-button").first.tap()
    loc(".contact-toggle").tap()
    expect(loc(".saved-mark")).to_have_count(2)
    for number in ["03", "01"]:
        loc(".jump-saved").tap()
        expect(loc("#lightbox-count")).to_contain_text(number + " /")
    loc(".lightbox-favorite").tap()
    loc("#lightbox-close").tap()
    loc(".gallery-favorites-only").tap()
    expect(loc(".gallery-card")).to_have_count(1)
    title = loc(".gallery-card h3").inner_text()
    loc(".gallery-image-button").tap()
    loc(".lightbox-favorite").tap()
    loc("#lightbox-close").tap()
    expect(loc(".undo-caption")).to_contain_text(title)
    loc(".undo-favorite").tap()
    expect(loc(".gallery-card h3")).to_have_text(title)
    expect(loc("#gallery-search")).to_have_value("站主提供")
    expect(loc(".gallery-image-button")).to_be_focused()
    p.close()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM", "/usr/bin/chromium"))
    for check, args in [(landscape, ()), (strings, (390, 844, True)), (strings, (320, 640, False)),
                        (strings, (1440, 900, False)), (video, ()), (favorites, ())]:
        check(browser, *args)
        assert not ERRORS, ERRORS
        print("PASS", check.__name__, *args, flush=True)
    browser.close()
