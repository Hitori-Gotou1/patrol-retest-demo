"""Run against a production preview. Only local preferences are changed."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")


def check(browser, width, height, motion="normal", sound="off"):
    mobile = width < 800
    page = browser.new_page(viewport={"width": width, "height": height}, locale="zh-CN",
                            has_touch=mobile, is_mobile=mobile,
                            reduced_motion="reduce" if motion == "system" else "no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""{
        window.starts = 0;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
            window.starts++;
            return start.apply(this, args);
        };
    }""")
    if motion == "site":
        page.add_init_script("localStorage.setItem('hitori-room:preferences:v1', JSON.stringify({version:1,motion:'reduce'}))")
    if sound != "off":
        muted = "true" if sound == "muted" else "false"
        page.add_init_script("""localStorage.setItem('hitori-room:sound:v1', JSON.stringify({
            version:1, effectsEnabled:true, music:.35, effects:.18, ambience:.18, muted:%s
        }))""" % muted)
    page.goto(BASE, wait_until="networkidle")
    loc = page.locator
    expect(page.get_by_role("heading", name="把心跳，弹给世界听。")).to_be_visible()
    pick = page.get_by_role("button", name="拨一下吉他")
    expect(pick).to_be_visible()
    assert page.evaluate("window.starts === 0 && document.documentElement.scrollWidth <= innerWidth")
    if height >= 640:
        for target in [pick, loc(".hero-actions .button"), loc(".hero-actions .text-link")]:
            assert target.evaluate("""el => {
              const r = el.getBoundingClientRect();
              return [r.left + 2, r.right - 2].every(x =>
                el.contains(document.elementFromPoint(x, r.top + r.height / 2)));
            }"""), (width, target)
    before = loc(".hero-actions").bounding_box()
    if mobile:
        pick.tap()
    else:
        pick.focus()
        page.keyboard.press("Enter")
    expect(loc("#home .band-preview .lit")).to_have_count(1)
    if motion != "normal":
        assert loc("#home").evaluate("e=>!e.getAnimations({subtree:true}).length")
    if sound == "on":
        page.wait_for_function("starts === 1", timeout=3000)
    # Rapid repeats must not stack waveforms or leave the active member behind.
    pick.evaluate("el=>{el.click();el.click();el.click()}")
    expect(loc("#home [role=status]")).to_contain_text("喜多郁代")
    if motion == "normal":
        expect(loc("#home .ring")).to_have_count(1)
    expect(loc("#home .ring")).to_have_count(0, timeout=2500)
    assert before == loc(".hero-actions").bounding_box()
    if sound != "on":
        assert page.evaluate("starts") == 0
    link = loc(".hero-actions .button" if width != 320 else ".hero-actions .text-link")
    link.click()
    page.wait_for_function("""id => location.hash.endsWith('#' + id) &&
                           Math.abs(document.getElementById(id).getBoundingClientRect().top) < 2""",
                           arg="theater" if width == 320 else "about", timeout=8000)
    assert not errors, errors
    page.close()
    print(width, height, motion, sound, "PASS", flush=True)


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
    check(browser, 390, 844)
    check(browser, 1440, 900, sound="on")
    check(browser, 320, 640, motion="system")
    check(browser, 360, 720, motion="site", sound="muted")
    check(browser, 667, 375)
    check(browser, 844, 390)
    browser.close()
