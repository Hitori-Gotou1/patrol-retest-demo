"""Run after npm run build and npm run preview, using isolated Chromium contexts."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv('HITORI_QA_URL','http://127.0.0.1:4173/patrol-retest-demo/')
OUT = Path(os.getenv('HITORI_QA_OUTPUT','/tmp/hitori-continuity'))
OUT.mkdir(parents=True,exist_ok=True)

def verify(browser,width):
    mobile = width < 700
    context = browser.new_context(viewport=dict(width=width,height=844 if mobile else 900),
        is_mobile=mobile,has_touch=mobile,locale='zh-CN',reduced_motion='reduce' if width==320 else 'no-preference')
    page = context.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda error:errors.append(str(error)))
    find = page.locator
    wait = page.wait_for_timeout
    def button(name):
        return page.get_by_role('button',name=name,exact=True)
    def go(route,selector):
        page.goto(BASE+'#/'+route)
        find(selector).first.wait_for()
        wait(650)
        page.evaluate('document.fonts.ready')
    def click(el):
        if isinstance(el,str):
            el = find(el)
        el.tap() if mobile else el.click()
        wait(210)
    def place(el,top):
        el.evaluate("(e,y)=>scrollBy({top:e.getBoundingClientRect().top-y, behavior:'instant'})",top)
        wait(150)
    def snap(name):
        page.screenshot(path=OUT/f'{width}-{name}.png')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,name)
        print(width,name,'OK',flush=True)

    artwork = find('[data-photo-id="collection-20261029-22"]').first
    dialogs = []
    def dismiss(dialog):
        dialogs.append(dialog.message)
        dialog.dismiss()
    page.on('dialog',dismiss)
    go('#gallery','[data-photo-id="collection-20261029-22"]')
    click(artwork)
    expect(find('#lightbox-image')).to_have_attribute('data-state','ready')
    image = find('#lightbox-image')
    box = find('.lightbox-zoom-surface').bounding_box()
    x,y = (round(box[k]+box[s]/2) for k,s in [('x','width'),('y','height')])
    if mobile:
        channel = context.new_cdp_session(page)
        def touch(event,points):
            channel.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=[
                dict(id=i,x=x+dx,y=y) for i,dx in points]))
        for released in [1,0]:
            touch('Start', [(0,-40),(1,40)])
            for d in range(50,121,10):
                touch('Move',[(0,-d),(1,d)])
            wait(80)
            left = image.bounding_box()['x']
            sign = 2*released-1
            touch('End',[(released,120*sign)])
            assert abs(image.bounding_box()['x']-left)<2
            for d in range(110,19,-10):
                touch('Move',[(1-released,-sign*d)])
            touch('End',[])
            wait(80)
            assert abs(image.bounding_box()['x']-left-100*sign)<2
            expect(find('#lightbox-zoom-level')).to_have_text('300%')
            if released:
                click('.lightbox-fit')
                expect(find('#lightbox-zoom-level')).to_have_text('100%')
    else:
        page.mouse.dblclick(x,y)
        left = image.bounding_box()['x']
        page.mouse.move(x+100,y)
        page.mouse.down()
        page.mouse.move(x,y,steps=8)
        page.mouse.up()
        assert abs(image.bounding_box()['x']-left+100)<2
    snap('zoom')
    click('.lightbox-fit')
    expect(find('.lightbox-map')).to_have_count(0)
    if mobile:
        touch('Start',[(0,-20),(1,20)])
        for d in range(30,61,10):
            touch('Move',[(0,-d),(1,d)])
        wait(60)
        left = image.bounding_box()['x']
        for d in range(5,61,5):
            touch('Move',[(0,-60+d),(1,60+d)])
        wait(70)
        assert abs(image.bounding_box()['x']-left-60)<2
        touch('Cancel',[])
        click('.lightbox-fit')
    click('#lightbox-close')

    go('room/comic','.comic-cast')
    click('.comic-cast button:nth-child(3)')
    click('.comic-cast button:nth-child(4)')
    find('#comic-speaker').select_option(index=3)
    place(find('.comic-panel-strip'),170 if mobile else 220)
    people = find('.comic-edit .comic-character')
    def positions():
        return people.evaluate_all("es=>es.map(e=>e.transform.baseVal.getItem(0).matrix.e)")
    assert positions()==[94,369,232,506],positions()
    expect(find('.comic-edit .comic-tail')).to_have_attribute('data-tip-x','232')
    snap('comic')
    click(button('整页校样'))
    expect(find('.comic-proof .comic-tail').first).to_have_attribute('data-tip-x','232')
    with page.expect_download() as download:
        click('#comic-export')
    download.value.save_as(OUT/f'{width}-export.png')
    click(button('单格编辑'))
    people.first.press('ArrowRight')
    assert positions()[0]==102
    click(button('整理本格'))
    click(button('撤销整理'))
    assert positions()[0]==102
    page.reload()
    expect(people).to_have_count(4)
    assert positions()[0]==102

    go('room/sources','.source-card')
    find('.source-query input').fill('暖光')
    click('.source-card summary')
    click(button('补录这条来源'))
    select = find('.source-form select')
    author = find('.source-form input').first
    a,b = ['collection-20261029-'+i for i in ['22','23']]
    author.fill('待核的铅笔记录')
    select.select_option(b)
    expect(author).to_have_value('')
    select.select_option(a)
    expect(author).to_have_value('待核的铅笔记录')
    expect(find('.source-slip')).to_contain_text(a)
    wait(200)
    snap('source')
    select.select_option(b)
    author.fill('乙')
    select.select_option(a)
    page.evaluate("location.hash = '/room/notes'")
    wait(450)
    assert len(dialogs)==1 and '2 幅' in dialogs[0],dialogs
    assert page.url.endswith('#/room/sources')
    expect(author).to_have_value('待核的铅笔记录')
    with page.expect_download() as download:
        click(button('导出来源表 JSON'))
    data=json.loads(download.value.path().read_text())
    assert '待核的铅笔记录' not in str(data)
    find('.source-form input').nth(1).fill('https://example.org/test')
    click(button('保存来源草稿'))
    expect(find('.source-slip')).to_contain_text('已保存')
    author.fill('')
    select.select_option(b)
    expect(author).to_have_value('乙')
    author.fill('')
    select.select_option(a)
    expect(author).to_have_value('')
    author.fill('待核的铅笔记录')

    go('room/festival/zine','.fest-zine')
    click(button('屏幕阅读'))
    click(button('跨页校对'))
    place(find('.fest-paper-surface'),138)
    next_page = button('下一页')
    start = next_page.bounding_box()
    def advance():
        (page.touchscreen.tap if mobile else page.mouse.click)(start['x']+start['width']/2,start['y']+22)
        wait(320)
        assert abs(start['y']-next_page.bounding_box()['y'])<2
    advance()
    expect(find('.fest-leaf').first).to_contain_text('布章')
    snap('zine')
    advance()
    expect(find('.fest-leaf').first).to_contain_text('鼓棒')
    click(button('上一页'))
    expect(find('.fest-leaf').last).to_have_attribute('aria-pressed','true')
    if mobile:
        click(button('编辑这一页 →'))
    else:
        click(button('编辑桌'))
    expect(find('.fest-controls')).to_contain_text('编辑第 3 页')

    go('room/notes','.journal-entry')
    cat = find('#journal-category')
    cat.select_option(label='角色小记')
    link = find('#journal-ryo-leaves-some-space .journal-open')
    place(link,480)
    top = link.bounding_box()['y']
    click(link)
    click(button('标为已读'))
    click('.journal-back')
    expect(find('.journal-entry')).to_have_count(4)
    expect(link).to_be_focused()
    assert abs(link.bounding_box()['y']-top)<4,(link.bounding_box(),top)
    snap('note')
    find('#journal-search').fill('安静')
    click(link)
    page.go_back()
    expect(find('.journal-entry')).to_have_count(1)
    expect(find('#journal-search')).to_have_value('安静')

    go('room/project','.project-picture canvas')
    place(find('.project-video'),166)
    slider = find('.project-scrub input')
    slider.fill('5.5')
    before = slider.bounding_box()['y']
    find('.project-format select').select_option('portrait')
    wait(300)
    assert abs(slider.bounding_box()['y']-before)<2
    expect(slider).to_have_value('5.5')
    if width==390:
        expect(find('#project-video-export')).to_be_in_viewport(ratio=1)
    snap('project')
    slider.fill('7.25')
    click(button('放大查看 ↗'))
    expect(find('.project-large')).to_be_visible()
    page.keyboard.press('Escape')
    find('.project-format select').select_option('landscape')
    expect(slider).to_have_value('7.25')
    assert abs(slider.bounding_box()['y']-before)<2
    assert len(dialogs)==1, dialogs
    assert not errors,errors
    context.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('HITORI_CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
        for size in os.getenv('WIDTHS','390 1440 320').split():
            verify(browser,int(size))
        browser.close()
