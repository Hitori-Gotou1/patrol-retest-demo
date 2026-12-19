"""Check the member passes, floating home note, venue entrance and demo bar controls."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")


def check(browser, width, height):
    phone = width < 700
    page = browser.new_page(viewport=dict(width=width, height=height), is_mobile=phone,
                            has_touch=phone, locale="zh-CN",
                            reduced_motion="reduce" if width == 320 else "no-preference")
    loc = page.locator
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def tap(target):
        button = loc(target) if isinstance(target, str) else target
        button.tap() if phone else button.click()

    def settled(scene):
        page.wait_for_function("""id => Math.abs(document.getElementById(id).getBoundingClientRect().top) < 2
            && !document.documentElement.classList.contains('scene-jump')""", arg=scene)

    def go(scene):
        tap(page.get_by_role("navigation", name="主导航").locator(f'a[href$="#{scene}"]'))
        settled(scene)

    page.goto(URL, wait_until="networkidle")
    tap(".pick")
    tap(".pick")
    expect(loc(".scroll-cue")).to_contain_text("伊地知虹夏")
    passes = loc(".band-pass")
    expect(passes).to_have_count(4)
    for i, member in enumerate(("hitori", "nijika", "ryo", "kita")):
        assert passes.nth(i).evaluate("""e=>{
            const r=e.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && e.contains(document.elementFromPoint(
                r.x+r.width/2, r.y+r.height/2));
        }"""), (width, member)
    tap(passes.nth(2))
    settled("about")
    expect(loc("#about")).to_have_attribute("data-member", "ryo")
    go("home")
    expect(loc(".scroll-cue")).to_contain_text("山田凉")
    passes.last.press("Enter")
    settled("about")
    expect(loc("#about")).to_have_attribute("data-member", "kita")
    go("home")

    tap("#buddy-launcher")
    tap(loc(".buddy-members button").nth(2))
    expect(loc("#buddy-dialog-title")).to_contain_text("山田凉")
    expect(loc(".buddy-reply")).to_contain_text("听一听")
    tap(".buddy-fold")
    expect(loc("#buddy-dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(loc("#buddy-launcher")).to_be_focused()
    tap("#buddy-launcher")
    go("theater")
    expect(loc("#buddy-dialog")).to_have_count(0)
    loc(".starry-street").scroll_into_view_if_needed()
    loc(".starry-street").evaluate("e=>e.decode()")
    tap("#enter-starry")
    expect(loc("#starry-live-dialog")).to_be_visible()
    if width == 320:
        expect(loc("#starry-live-dialog")).to_have_attribute("data-phase", "ready")
    tap("#starry-exit")
    expect(loc("#enter-starry")).to_be_focused()

    go("video")
    tap(page.get_by_role("button", name="练习唱片", exact=True))
    markers = loc(".practice-markers button")
    audio = loc(".music-player audio")
    for i, name in enumerate(("PINK", "BLUE", "SOUND")):
        tap(loc(".music-tracklist button").nth(i))
        expect(loc(".music-sleeve")).to_contain_text(name)
        expect(markers.first).to_have_attribute("aria-current", "true")
    for index in (3, 1, 0):
        tap(markers.nth(index))
        expect(markers.nth(index)).to_have_attribute("aria-current", "true")
        assert audio.evaluate("(e,s)=>e.paused && Math.abs(e.currentTime-s)<.1", index * 3)
    tap(".music-play")
    page.wait_for_function("!document.querySelector('.music-player audio').paused")
    tap(markers.nth(2))
    page.wait_for_function("document.querySelector('.music-player audio').currentTime>=6")
    assert not audio.evaluate("e=>e.paused")
    loc("#music-progress").press("End")
    expect(loc(".music-play")).to_have_attribute("aria-label", "再听一次")
    expect(loc(".music-status")).to_contain_text("已播完")
    markers.nth(2).press("Enter")
    expect(loc(".music-status")).to_contain_text("0:06")
    assert audio.evaluate("e=>e.paused && Math.abs(e.currentTime-6)<.1")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print(width, "PASS", flush=True)
    page.close()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM", "/usr/bin/chromium"))
    for w in map(int, os.getenv("WIDTHS", "390 1440 320").split()):
        check(browser, w, {390: 844, 1440: 900, 320: 640}[w])
    browser.close()
