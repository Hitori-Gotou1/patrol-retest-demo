"""Exercise the real cassette faces, four slots and silent mixdown in Chromium."""
import os
import struct
from playwright.sync_api import expect, sync_playwright

URL = os.getenv("HITORI_QA_URL", "http://127.0.0.1:4173/patrol-retest-demo/")
errors = []


def tour(browser):
    p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                         is_mobile=True, locale='zh-CN', reduced_motion='reduce')
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.set_default_timeout(35000)
    p.add_init_script("""{
      window.starts = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (this.loop) starts++;
        return start.apply(this,args);
      };
    }""")
    l = p.locator
    close = l('.studio-sheet header button')
    view = l('.studio-view')
    ready = l('[data-ready=true]')
    slots = l('.tape-slot')
    p.goto(URL + '#/studio?scene=home')
    ready.wait_for()
    l('.studio-act').tap()
    edit = l('.riff-grid button[aria-label="第4拍 E"]')
    edit.tap()
    l('.riff-undo').tap()
    expect(edit).to_have_attribute('aria-pressed', 'false')
    l('.riff-redo').tap()
    expect(edit).to_have_attribute('aria-pressed', 'true')
    l('.send-riff').tap()
    l('[data-ready=true][data-scene=stage]').wait_for()
    l('.studio-tools button').nth(1).tap()
    expect(view).to_have_attribute('data-look','1')
    l('.studio-mix').tap()
    l('.studio-bus button').first.tap()
    fader = l('.studio-channels input').first
    fader.fill('52')
    l('.open-tapes').tap()
    with p.expect_download() as download:
        l('.tape-wav').tap()
    data = download.value.path().read_bytes()
    assert data[:4] == b'RIFF' and data[8:12] == b'WAVE'
    assert len(data) == 384044 and struct.unpack_from('<I',data,24)[0] == 24000
    assert any(data[44:]) and not p.evaluate('starts')
    close.tap()
    l('.studio-tools button').first.tap()
    l('.studio-jumps').get_by_text('排练带', exact=True).tap()
    l('.studio-act').tap()
    expect(view).to_have_attribute('data-open-box','true')
    # Centres of the four real shells at the 390 x 844 tape-box viewpoint.
    for i, (x,y) in enumerate(((166,375),(231,375),(154,425),(227,425))):
        p.touchscreen.tap(x,y)
        expect(slots.nth(i)).to_have_attribute('aria-pressed','true')
        l('.tape-name input').fill('末班车'+str(i+1))
        l('.tape-save').tap()
        expect(l('.tape-name strong')).to_have_text('末班车'+str(i+1))
        close.tap()
    l('.studio-hide').tap()
    expect(view).to_have_attribute('data-open-box','false')
    p.reload()
    ready.wait_for()
    l('.studio-mix').tap()
    l('.open-tapes').tap()
    expect(l('.tape-wav')).to_be_disabled()
    slots.nth(2).tap()
    expect(l('.tape-name strong')).to_have_text('末班车3')
    l('.erase').tap()
    l('.tape-buttons').get_by_text('取消').tap()
    l('.tape-load').tap()
    expect(view).to_have_attribute('data-look','1')
    expect(view).to_have_attribute('data-demo','true')
    expect(fader).to_have_value('52')
    p.wait_for_function('starts === 4')
    l('.edit-riff').tap()
    expect(edit).to_have_attribute('aria-pressed','true')
    close.tap()
    l('.studio-mix').tap()
    l('.undo-load').tap()
    expect(fader).to_have_value('100')
    expect(view).to_have_attribute('data-look','0')
    expect(view).to_have_attribute('data-demo','false')
    expect(l('.studio-mix b')).to_have_text('0 / 4')
    expect(l('.studio-audio')).to_have_attribute('aria-pressed','false')
    l('.open-tapes').tap()
    slots.nth(2).tap()
    l('.erase').tap()
    l('.tape-buttons').get_by_text('确认清空').tap()
    expect(slots.nth(2)).to_contain_text('空带')
    expect(slots.nth(3)).to_contain_text('末班车4')
    # A tape can supply the stage lights before the first visit to the stage.
    p.goto(URL + "#/studio?scene=home")
    p.reload()
    l("[data-ready=true][data-scene=home]").wait_for()
    l(".studio-mix").tap()
    l(".open-tapes").tap()
    slots.first.tap()
    l(".tape-load").tap()
    close.tap()
    l(".studio-travel").tap()
    l("[data-ready=true][data-scene=stage]").wait_for()
    expect(view).to_have_attribute("data-look","1")
    p.close()
    print('PASS undo/redo, silent WAV, four 3D tape faces, load after refresh, undo, erase')


if __name__ == '__main__':
    with sync_playwright() as api:
        b = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM','/usr/bin/chromium'),
                                args=['--enable-unsafe-swiftshader'])
        tour(b)
        b.close()
    assert not errors, errors
