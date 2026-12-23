"""Exercise the street, short playback and a cross-scene photo in Chromium."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def tour(browser):
    p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                         is_mobile=True, locale='zh-CN', reduced_motion='reduce')
    p.set_default_timeout(45000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script("""{
      window.voices=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        voices.push(this);
        return start.apply(this,args);
      };
    }""")
    l = p.locator
    view = l('.studio-view')

    def ready(room):
        l(f'[data-scene={room}][data-ready=true]').wait_for()

    def jump(name):
        l('.studio-tools button').first.tap()
        l(f'[data-point={name}]').tap()
        expect(view).to_have_attribute('data-focus',name)

    def touch(name):
        marker = l(f'.studio-markers [data-id={name}]')
        expect(marker).to_be_visible()
        box = marker.bounding_box()
        p.touchscreen.tap(box['x']+7,box['y']+7)

    p.goto(URL + '#/studio')
    ready('stage')
    jump('street')
    l('.studio-rain').tap()
    l('.studio-stroll').tap()
    ready('street')
    expect(view).to_have_attribute('data-rain','true')
    expect(l('.studio-hints')).to_contain_text('沿斑马线向前')
    l('.studio-rain').tap()
    jump('records')
    touch('records')
    l('.record-select').nth(1).tap()
    assert p.evaluate('voices.length') == 0
    l('.record-listen').tap()
    p.wait_for_function('voices.some(v=>!v.loop && v.buffer.duration===4)')
    l('.record-select').nth(2).tap()
    p.wait_for_function('voices[0].context.state==="closed"')
    l('.record-take').tap()
    expect(l('.riff-tools b')).to_have_text('最后一班车')
    l('.send-riff').tap()
    ready('stage')
    expect(view).to_have_attribute('data-focus','street')
    expect(view).to_have_attribute('data-demo','true')
    expect(l('.studio-audio')).to_have_attribute('aria-pressed','false')
    l('.studio-stroll').tap()
    ready('street')
    expect(view).to_have_attribute('data-focus','records')
    expect(l('.studio-hints')).not_to_contain_text('沿斑马线向前')
    l('.studio-audio').tap()
    expect(l('.studio-audio')).to_have_attribute('aria-pressed','true',timeout=30000)
    jump('train')
    p.emulate_media(reduced_motion='no-preference')
    touch('train')
    p.wait_for_function('voices.some(v=>!v.loop && Math.abs(v.buffer.duration-6.2)<.001)')
    p.emulate_media(reduced_motion='reduce')
    jump('soda')
    touch('soda')
    expect(l('.soda-take')).to_be_disabled()
    l('.soda-select').nth(2).tap()
    l('.soda-take').tap()
    expect(view).to_have_attribute('data-seated','true')
    p.wait_for_function('voices.some(v=>!v.loop && Math.abs(v.buffer.duration-.86)<.001)')
    l('.studio-audio').tap()
    p.wait_for_function('voices.every(v=>v.context.state==="closed")')
    l('.studio-camera').tap()
    l('.pin-print').tap()
    expect(l('.pin-print')).to_contain_text('去照片墙')
    l('.pin-print').tap()
    ready('home')
    p.reload()
    ready('home')
    jump('board')
    l('.studio-act').tap()
    l('.print-grid button').first.tap()
    expect(l('figcaption')).to_contain_text('下北泽夜街')
    l('.reframe').tap()
    ready('street')
    expect(view).to_have_attribute('data-seated','true')
    expect(view).to_have_attribute('data-camera','true')
    l('.finder-top button').first.tap()
    l('.studio-act').tap()
    expect(view).to_have_attribute('data-seated','false')
    jump('soda')
    l('.studio-act').tap()
    expect(l('.soda-select').nth(2)).to_have_attribute('aria-pressed','true')
    l('.studio-sheet header button').tap()
    jump('return')
    touch('return')
    ready('stage')
    p.close()
    assert not errors, errors
    print('PASS street, record audition, riff transfer, train, drink, stored counter seat, venue')


if __name__ == '__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM','/usr/bin/chromium'),
                                    args=['--enable-unsafe-swiftshader'])
        tour(browser)
        browser.close()
