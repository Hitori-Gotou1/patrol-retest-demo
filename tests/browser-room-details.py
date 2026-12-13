"""Run against npm run preview after building. Uses fresh contexts and only local drafts."""
import os
import struct
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
OUT = Path(os.getenv("HITORI_QA_OUTPUT", "/tmp/hitori-room-details"))
OUT.mkdir(exist_ok=True, parents=True)


def verify(browser, width):
    mobile = width < 700
    context = browser.new_context(viewport=dict(width=width, height=844 if mobile else 900),
                                  has_touch=mobile, is_mobile=mobile, locale="zh-CN",
                                  reduced_motion="reduce" if width == 320 else "no-preference")
    page = context.new_page()
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    loc = page.locator
    wait = page.wait_for_timeout

    def go(route, selector):
        page.goto(BASE + "#/" + route, wait_until="domcontentloaded")
        loc(selector).first.wait_for()
        wait(750)
        page.evaluate("document.fonts.ready")

    def tap(button):
        if isinstance(button, str):
            button = loc(button)
        button.tap() if mobile else button.click()
        wait(240)

    def named(label):
        return page.get_by_role("button", name=label, exact=True)

    def place(selector, y):
        loc(selector).first.evaluate("(e,y)=>scrollBy({top:e.getBoundingClientRect().top-y,behavior:'instant'})", y)
        wait(220)

    def snap(key):
        page.screenshot(path=OUT / f"{width}-{key}.png")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), key
        print(width, key, "OK", flush=True)

    def download(button, key, size):
        with page.expect_download() as event:
            tap(button)
        path = OUT / f"{width}-{key}.png"
        event.value.save_as(path)
        data = path.read_bytes()
        assert struct.unpack(">II", data[16:24]) == size
        return data

    go("#gallery", ".gallery-image-button")
    cards = loc(".gallery-image-button")
    expect(cards).to_have_count(9)
    place("#gallery-grid article:nth-child(9)", 195)
    tap(cards.nth(8))
    for n in (10, 11):
        tap("#lightbox-next")
        expect(loc("#lightbox-count")).to_contain_text(str(n)+" /")
    expect(loc("#lightbox-image")).to_have_attribute("data-state", "ready")
    title = loc("#lightbox-title").inner_text()
    wait(300)
    tap("#lightbox-close")
    expect(cards).to_have_count(18)
    expect(cards.nth(10)).to_be_focused()
    expect(loc(".gallery-card.is-resume h3")).to_have_text(title)
    wait(560)
    assert 0 < loc(".wall-bookmark").bounding_box()["y"] < 740
    snap("wall")
    tap(".wall-bookmark button")
    expect(cards.nth(8)).to_be_focused()
    tap(cards.nth(8))
    expect(loc("#lightbox")).to_be_visible()
    page.keyboard.press("Escape")
    expect(cards.nth(8)).to_be_focused()
    expect(loc(".wall-bookmark")).to_have_count(0)

    go("room/photobooth", "#photo-caption")
    caption = "放学后的晚风穿过下北泽的街角，我们约好下一场演出也要四个人一起站上舞台。"
    loc("#photo-caption").fill(caption)
    tap(named("相片文字字体：宋体"))
    lines = loc(".photo-paper .print-caption tspan").all_text_contents()
    assert len(lines) == 2 and lines[0].endswith("，") and "".join(lines) == caption, lines
    assert loc(".caption-proof text").all_text_contents() == lines
    place(".photo-paper", 172 if mobile else 240)
    snap("photo")
    download("#photo-export", "print", (1080,1350))
    loc("#photo-caption").fill("今天，也和大家站在一起。")
    for name in ("粉色放学后", "今晚的舞台"):
        tap(named(name))
        tap("#save-to-works")
        expect(loc(".work-save-bar p")).to_contain_text("已放进")
        expect(loc("#save-to-works")).to_be_enabled()

    go("room/decorate", "#hang-work")
    choices = loc(".hang-picks button")
    expect(choices).to_have_count(2)
    assert choices.nth(0).inner_text() != choices.nth(1).inner_text()
    frames = loc('[data-object^="art-"]')
    for i in (1,0):
        tap(choices.nth(i))
        tap("#hang-work")
        expect(frames).to_have_count(2-i)
    first, last = [frames.nth(i).bounding_box() for i in (0,1)]
    assert first["x"] + first["width"] <= last["x"] + 1, (first,last)
    place(".play-editor-svg", 132 if mobile else 203)
    if mobile:
        # Scroll the light buttons behind the pinned room while browsing the prints.
        loc(".hang-picks").evaluate("""picks => {
            const tools = picks.closest('.editor-workspace-tools')
            const canvas = document.querySelector('.editor-workspace-canvas')
            tools.scrollTop += picks.previousElementSibling.getBoundingClientRect().top
                - canvas.getBoundingClientRect().bottom - 8
        }""")
        for frame in (frames.first, frames.last):
            assert frame.evaluate("""frame => {
                const {left, top, width, height} = frame.getBoundingClientRect()
                return [0.25, 0.5, 0.75].every(y =>
                    frame.contains(document.elementFromPoint(left + width / 2, top + height * y)))
            }"""), "A toolbar covers the hanging photo"
    snap("room")
    prev = frames.last.get_attribute("transform")
    frames.first.press("ArrowLeft")
    wait(450)
    page.reload(wait_until="domcontentloaded")
    expect(frames).to_have_count(2)
    expect(frames.last).to_have_attribute("transform", prev)
    expect(loc(".hang-picks small")).to_have_count(2)
    download(".room-light-options .primary", "room-print", (1440,930))

    go("room/guestbook", "#letter-kind")
    loc("#letter-kind").select_option(label="点歌")
    loc("#letter-message").fill("想把这首歌送给第一次登台的自己。")
    loc("#letter-name").fill("后排听众")
    tap("#letter-consent")
    place(".guestbook-send", 574 if mobile else 682)
    expect(loc(".guestbook-send a").first).to_have_attribute("href", "#guestbook-title")
    tap(loc(".guestbook-send a").first)
    expect(loc("#letter-song")).to_be_focused()
    expect(loc("#error-song")).to_contain_text("还差歌名")
    expect(loc("#letter-name")).to_have_value("后排听众")
    snap("book")
    loc("#letter-kind").select_option(label="留言")
    expect(loc("#error-song")).to_have_count(0)
    assert len(context.pages) == 1

    go("room/concert", "#concert-launch")
    for i in (1,2):
        if i == 2:
            tap('[data-option="basic"]')
            tap('[data-option="warm"]')
        tap("#concert-launch")
        tap(loc("[data-response]").last)
        expect(loc(".concert-history li")).to_have_count(i)
        if i == 1:
            original = download(named("保存演出海报 ↓"), "original", (1080,1380))
        tap(named("筹备下一场"))
    page.reload(wait_until="domcontentloaded")
    expect(loc(".concert-history li")).to_have_count(2)
    place(".concert-history", 415 if mobile else 530)
    snap("concert")
    trigger = named("查看第 1 场海报")
    tap(trigger)
    expect(loc(".concert-history dialog")).to_be_visible()
    reprint = download(named("另存海报 PNG ↓"), "reprint", (1080,1380))
    assert original == reprint, "Reprint changed the poster"
    page.go_back()
    expect(trigger).to_be_focused()
    expect(loc('[data-option="warm"]')).to_have_attribute("aria-pressed", "true")
    tap(trigger)
    page.keyboard.press("Escape")
    expect(loc(".concert-history dialog")).to_be_hidden()

    go("room/practice", "#practice-start")
    for key, value in [("practice-track","吉他独奏"), ("practice-goal","把最后两个和弦接顺"),
                       ("focus-minutes","1"), ("break-minutes","0")]:
        loc("#"+key).fill(value)
    tap("#practice-start")
    wait(11800)
    tap(named("结束本轮"))
    tap(named("保存实际时长并结束"))
    loc(".ledger-controls select").select_option("month")
    tap(named("上个月"))
    tap(named("下个月"))
    place(".practice-trend", 148 if mobile else 200)
    row = loc(".ledger-dates.is-month")
    assert row.evaluate("e=>e.scrollWidth<=e.clientWidth")
    today = loc('.ledger-day[aria-current="date"]')
    expect(today).to_have_attribute("aria-pressed","true")
    assert int(today.get_attribute("data-seconds")) >= 11
    snap("practice")
    today.press("ArrowDown" if int(today.inner_text().split()[0]) < 21 else "ArrowUp")
    expect(today).to_have_attribute("aria-pressed","false")
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with sync_playwright() as runner:
        browser = runner.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
        for size in os.getenv("WIDTHS","390 1440 320").split():
            verify(browser, int(size))
        browser.close()
