"""Browser regression and optional evidence capture for the static streaming demo."""

import argparse
import base64
import contextlib
from functools import partial
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from threading import Thread
import traceback

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
DEMO = "demos/streaming-scroll/"
VIEW = "#transcript"
STATE = "#follow-state"
PHASE = "#generation"
REPLY = ".stream-assistant"
BODY = ".stream-response"
DISTANCE = "e => Math.max(0, e.scrollHeight - e.clientHeight - e.scrollTop)"


class GalleryHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path.removeprefix("/demo-gallery"))

    def log_message(self, *_):
        pass


@contextlib.contextmanager
def local_gallery():
    handler = partial(GalleryHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/demo-gallery/"
        finally:
            server.shutdown()
            worker.join()


def check_state(page, value):
    expect(page.locator(STATE)).to_have_attribute("data-state", value)


def check_phase(page, value, timeout=12500):
    expect(page.locator(PHASE)).to_have_attribute("data-phase", value, timeout=timeout)


def position(page):
    return page.locator(VIEW).evaluate("e => e.scrollTop")


def distance(page):
    return page.locator(VIEW).evaluate(DISTANCE)


def within_bottom(page):
    page.wait_for_function(f"() => ({DISTANCE})(document.querySelector('{VIEW}')) <= 6")


def progress(page, minimum, selector=BODY, timeout=16000):
    page.wait_for_function(
        "([selector, minimum]) => Array.from([...document.querySelectorAll(selector)].at(-1)?.textContent || '').length >= minimum",
        arg=[selector, minimum], timeout=timeout,
    )


def count(page, selector=BODY):
    return page.locator(selector).last.evaluate("e => Array.from(e.textContent).length")


def send(page, message="Plan a riverside walk"):
    page.locator("#prompt").fill(message)
    page.locator("#send").click()
    expect(page.locator(REPLY).last).to_be_visible()


def preset(page, rate):
    button = page.locator(f'[data-speed="{rate}"]')
    button.click()
    expect(button).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#speed")).to_have_value(str(rate))


def set_speed(page, rate):
    slider = page.locator("#speed")
    slider.focus()
    slider.press("Home" if rate == 20 else "End")
    expect(slider).to_have_value(str(rate))


def near_same(left, right, tolerance=2):
    assert abs(left - right) <= tolerance, (left, right)


def frames(page, count):
    page.evaluate(
        "n => new Promise(done => { function frame() { if (--n) requestAnimationFrame(frame); else done(); } requestAnimationFrame(frame); })",
        count,
    )


def wheel(page, amount):
    view = page.locator(VIEW)
    view.scroll_into_view_if_needed()
    box = view.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.wheel(0, amount)


def overflow(page, amount=100):
    page.wait_for_function(
        "(amount) => { const e = document.querySelector('#transcript'); return e.scrollHeight - e.clientHeight >= amount; }",
        arg=amount,
    )


def metric(page, key):
    return page.locator(f'[data-metric="{key}"] dd')


def core(page):
    expect(page).to_have_title("Streaming Response Scroll & Follow · Demo Gallery")
    expect(page.get_by_role("heading", level=1)).to_be_visible()
    expect(page.locator("#diagnostics")).to_be_hidden()
    expect(page.locator("#follow")).to_be_checked()
    expect(page.locator("#speed")).to_have_value("75")
    page.locator("#sample").click()
    expect(page.locator("#prompt")).to_be_focused()
    expect(page.locator("#prompt")).to_have_value("Help me plan a quiet morning in a riverside neighborhood.")
    page.locator("#diagnostics-toggle").check()
    preset(page, 360)
    send(page)
    overflow(page, 110)
    within_bottom(page)
    check_state(page, "following")
    expect(page.locator("#send")).to_be_focused()
    check_phase(page, "streaming")
    at_follow = count(page)
    page.mouse.move(80, 200)
    progress(page, at_follow + 55)
    within_bottom(page)
    check_state(page, "following")

    wheel(page, -185)
    check_state(page, "paused")
    assert distance(page) >= 16
    expect(page.locator("#follow")).to_be_checked()
    expect(metric(page, "interaction")).to_have_text("Wheel / trackpad")
    hold = position(page)
    progress(page, count(page) + 220)
    near_same(hold, position(page))
    wheel(page, 4000)
    check_state(page, "following")
    within_bottom(page)

    wheel(page, -165)
    check_state(page, "paused")
    page.locator("#jump").click()
    check_state(page, "following")
    within_bottom(page)
    expect(page.locator("#jump")).to_be_focused()
    expect(metric(page, "transition")).to_contain_text("Jumped to latest")

    page.locator("#follow").uncheck()
    check_state(page, "disabled")
    hold = position(page)
    progress(page, count(page) + 180)
    near_same(hold, position(page))
    assert distance(page) > 16
    assert page.locator(REPLY).count() == 1
    page.locator("#follow").check()
    check_state(page, "following")
    within_bottom(page)
    expect(metric(page, "measured")).to_have_text(re.compile(r"[0-9]+ chars/s"))
    check_phase(page, "complete")
    within_bottom(page)


def disabled_and_persistence(page):
    page.locator("#follow").uncheck()
    preset(page, 360)
    send(page, "First turn with live follow off")
    overflow(page, 100)
    check_state(page, "disabled")
    assert position(page) <= 2 and distance(page) >= 100
    jump = page.locator("#jump")
    jump.evaluate("""button => button.addEventListener('click', () => {
      const e = document.querySelector('#transcript');
      button.dataset.testPosition = JSON.stringify([e.scrollTop, e.scrollHeight - e.clientHeight - e.scrollTop]);
    }, {once: true})""")
    jump.click()
    check_state(page, "disabled")
    expect(page.locator("#follow")).not_to_be_checked()
    held, at_click = json.loads(jump.get_attribute("data-test-position"))
    near_same(at_click, 0, 6)
    check_phase(page, "complete")
    near_same(held, position(page))
    assert distance(page) > 16
    send(page, "Second turn starts here")
    assert page.locator(".stream-turn").count() == 2
    start = page.locator(".stream-turn").last.evaluate(
        "(e) => e.getBoundingClientRect().top - e.closest('#transcript').getBoundingClientRect().top"
    )
    near_same(start, 16)
    held = position(page)
    check_phase(page, "complete")
    near_same(held, position(page))
    page.reload()
    expect(page.locator("#follow")).not_to_be_checked()
    check_state(page, "disabled")
    expect(page.locator(".stream-turn")).to_have_count(0)
    send(page, "Third turn after reload")
    page.locator("#reset").click()
    check_phase(page, "idle")
    check_state(page, "disabled")
    expect(page.locator("#follow")).not_to_be_checked()


def lifecycle(page):
    for rate in (30, 75, 180, 360):
        preset(page, rate)
    preset(page, 30)
    page.locator("#diagnostics-toggle").check()
    send(page)
    check_phase(page, "preparing")
    progress(page, 15)
    page.wait_for_function("""() => {
      const text = document.querySelector('[data-metric="measured"] dd')?.textContent;
      return Math.abs(parseInt(text, 10) - 30) <= 2;
    }""")
    node = page.locator(BODY).locator("p").first.element_handle()
    assert count(page) < 130
    set_speed(page, 500)
    expect(page.locator("#speed-value")).to_have_text("500 chars/s")
    initial = count(page)
    progress(page, initial + 300)
    assert node.evaluate("p => p.isConnected && p === p.parentElement.firstElementChild")
    page.locator("#send").focus()
    page.keyboard.press("Space")
    assert 1 == page.locator(".stream-turn").count()
    check_state(page, "following")
    page.locator("#stop").click()
    check_phase(page, "stopped")
    expect(page.locator("#stop")).to_be_focused()
    stopped = count(page)
    # Let multiple actual browser frames pass to detect residual writes.
    frames(page, 12)
    assert count(page) == stopped
    page.locator("#regenerate").click()
    expect(page.locator("#regenerate")).to_be_focused()
    check_phase(page, "preparing")
    assert not node.evaluate("p => p.isConnected")
    assert page.locator(".stream-turn").count() == 1
    progress(page, 90)
    check_phase(page, "complete")
    send(page, "Another turn")
    progress(page, 90)
    old = page.locator(BODY).last.element_handle()
    page.locator("#reset").click()
    check_phase(page, "idle")
    expect(page.locator("#diagnostics")).to_be_hidden()
    expect(page.locator("#speed")).to_have_value("75")
    expect(page.locator(".stream-turn")).to_have_count(0)
    settled = old.evaluate("e => e.textContent")
    send(page, "After reset")
    progress(page, 30)
    assert old.evaluate("e => e.textContent") == settled
    assert page.locator(REPLY).count() == 1


def simulated_visibility(page):
    preset(page, 180)
    send(page)
    progress(page, 70)
    page.evaluate("""() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    held = count(page)
    frames(page, 15)
    assert count(page) == held
    check_phase(page, "streaming")
    page.evaluate("""() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    progress(page, held + 35)
    check_phase(page, "streaming")
    check_state(page, "following")


def keyboard_and_selection(page):
    textbox = page.locator("#prompt")
    textbox.focus()
    page.keyboard.type("A quiet walk")
    expect(textbox).to_have_value("A quiet walk")
    page.keyboard.press("Shift+Tab")
    expect(page.locator("#jump")).to_be_focused()
    page.keyboard.press("Tab")
    expect(textbox).to_be_focused()
    checkbox = page.locator("#follow")
    checkbox.focus()
    page.keyboard.press("Space")
    expect(checkbox).not_to_be_checked()
    page.keyboard.press("Space")
    expect(checkbox).to_be_checked()
    preset(page, 360)
    page.locator("#send").focus()
    page.keyboard.press("Space")
    overflow(page, 150)
    within_bottom(page)
    page.locator(VIEW).focus()
    page.keyboard.press("Shift+Space")
    check_state(page, "paused")
    assert distance(page) >= 16
    expect(page.locator(VIEW)).to_be_focused()
    assert page.locator(VIEW).evaluate("e => e.matches(':focus-visible') && parseFloat(getComputedStyle(e).outlineWidth) >= 2")

    page.keyboard.press("Home")
    page.wait_for_function("document.querySelector('#transcript').scrollTop <= 1")
    overflow(page, 490)
    for key, minimum in (("ArrowDown", 15), ("PageDown", 110), ("Space", 110)):
        before = position(page)
        page.keyboard.press(key)
        page.wait_for_function(
            "([before, minimum]) => document.querySelector('#transcript').scrollTop >= before + minimum",
            arg=[before, minimum],
        )
        frames(page, 14)
    before = position(page)
    page.keyboard.press("PageUp")
    page.wait_for_function("n => document.querySelector('#transcript').scrollTop <= n - 70", arg=before)
    frames(page, 14)
    before = position(page)
    page.keyboard.press("ArrowUp")
    page.wait_for_function("n => document.querySelector('#transcript').scrollTop < n", arg=before)
    page.keyboard.press("End")
    check_state(page, "following")
    within_bottom(page)
    expect(page.locator(VIEW)).to_be_focused()

    # A native text drag creates a selection in the transcript.
    paragraph = page.locator(BODY).locator("p").last
    rectangle = paragraph.bounding_box()
    view = page.locator(VIEW).bounding_box()
    y = max(rectangle["y"] + 7, view["y"] + 7)
    x = rectangle["x"] + 10
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 155, y, steps=8)
    page.mouse.up()
    page.wait_for_function("!getSelection().isCollapsed")
    check_state(page, "paused")
    page.locator("#jump").focus()
    page.keyboard.press("Space")
    check_state(page, "following")
    within_bottom(page)
    page.locator(VIEW).evaluate("""e => {
      const editor = document.createElement('div');
      editor.id = 'test-editor';
      editor.contentEditable = 'true';
      e.append(editor);
    }""")
    editor = page.locator("#test-editor")
    editor.focus()
    page.keyboard.type("Keep this space")
    expect(editor).to_have_text("Keep this space")
    expect(editor).to_be_focused()


def layouts(page):
    preset(page, 360)
    page.locator("#scenario").select_option("markdown")
    send(page)
    overflow(page, 150)
    within_bottom(page)
    page.set_viewport_size({"width": 900, "height": 740})
    within_bottom(page)
    check_state(page, "following")
    page.locator(VIEW).focus()
    page.keyboard.press("PageUp")
    check_state(page, "paused")
    frames(page, 14)
    expect(page.locator(BODY).locator("table")).to_be_visible()
    hold = position(page)
    page.set_viewport_size({"width": 860, "height": 685})
    expect(page.locator(BODY).locator("pre code")).to_contain_text("if rain")
    near_same(position(page), hold)
    check_state(page, "paused")
    check_phase(page, "complete")
    expect(page.locator(BODY).locator("h3")).to_have_count(3)
    expect(page.locator(BODY).locator("ul > li")).to_have_count(3)
    expect(page.locator(BODY).locator("thead th")).to_have_count(3)
    expect(page.locator(BODY).locator("tbody tr")).to_have_count(4)
    near_same(position(page), hold)

    page.locator("#scenario").select_option("thinking")
    page.locator("#regenerate").click()
    expect(page.locator(".stream-preparation")).to_be_visible()
    check_phase(page, "preparing")
    progress(page, 100, ".stream-preparation p")
    check_state(page, "following")
    assert page.locator(REPLY).evaluate("e => e.children[1].matches('.stream-preparation')")
    check_phase(page, "streaming")
    overflow(page, 100)
    within_bottom(page)
    page.locator("#stop").click()
    page.locator("#scenario").select_option("dynamic")
    page.locator("#regenerate").click()
    panel = page.locator(".stream-component")
    expect(panel.locator("meter")).to_have_count(2)
    initial = panel.bounding_box()["height"]
    within_bottom(page)
    expect(panel).to_have_attribute("data-expanded", "true", timeout=8000)
    assert panel.bounding_box()["height"] > initial + 15
    expect(panel.locator("meter")).to_have_count(4)
    within_bottom(page)
    check_state(page, "following")
    page.locator("#follow").uncheck()
    page.locator("#stop").click()
    page.locator("#regenerate").click()
    assert position(page) <= 2
    expect(page.locator(".stream-component")).to_have_attribute("data-expanded", "true", timeout=8500)
    check_state(page, "disabled")
    assert position(page) <= 2 and distance(page) > 0


def test_scrollbar(page):
    preset(page, 360)
    page.locator("#diagnostics-toggle").check()
    send(page)
    overflow(page, 165)
    within_bottom(page)
    view = page.locator(VIEW)
    geometry = view.evaluate("""e => {
      const r = e.getBoundingClientRect(), gutter = e.offsetWidth - e.clientWidth;
      const track = e.clientHeight, thumb = track * track / e.scrollHeight;
      return {x: r.right - gutter / 2, y: r.bottom - 1 - thumb / 2, gutter};
    }""")
    assert geometry["gutter"] >= 8, geometry
    page.mouse.move(geometry["x"], geometry["y"])
    page.mouse.down()
    page.mouse.move(geometry["x"], geometry["y"] - 86, steps=12)
    page.mouse.up()
    check_state(page, "paused")
    assert distance(page) > 16
    expect(metric(page, "interaction")).to_have_text("Scrollbar / native scroll")
    page.locator("#jump").click()
    within_bottom(page)


def touch_drag(page, cdp, shift):
    view = page.locator(VIEW)
    view.scroll_into_view_if_needed()
    box = view.bounding_box()
    x = round(box["x"] + box["width"] * .52)
    y = round(box["y"] + box["height"] * (.20 if shift > 0 else .82))
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for step in range(1, 13):
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchMove", "touchPoints": [{"x": x, "y": y + round(shift * step / 12)}],
        })
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def mobile(page):
    cdp = page.context.new_cdp_session(page)
    page.locator("#lang").click()
    expect(page).to_have_title("流式响应滚动与跟随机制 · 演示目录")
    expect(page.locator("html")).to_have_attribute("lang", "zh-CN")
    assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    assert page.locator(VIEW).evaluate("e => getComputedStyle(e).scrollBehavior") == "auto"
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.locator("#theme").check()
    assert page.locator("body").evaluate("e => getComputedStyle(e).colorScheme") == "light"
    page.locator("#theme").uncheck()
    assert page.locator("body").evaluate("e => getComputedStyle(e).colorScheme") == "dark"
    page.locator("#lang").click()
    expect(page.get_by_role("heading", level=1)).to_have_text("Streaming Response Scroll & Follow")
    page.locator("#diagnostics-toggle").check()
    preset(page, 360)
    send(page)
    overflow(page, 110)
    within_bottom(page)
    touch_drag(page, cdp, 122)
    check_state(page, "paused")
    expect(metric(page, "interaction")).to_have_text("Touch")
    assert distance(page) > 16
    preset(page, 75)
    check_state(page, "paused")
    for _ in range(8):
        touch_drag(page, cdp, -195)
        if page.locator(STATE).get_attribute("data-state") == "following":
            break
    check_state(page, "following")
    check_phase(page, "streaming")
    within_bottom(page)
    page.locator("#lang").click()
    expect(page.locator(REPLY)).to_have_attribute("lang", "en")
    page.locator("#stop").click()
    send(page, "一个新回合")
    expect(page.locator(REPLY).last).to_have_attribute("lang", "zh-CN")
    progress(page, 30)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")


def navigation(page, root, qa_dir):
    page.locator("#demo-topic").click()
    expect(page).to_have_url(root + "#human-guided-conversation-management")
    reference = page.get_by_role("link", name="Streaming Response Scroll & Follow", exact=False)
    expect(reference).to_be_visible()
    reference.click()
    expect(page).to_have_url(root + DEMO)
    page.go_back()
    expect(page).to_have_url(root + "#human-guided-conversation-management")
    page.go_forward()
    expect(page.locator("#transcript")).to_be_visible()
    old_demos = (
        "context-steering", "conversation-relationships", "task-plan", "conversation-branching",
        "conversation", "intent-management", "conversation-continuation",
    )
    expect(page.locator("#follow")).to_be_checked()
    page.locator("#follow").uncheck()
    local_keys = page.evaluate("Object.keys(localStorage)")
    for slug in old_demos:
        result = page.goto(root + f"demos/{slug}/")
        assert result.ok, result.status
        expect(page.locator("#demo-title")).to_be_visible()
        expect(page.locator("#demo-topic")).to_have_attribute("href", re.compile(r"\.\./\.\./#"))
        expect(page.locator(".stream-viewport")).to_have_count(0)
    if qa_dir:
        page.screenshot(path=qa_dir / "streaming-reference-gallery.png")
    assert page.evaluate("Object.keys(localStorage).filter(k => k.includes('streaming-scroll'))") == [
        key for key in local_keys if "streaming-scroll" in key
    ]


def panels(page, title, intro, snapshots, path):
    """Compose source browser screenshots with measured annotations."""
    cells = []
    for heading, details, png in snapshots:
        image = base64.b64encode(png).decode()
        cells.append(f'<section><h2>{escape(heading)}</h2><p>{escape(details)}</p>'
                     f'<img alt="" src="data:image/png;base64,{image}"></section>')
    width = 52 + 632 * len(cells)
    page.set_viewport_size({"width": width, "height": 1020})
    page.set_content(f"""<!doctype html><meta charset="utf-8"><title>{escape(title)}</title>
      <style>
        *{{box-sizing:border-box}} body{{margin:0;padding:26px;background:#101615;color:#eef4f1;
        font:16px/1.5 system-ui,sans-serif}} h1,h2,p{{margin:0}} h1{{font-size:30px}}
        p{{color:#adbfba}} main{{display:grid;grid-template-columns:repeat({len(cells)},1fr);gap:16px;margin-top:20px}}
        section{{min-width:0}} h2{{font-size:19px;color:#a9f0cd}} img{{display:block;
        margin-top:9px;width:100%;border:1px solid #374742;border-radius:10px}}
      </style><h1>{escape(title)}</h1><p>{escape(intro)}</p><main>{''.join(cells)}</main>""")
    page.locator("img").last.evaluate("e => e.decode()")
    height = page.locator("main").bounding_box()["y"] + page.locator("main").bounding_box()["height"]
    page.screenshot(path=path, clip={"x": 0, "y": 0, "width": width, "height": round(height + 26)})


def capture(browser, root, figures, qa_dir):
    context = browser.new_context(viewport={"width": 650, "height": 780}, reduced_motion="reduce")
    first, second = context.new_page(), context.new_page()
    for sample in (first, second):
        sample.goto(root + DEMO)
        preset(sample, 360)
    second.locator("#follow").uncheck()
    send(first)
    send(second)

    def shot(page, heading):
        box = page.locator(".stream-chat")
        sample = f"{page.locator(STATE).get_attribute('data-state').upper()} · {round(distance(page))} px from bottom"
        return (heading, sample, box.screenshot())

    progress(first, 1750)
    check_phase(first, "streaming")
    within_bottom(first)
    enabled = shot(first, "Follow enabled")
    progress(second, 1750)
    check_phase(second, "streaming")
    assert position(second) <= 2 and distance(second) >= 100
    disabled = shot(second, "Follow disabled")
    first.close()
    second.close()

    reader = context.new_page()
    reader.goto(root + DEMO)
    reader.locator("#follow").check()
    preset(reader, 360)
    send(reader)
    overflow(reader, 170)
    preset(reader, 75)
    within_bottom(reader)
    check_phase(reader, "streaming")
    following = shot(reader, "1. Following")
    reader.locator(VIEW).focus()
    reader.keyboard.press("PageUp")
    check_state(reader, "paused")
    frames(reader, 14)
    hold = position(reader)
    progress(reader, count(reader) + 90)
    near_same(position(reader), hold)
    paused = shot(reader, "2. Page Up pauses follow")
    reader.keyboard.press("End")
    check_state(reader, "following")
    within_bottom(reader)
    check_phase(reader, "streaming")
    resumed = shot(reader, "3. End resumes follow")
    if figures:
        panels(context.new_page(), "Figure 1 · Follow enabled vs. follow disabled",
               "The same scripted reply is still streaming in both browser captures.",
               [enabled, disabled], figures / "figure-1.png")
        panels(context.new_page(), "Figure 2 · Pause and resume live follow",
               "One live reply. The saved preference stays on across all three captures.",
               [following, paused, resumed], figures / "figure-2.png")
    context.close()
    if qa_dir:
        for name, dimensions, options in (
            ("desktop", {"width": 1280, "height": 900}, {}),
            ("mobile", {"width": 390, "height": 844}, {"is_mobile": True, "has_touch": True}),
        ):
            page = browser.new_page(viewport=dimensions, **options)
            page.goto(root + DEMO)
            page.screenshot(path=qa_dir / f"streaming-{name}.png")
            page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", default="chrome", choices=["chrome", "msedge", "chromium"])
    parser.add_argument("--figures", type=Path, help="Optional directory for the two comparison PNGs")
    parser.add_argument("--qa-dir", type=Path, help="Optional directory for visual QA screenshots")
    args = parser.parse_args()
    for path in (args.figures, args.qa_dir):
        if path:
            path.mkdir(parents=True, exist_ok=True)
    failures = []
    with local_gallery() as root, sync_playwright() as playwright:
        with playwright.chromium.launch(channel=args.channel, ignore_default_args=["--hide-scrollbars"]) as browser:
            print(f"{args.channel} {browser.version} · desktop 1280×900, narrow 900×740 / 860×685, mobile emulation 390×844", flush=True)
            for case in (core, disabled_and_persistence, lifecycle, simulated_visibility, keyboard_and_selection, layouts,
                         test_scrollbar, mobile, navigation):
                config = {"viewport": {"width": 1280, "height": 900}}
                if case is mobile:
                    config.update(viewport={"width": 390, "height": 844}, is_mobile=True,
                                  has_touch=True, device_scale_factor=2, reduced_motion="reduce")
                context = browser.new_context(**config)
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
                try:
                    assert page.goto(root + DEMO).ok
                    if case is navigation:
                        navigation(page, root, args.qa_dir)
                    else:
                        case(page)
                    assert not errors, errors
                    print(f"PASS {case.__name__}", flush=True)
                except Exception:
                    failures.append(case.__name__)
                    print(f"FAIL {case.__name__} · phase={page.locator(PHASE).get_attribute('data-phase', timeout=1000) if page.locator(PHASE).count() else 'unavailable'}", flush=True)
                    traceback.print_exc()
                    if errors:
                        print(errors, flush=True)
                finally:
                    context.close()
            if not failures and (args.figures or args.qa_dir):
                capture(browser, root, args.figures, args.qa_dir)
                print("PASS evidence capture", flush=True)
    if failures:
        raise SystemExit(f"Failed cases: {', '.join(failures)}")


if __name__ == "__main__":
    main()
