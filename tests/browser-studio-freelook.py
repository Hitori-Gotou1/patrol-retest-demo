"""Desktop controls must remain usable when the browser denies pointer lock."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('HITORI_QA_URL', 'http://127.0.0.1:4173/patrol-retest-demo/')


def tour(browser):
    p = browser.new_page(viewport=dict(width=1440, height=900), locale='zh-CN',
                         reduced_motion='reduce')
    p.set_default_timeout(45000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script("""{
      window.denials = 0;
      Element.prototype.requestPointerLock = function() {
        window.denials++;
        return Promise.reject(new DOMException('Denied by test', 'NotAllowedError'));
      };
    }""")
    l, key = p.locator, p.keyboard
    view = l('.studio-view')
    drum = l('.studio-markers [data-id=drums]')
    count = l('.studio-mix b')

    def pose():
        # Wait for input and projection to settle without assuming a frame rate.
        return drum.evaluate("""async el => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          return el.style.transform;
        }""")

    p.goto(URL + '#/studio')
    l('[data-scene=stage][data-ready=true]').wait_for()
    expect(view).to_have_attribute('data-input', 'look')
    expect(view).to_have_attribute('data-focus', 'drums')
    start = pose()
    key.press('e')
    expect(count).to_have_text('0 / 4')
    key.down('f')
    expect(count).to_have_text('1 / 4')
    key.down('f')  # Repeat while held must neither toggle again nor pitch down.
    assert pose() == start
    key.up('f')
    expect(count).to_have_text('1 / 4')
    key.press('f')
    expect(count).to_have_text('0 / 4')

    p.mouse.move(720, 450)
    p.mouse.move(650, 465, steps=4)
    assert pose() != start, 'Looking around must not require a click'
    key.down('w')
    p.wait_for_function('window.denials > 0')
    key.up('w')
    key.press('q')
    expect(view).to_have_attribute('data-input', 'cursor')
    frozen = pose()
    p.mouse.move(800, 440, steps=4)
    assert pose() == frozen, 'Using the cursor changed the view'
    key.press('q')
    expect(view).to_have_attribute('data-input', 'look')
    p.mouse.move(745, 450, steps=4)
    assert pose() != frozen, 'Denied pointer lock prevented mouse look'

    key.press('m')
    l('[data-point=start]').click()
    expect(view).to_have_attribute('data-focus', 'drums')
    key.press('m')
    l('[data-point=start]').wait_for()
    frozen = pose()
    p.mouse.move(300, 420, steps=3)
    key.press('f')
    assert pose() == frozen
    expect(count).to_have_text('0 / 4')
    key.press('Escape')
    expect(l('.studio-sheet')).not_to_be_visible()

    key.press('c')
    expect(view).to_have_attribute('data-camera', 'true')
    p.mouse.move(720, 450)
    p.mouse.wheel(0, -120)
    p.wait_for_function("Number(document.querySelector('.finder-base input').value) > 1")
    key.press('Space')
    l('.snapshot').wait_for()
    key.press('Escape')
    expect(l('.studio-sheet')).not_to_be_visible()
    p.goto(URL + '#/studio?scene=street')
    l('[data-scene=street][data-ready=true]').wait_for()
    key.press('m')
    l('[data-point=records]').click()
    expect(view).to_have_attribute('data-focus', 'records')
    key.press('f')
    expect(l('.record-select')).to_have_count(3)
    p.close()
    assert not errors, errors
    print('PASS desktop free look, denied lock, F, Q, map, camera and records')


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM', '/usr/bin/chromium'),
                                      args=['--enable-unsafe-swiftshader'])
        tour(browser)
        browser.close()
