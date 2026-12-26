"""Run against the project-base production preview. Requires Playwright, Chromium and ffmpeg."""
import os
import re
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
OUT = Path(os.getenv("HITORI_QA_OUTPUT", "/tmp/hitori-home-verse"))
OUT.mkdir(parents=True, exist_ok=True)

# Observe the native APIs, including URLs that never reach the player.
SPY = """{
  window.qa = {made: [], freed: [], contexts: 0, starts: 0};
  for (const [method, list] of [['createObjectURL','made'],['revokeObjectURL','freed']]) {
    const original = URL[method].bind(URL);
    URL[method] = arg => {
      const result = original(arg);
      if (list === 'freed' || arg instanceof File) qa[list].push(result ?? arg);
      return result;
    };
  }
  window.AudioContext = class extends AudioContext {
    constructor(...args) { super(...args); qa.contexts++; }
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function(...args) {
    qa.starts++;
    return start.apply(this, args);
  };
}"""


def clip(width, height):
    path = OUT / f"{width}x{height}.webm"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                    f"testsrc2=size={width}x{height}:rate=12", "-t", "6", "-c:v", "libvpx",
                    "-deadline", "realtime", "-cpu-used", "8", str(path)], check=True)
    return path


def settled(page, scene):
    page.wait_for_function("""id => location.hash.endsWith('#' + id)
        && Math.abs(document.getElementById(id)?.getBoundingClientRect().top) < 2
        && !document.documentElement.classList.contains('scene-jump')""", arg=scene, timeout=10000)
    nav = page.get_by_role("navigation", name="主导航")
    expect(nav.locator('[aria-current="location"]')).to_have_attribute("href", re.compile("#" + scene + "$"))
    if page.viewport_size["width"] == 320:
        assert nav.evaluate("""n => n.scrollWidth <= n.clientWidth &&
            [...n.querySelectorAll('a')].every(a => a.offsetWidth >= 44 && a.offsetHeight >= 44)""")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def go(page, scene):
    page.get_by_role("navigation", name="主导航").locator(f'a[href$="#{scene}"]').click()
    try:
        settled(page, scene)
    except Exception:
        print(page.evaluate("""() => [location.hash, document.body.dataset.activeScene,
            scrollY, document.documentElement.scrollHeight-innerHeight, document.documentElement.className,
            ...[...document.querySelectorAll('main>.scene')].map(el=>[el.id,el.getBoundingClientRect().top])]"""))
        page.screenshot(path=OUT/f"{scene}-failed.png")
        raise


def knocks(page):
    loc = page.locator
    link = loc(".hero-actions .text-link")
    for activation in ("keyboard", "mouse", "repeat"):
        if activation == "keyboard":
            link.press("Enter")
        else:
            link.click()
        settled(page, "theater")
        expect(loc(".scene-controls [aria-pressed=true]")).to_have_attribute("data-scene", "box")
        expect(loc(".theater-visual svg")).to_have_attribute("data-art", "box")
        expect(loc(".knock-echo text")).to_have_count(2)
        expect(loc("#thought-title")).to_have_text("……是来找我的吗？")
        if activation == "repeat":
            break
        loc('button[data-scene="box"]').click()
        expect(loc(".knock-echo")).to_have_count(0)
        loc('button[data-scene="guitar"]').click()
        go(page, "home")
    loc('button[data-scene="name"]').click()
    go(page, "home")
    if page.viewport_size["width"] == 1440:
        with page.context.expect_page() as popup:
            link.click(modifiers=["Control"])
        popup.value.close()
        expect(loc("#bocchi-theater")).to_have_attribute("data-scene", "name")
    go(page, "theater")
    expect(loc("#bocchi-theater")).to_have_attribute("data-scene", "name")
    assert page.evaluate("qa.contexts === 0 && qa.starts === 0")


def film(page, portrait, landscape):
    go(page, "video")
    loc = page.locator
    loc(".media-tabs button").last.click()
    player, picker = loc("#video-player"), loc("#video-file")
    for path, w, h in [(portrait, 540, 960), (landscape, 960, 540), (landscape, 960, 540)]:
        if w == 540:
            with page.expect_file_chooser(timeout=5000) as first:
                loc("#choose-video").click()
            first.value.set_files(path)
        else:
            picker.set_input_files(path)
        page.wait_for_function("""w => {
            const v = document.querySelector('#video-player');
            return v && v.currentSrc === qa.made.at(-1) && v.videoWidth === w && v.readyState >= 1;
        }""", arg=w)
        expect(picker).to_have_value("")
        expect(loc("#video-description")).to_contain_text(f"{w} × {h}")
        expect(loc("#video-description")).to_contain_text("00:06")
        assert player.evaluate("v=>v.paused && v.controls && v.playsInline && getComputedStyle(v).objectFit==='contain'")
        frame = player.bounding_box()
        scale = min(frame["width"]/w, frame["height"]/h)
        print("image", page.viewport_size, round(scale*w, 2), round(scale*h, 2))
        assert abs(frame["width"]/frame["height"] - w/h) < .01
        if w < h and page.viewport_size["width"] == 390:
            assert 190 < scale*w < 210
        actions = loc(".film-actions").bounding_box()
        if page.viewport_size["width"] >= 900:
            assert actions["x"] > frame["x"] + frame["width"] and actions["y"] + actions["height"] <= 900
        else:
            assert actions["y"] >= frame["y"] + frame["height"]
        assert page.evaluate("qa.made.slice(0,-1).every(url=>qa.freed.includes(url))")
        # Metadata alone doesn't establish that the browser can decode the clip.
        player.press("Space")
        page.wait_for_function("""() => {
            const v = document.querySelector('#video-player');
            const quality = v.getVideoPlaybackQuality();
            return !v.paused && v.currentTime > .2 && quality.totalVideoFrames - quality.droppedVideoFrames > 1;
        }""")
    loc(".media-tabs button").first.click()
    assert player.evaluate("v=>v.paused")
    loc(".media-tabs button").last.click()
    before = player.evaluate("v=>[v.src,v.currentTime]")
    picker.set_input_files(dict(name="broken.webm", mimeType="video/webm", buffer=b"no metadata"))
    expect(loc("#video-status")).to_contain_text("无法读取")
    assert player.evaluate("v=>[v.src,v.currentTime]") == before
    assert page.evaluate("qa.freed.includes(qa.made.at(-1)) && !qa.freed.includes(qa.made.at(-2))")
    page.get_by_role("button", name="结束放映").press("Enter")
    expect(loc("#choose-video")).to_be_focused()
    assert page.evaluate("qa.made.every(url=>qa.freed.filter(s=>s===url).length===1)")
    with page.expect_file_chooser(timeout=5000) as chooser:
        loc("#choose-video").press("Enter")
    chooser.value.set_files([])


def gallery(page):
    go(page, "gallery")
    loc = page.locator
    loc(".gallery-filter-toggle").click()
    role, query = loc("#gallery-character"), loc("#gallery-search")
    # WebKit can paint native menus dark even with an explicit light background.
    for menu in (role, loc("#gallery-creator")):
        expect(menu).to_have_css("color-scheme", "light")
    role.select_option("ryo")
    count = loc(".gallery-result-count")
    expect(count).to_contain_text("找到")
    expect(loc(".photo-card-leave-active")).to_have_count(0)
    baseline = count.inner_text()
    total = int(re.search(r"\d+", baseline)[0])
    first = loc(".gallery-image-button").first.get_attribute("data-photo-id")
    query.fill("放学后的公园")
    samples = loc(".sample-prints img")
    expect(samples).to_have_count(min(3, total))
    expect(loc(".gallery-image-button")).to_have_count(0)
    assert samples.first.get_attribute("data-photo-id") == first
    restore = loc(".gallery-suggestion button")
    expect(restore).to_have_text(f"移除关键词，查看 {total} 张")
    if page.viewport_size["width"] == 320:
        query.blur()
        loc(".gallery-filter-chips").evaluate("el => el.scrollIntoView({block:'center', behavior:'instant'})")
        assert loc(".gallery-filter-toggle").evaluate("""el => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.right - 12, r.bottom - 8));
        }""")
    restore.press("Enter")
    expect(count).to_be_focused()
    expect(count).to_have_text(baseline)
    expect(role).to_have_value("ryo")
    expect(loc(".gallery-image-button").first).to_have_attribute("data-photo-id", first)
    print("gallery", baseline, first)
    loc(".gallery-view-switch button").last.click()
    long_query = "未收录的词" * 38
    query.fill(long_query)
    expect(page.get_by_role("button", name="移除关键词 “" + long_query + "”")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    restore.click()
    expect(loc(".gallery-flow-view [data-preview-id]").first).to_have_attribute("data-preview-id", first)
    loc(".gallery-favorites-only").click()
    expect(restore).to_contain_text("移除我的收藏")
    query.fill(long_query)
    expect(restore).to_have_count(0)
    expect(loc(".gallery-empty")).to_contain_text("调整")
    loc(".gallery-reset-filters").click()
    loc("#gallery-creator").select_option("pending")
    loc('[data-filter="poster"]').click()
    expect(loc(".filter-chip")).to_have_count(2)
    expect(restore).to_contain_text("移除画师")
    page.get_by_role("button", name="移除分类 设计海报").click()
    expect(loc("#gallery-creator")).to_have_value("pending")
    expect(count).to_be_focused()
    loc(".filter-chip").click()
    role.select_option("ryo")
    loc('[data-filter="poster"]').click()
    expect(restore).to_contain_text("移除角色")
    restore.click()
    expect(role).to_have_value("all")
    expect(loc('[data-filter="poster"]')).to_have_attribute("aria-pressed", "true")
    loc(".gallery-view-switch button").first.click()
    loc(".gallery-card .favorite").first.click()
    loc(".gallery-favorites-only").click()
    loc('[data-filter="collection"]').click()
    expect(restore).to_contain_text("移除分类")
    restore.click()
    expect(loc(".gallery-favorites-only")).to_have_attribute("aria-pressed", "true")
    expect(loc(".gallery-image-button")).to_have_count(1)


def box(page):
    go(page, "about")
    loc = page.locator
    trigger = loc(".cast-portrait-trigger")
    for _ in range(5):
        trigger.press("Enter")
        page.wait_for_timeout(225)
    expect(loc("#character-box")).to_be_focused()
    expect(loc(".cast-art-caption")).to_be_hidden()
    hint, image, label = [loc(s).bounding_box() for s in (".egg-box-hint", ".egg-box img", ".egg-box span")]
    assert hint["y"] >= loc(".site-navigation-header").bounding_box()["height"]
    assert hint["y"]+hint["height"] <= image["y"] and image["y"]+image["height"] <= label["y"]
    assert image["width"] <= 380
    page.keyboard.press("Enter")
    expect(trigger).to_be_focused()
    expect(loc(".cast-art-caption")).to_be_visible()


def moods(page, reduced):
    go(page, "video")
    loc = page.locator
    loc(".media-tabs button").nth(1).click()
    loc(".music-play").click()
    audio = loc(".music-player audio")
    page.wait_for_function("document.querySelector('.music-player audio').currentTime > 0")
    before = audio.evaluate("a=>[a.currentSrc,a.volume,a.currentTime]")
    loc(".cinema-mood-bar summary").press("Enter")
    buttons = loc(".cinema-mood-choices button")
    expect(buttons).to_have_count(3)
    assert loc(".cinema-dynamic-toggle").is_disabled() == reduced
    panel = loc(".cinema-mood-panel").bounding_box()
    if page.viewport_size["width"] >= 900:
        assert panel["x"] > page.viewport_size["width"]/2
    for i, name in enumerate(("暖灯练习室", "雨夜 STARRY", "演出前夜")):
        buttons.nth(i).press("Enter")
        expect(buttons.nth(i)).to_have_attribute("aria-pressed", "true")
        expect(buttons.nth(i)).to_have_accessible_name(name)
        expect(loc(".cinema-mood-bar summary strong")).to_have_text(name)
    expect(loc(".cinema-mood.is-selected")).to_have_count(1)
    for mood, opacity in [("warm", "0"), ("rain", "0"), ("stage", "1")]:
        expect(loc(".cinema-mood.mood-" + mood)).to_have_css("opacity", opacity)
    assert audio.evaluate("a=>!a.paused && a.currentTime") > before[2]
    assert audio.evaluate("a=>[a.currentSrc,a.volume]") == before[:2]
    loc(".media-tabs button").last.click()
    expect(loc(".cinema-mood-bar")).not_to_have_attribute("open", "")
    paused = audio.evaluate("a=>a.currentTime")
    loc(".media-tabs button").nth(1).click()
    assert audio.evaluate("a=>a.paused && a.currentTime") == paused
    page.reload(wait_until="networkidle")
    expect(loc("#video")).to_have_attribute("data-mood", "stage")


def check(browser, width, height, motion):
    page = browser.new_page(viewport={"width": width, "height": height}, locale="zh-CN",
                            has_touch=width < 700, is_mobile=width < 700,
                            reduced_motion="reduce" if motion == "system" else "no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: errors.append(r.method) if r.method in ("POST", "PUT", "PATCH") else None)
    page.set_default_timeout(8000)
    page.add_init_script(SPY)
    if motion == "site":
        page.add_init_script("localStorage.setItem('hitori-room:preferences:v1',JSON.stringify({motion:'reduce'}))")
    page.goto(URL+"#/#home", wait_until="networkidle")
    knocks(page)
    loc = page.locator
    expect(loc("#strum-status")).to_contain_text("音效已关闭")
    loc("#strum-button").click()
    expect(loc("#strum-status")).to_contain_text("静音扫弦")
    assert page.evaluate("qa.contexts === 0")
    lines = loc(".fretboard i")
    expect(lines).to_have_count(6)
    expect(loc(".fretboard b")).to_have_count(2)
    durations = lines.evaluate_all("els=>els.map(e=>getComputedStyle(e).animationDuration)")
    assert durations == (["0s"] if motion else ["0.44s"])*6, durations
    if not motion:
        delays = lines.evaluate_all("els=>els.map(e=>parseFloat(getComputedStyle(e).animationDelay)*1000)")
        assert [round(d) for d in delays] == list(range(0, 108, 18))
    film(page, portrait, landscape)
    gallery(page)
    box(page)
    moods(page, bool(motion))
    assert not errors, errors
    print(width, height, motion, "PASS", flush=True)
    page.close()


def preferences(browser):
    page = browser.new_page(viewport=dict(width=390, height=844))
    page.add_init_script(SPY)
    page.goto(URL+"#/#theater", wait_until="networkidle")
    loc = page.locator
    button, status = loc("#strum-button"), loc("#strum-status")
    for muted, gain, reason in [(True, .18, "总静音"), (False, 0, "音效音量为零"), (False, .18, "")]:
        page.evaluate("""([muted,effects]) => localStorage.setItem('hitori-room:sound:v1',
            JSON.stringify({version:1, effectsEnabled:true, music:.35, ambience:.18, muted, effects}))""",
                      [muted, gain])
        page.reload(wait_until="networkidle")
        settled(page, "theater")
        assert page.evaluate("qa.contexts === 0")
        if reason:
            expect(status).to_contain_text(reason)
            button.click()
            expect(status).to_contain_text("静音扫弦")
            assert page.evaluate("qa.contexts === 0")
            continue
        toggle = loc(".site-header .sound-toggle")
        expect(toggle).to_have_attribute("aria-pressed", "false")
        expect(status).to_contain_text("拨弦时恢复音效")
        button.click()
        expect(status).to_contain_text("和弦响起")
        expect(toggle).to_have_attribute("aria-pressed", "true")
        assert page.evaluate("qa.contexts === 1 && qa.starts === 1")
        button.click()
        expect(status).to_contain_text("和弦响起")
        assert page.evaluate("qa.contexts === 1 && qa.starts === 2")
        expect(status).to_contain_text("音效已开启", timeout=2600)
        button.click()
        page.evaluate("""() => {
            Object.defineProperty(document, 'hidden', {value:true, configurable:true});
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
        expect(button).not_to_have_attribute("data-playing", "true")
    page.add_init_script("AudioContext.prototype.resume = async () => { throw Error('offline') }")
    page.reload(wait_until="networkidle")
    button.click()
    expect(status).to_contain_text("无法播放")
    page.add_init_script("Storage.prototype.setItem=()=>{throw new DOMException('blocked', 'SecurityError')}")
    page.goto(URL+'#/#video', wait_until="networkidle")
    page.reload(wait_until="networkidle")
    loc(".cinema-mood-bar summary").press("Enter")
    loc("[data-mood-choice=rain]").press("Enter")
    expect(loc(".cinema-mood-notice")).to_contain_text("本次选择已应用")
    expect(loc("#video")).to_have_attribute("data-mood", "rain")
    page.close()
    print("saved preferences, muted, zero volume, audio failure, storage blocked PASS")


with sync_playwright() as driver:
    portrait, landscape = clip(540, 960), clip(960, 540)
    browser = driver.chromium.launch(executable_path=os.getenv("HITORI_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
    for scenario in [(390, 844, ""), (1440, 900, ""), (320, 640, "system"), (390, 844, "site")]:
        check(browser, *scenario)
    preferences(browser)
    browser.close()
