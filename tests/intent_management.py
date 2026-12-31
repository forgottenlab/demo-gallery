"""Browser regression for the static intent-management demo."""

import argparse
import contextlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import traceback

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
DEMO = "demos/intent-management/"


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


def fresh(page, root, lang="en"):
    page.goto(root + DEMO + "?case=startup")
    page.evaluate(
        """(lang) => {
          localStorage.setItem('demo-gallery:language', lang);
          localStorage.removeItem('demo-gallery:intent-management:v2');
        }""",
        lang,
    )
    page.reload()
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "confirmed")


def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")


def authorization(page):
    return page.locator("#execution-authorization").inner_text()


def core(page):
    expect(page).to_have_title("Dynamic Intent & Context Management · Demo Gallery")
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")
    expect(page.locator("#active-version")).to_have_text("v1")
    expect(page.locator("#pointer-goal")).to_have_attribute("data-drift", "false")
    pointer = page.locator("#pointer-goal").inner_text()
    target = page.locator("#pointer-target").inner_text()
    assert pointer != target and target not in pointer, (pointer, target)
    assert "v1" in pointer
    expect(page.locator("#runtime-legend [data-runtime-option='blocked']")).not_to_have_attribute("aria-current", "true")
    expect(page.locator("#runtime-legend [data-runtime-option='complete']")).not_to_have_attribute("aria-current", "true")
    expect(page.locator("#pause-confirmed")).to_be_disabled()
    auth = authorization(page)

    page.locator('#priority-order [data-priority="marker"] button[data-detail="up"]').click()
    expect(page.locator("#priority-order li").first).to_have_attribute("data-priority", "marker")
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")

    page.locator("#finding-select").select_option("marker")
    page.locator('.intent-finding button[data-detail="reassess"]').click()
    expect(page.locator('#task-impact [data-task="repeat"]')).to_have_attribute("data-impact", "blocked")
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")
    expect(page.locator("#execution-authorization")).to_have_text(auth)

    page.locator("#finding-select").select_option("sample")
    page.locator('[data-suggestion] button[data-action="dismiss"]').click()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")


def governance(page):
    auth = authorization(page)
    page.locator("#propose-reassessment").click()
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "reassessment")
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
    expect(page.locator("#pause-result")).to_have_attribute("data-runtime-paused", "false")
    expect(page.locator("#approved-lock")).to_be_visible()
    expect(page.locator("#preview-current")).to_contain_text("Verify the reported startup slowdown.")
    expect(page.locator("#preview-proposed")).to_have_attribute("data-intent", "measurement")
    expect(page.locator("#preview-evidence")).to_be_visible()
    expect(page.locator("#pause-failed")).to_be_disabled()

    page.locator("#pause-request").click()
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "pauseRequested")
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
    expect(page.locator("#pause-result")).to_contain_text("stays Active")

    for control, result in (("#pause-failed", "failed"), ("#pause-unknown", "unknown"), ("#pause-unconfirmed", "unconfirmed")):
        page.locator(control).click()
        expect(page.locator("#pause-result")).to_have_attribute("data-pause", result)
        expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
        expect(page.locator("#pause-result")).to_have_attribute("data-runtime-paused", "false")
        expect(page.locator("#pause-result")).to_contain_text("stays Active")
        expect(page.locator("#pause-result")).not_to_contain_text("Paused")
        expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")

    page.locator("#pause-confirmed").click()
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "paused")
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "awaiting")
    expect(page.locator("#pause-result")).to_contain_text("Paused")
    expect(page.locator("#active-version")).to_have_text("v1")
    expect(page.locator("#execution-authorization")).to_have_text(auth)

    page.locator("#finding-select").select_option("hypothesis")
    page.locator('.intent-finding button[data-action="priority"]').click()
    expect(page.locator('#priority-order [data-priority="hypothesis"]')).to_be_visible()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")

    page.locator("#decide-revise").click()
    expect(page.locator("#revision-current")).to_contain_text("Verify the reported startup slowdown.")
    expect(page.locator("#revision-proposed")).to_contain_text("before measurement")
    expect(page.locator("#revision-evidence")).to_be_visible()
    page.locator("#revision-reason").fill("Matched sample")
    page.locator("#revision-form button[type=submit]").click()
    expect(page.locator("#intent-dialog")).to_be_hidden()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "measurement")
    expect(page.locator("#active-version")).to_have_text("v2")
    expect(page.locator("#active-version")).to_have_attribute("data-origin", "approved")
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "paused")
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "confirmed")
    expect(page.locator("#revision-record")).to_have_attribute("data-recorded", "true")
    expect(page.locator("#pause-result")).to_have_attribute("data-runtime-paused", "true")
    expect(page.locator("#pause-result")).to_contain_text("remains Paused")
    expect(page.locator("#pause-result")).not_to_contain_text("is Active")
    expect(page.locator("#execution-authorization")).to_have_text(auth)
    expect(page.locator("#pointer-target")).to_have_attribute("data-version", "2")
    page.locator("#revision-history > summary").click()
    page.locator("#revision-2 > summary").click()
    expect(page.locator('[data-revision-record="2"]')).to_be_visible()
    page.locator("#governance-log > summary").click()
    expect(page.locator('#governance-decisions [data-decision="revise"]')).to_be_visible()

    page.locator("#resume-runtime").click()
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "measurement")
    expect(page.locator("#execution-authorization")).to_have_text(auth)


def stale_and_archive(page, root):
    fresh(page, root)
    auth = authorization(page)
    page.locator("#propose-reassessment").click()
    page.locator('button[data-action="prepare"]').click()
    expect(page.locator("#revision-current")).to_be_visible()
    page.locator("#revision-form button[type=submit]").click()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "chart")
    expect(page.locator("#active-version")).to_have_text("v2")
    expect(page.locator("#stale-proposal")).to_be_visible()
    expect(page.locator("#decide-keep")).to_be_disabled()
    expect(page.locator("#decide-archive")).to_be_disabled()
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
    expect(page.locator("#execution-authorization")).to_have_text(auth)
    page.locator("#dismiss-proposal").click()
    expect(page.locator("#stale-proposal")).to_have_count(0)
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "chart")

    fresh(page, root)
    page.locator("#propose-reassessment").click()
    page.locator("#decide-archive").click()
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "archived")
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "paused")
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")
    expect(page.locator("#archive-note")).to_contain_text("not marked Complete")
    expect(page.locator('button[data-action="prepare"]')).to_be_disabled()
    expect(page.locator("#execution-authorization")).to_have_text(auth)


def persistence(page, root):
    fresh(page, root)
    page.locator("#propose-reassessment").click()
    page.reload()
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "reassessment")
    expect(page.locator("#runtime-state")).to_have_attribute("data-runtime", "active")
    page.locator('button[data-action="reset"]').click()
    page.locator("#reset-form button[type=submit]").click()
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "confirmed")
    page.reload()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "confirmed")
    page.evaluate(
        """() => localStorage.setItem('demo-gallery:intent-management:v1', JSON.stringify({selected:'scope', priorities:['trend']}))"""
    )
    page.reload()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")
    expect(page.locator("#priority-order li")).to_have_count(2)


def languages(page, root):
    fresh(page, root)
    page.locator("#propose-reassessment").click()
    page.locator("#pause-request").click()
    page.locator("#pause-failed").click()
    page.locator("#lang").click()
    expect(page.locator("html")).to_have_attribute("lang", "zh-CN")
    expect(page.locator("#governance-title")).to_contain_text("治理")
    expect(page.locator("#runtime-state")).to_contain_text("进行中")
    expect(page.locator("#pause-result")).to_contain_text("进行中")
    expect(page.locator("#pause-result")).to_contain_text("不会把执行显示为已停止")
    expect(page.locator("#pause-result")).not_to_contain_text("已暂停")
    expect(page.locator("#active-goal")).to_contain_text("核验报告中的启动变慢")
    expect(page.locator("#sources-title")).to_have_text("资料来源")
    page.locator("#lang").click()
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(page.locator("#governance-title")).to_contain_text("Pointer, runtime, and governance")
    boundaries = page.locator("#governance-boundaries")
    expect(boundaries).to_contain_text("not claimed to be more reliable", use_inner_text=False)
    expect(boundaries).to_contain_text("not a Codex authorization mechanism", use_inner_text=False)
    expect(boundaries).to_contain_text("must not display runtime as stopped", use_inner_text=False)
    expect(boundaries).to_contain_text("not observed Codex behavior", use_inner_text=False)
    expect(page.locator("#pause-result")).to_contain_text("stays Active")


def keyboard_and_layout(page, root):
    fresh(page, root)
    assert not overflow(page), "desktop overflow before interaction"
    page.locator("a.skip").focus()
    expect(page.locator("a.skip")).to_be_visible()
    page.keyboard.press("Enter")
    expect(page.locator("#main")).to_be_focused()
    page.locator("#propose-reassessment").focus()
    page.keyboard.press("Enter")
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "reassessment")
    page.locator("#decide-revise").focus()
    page.keyboard.press("Enter")
    expect(page.locator("#revision-form")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#intent-dialog")).to_be_hidden()
    expect(page.locator("#active-goal")).to_have_attribute("data-intent", "investigate")
    assert not overflow(page), "desktop overflow after proposal"
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator("#decide-archive").scroll_into_view_if_needed()
    expect(page.locator("#decide-archive")).to_be_visible()
    expect(page.locator("#runtime-state")).to_be_visible()
    assert not overflow(page), "mobile overflow"
    page.set_viewport_size({"width": 1280, "height": 900})


def navigation(page, root):
    response = page.goto(root)
    assert response.ok
    link = page.locator('a[href="./demos/intent-management/"]')
    expect(link).to_be_visible()
    link.click()
    expect(page).to_have_url(root + DEMO)
    expect(page.locator("#demo-topic")).to_have_attribute("href", "../../#human-guided-conversation-management")
    expect(page.get_by_role("link", name="Gallery", exact=True)).to_be_visible()
    page.locator("#demo-topic").click()
    expect(page).to_have_url(root + "#human-guided-conversation-management")
    demo = page.goto(root + DEMO)
    assert demo.ok
    assets = page.goto(root + "demos/intent-management/intent.css")
    assert assets.ok


def search_flow(page, root, figures):
    def shot(name):
        if figures:
            figures.mkdir(exist_ok=True, parents=True)
            page.screenshot(path=figures / (name + ".png"), full_page=True)

    def press(action):
        page.locator("#search-" + action).click()

    page.goto(root + DEMO)
    expect(page).to_have_title("Dynamic Intent & Context Management · Demo Gallery")
    expect(page.locator("#search-goal")).to_contain_text("within 200 ms")
    assert page.evaluate("localStorage.length") == 0
    expect(page.locator("#search-baseline")).to_contain_text("80 ms")
    expect(page.locator("#search-acceptance")).not_to_contain_text("80 ms")
    expect(page.locator(".search-preview")).to_contain_text("Not started")
    expect(page.locator(".search-hint")).to_contain_text("Run all")
    shot("first-after")
    assert not overflow(page)
    press("finish")
    expect(page.locator("#search-writer")).to_contain_text("R1")
    shot("conflict-b")
    for scenario in "ABC":
        for strategy in ("id", "text"):
            page.select_option("#search-scenario", scenario)
            page.select_option("#search-strategy", strategy)
            press("rewind")
            press("finish")
            conflict = strategy == "text" and scenario != "A"
            writer = 1 if conflict else 2 if scenario == "A" else 3
            expect(page.locator("#search-writer")).to_contain_text(f"R{writer}")
            latest = 2 if scenario == "A" else 3
            expect(page.locator("#search-latency")).to_contain_text(f"R{latest} · 120 ms")
            expect(page.locator("#search-writer")).to_have_text(f"R{writer} · {240 if conflict else 120} ms")
            if conflict:
                expect(page.locator("#search-delay")).to_have_text("200 ms")
            else:
                expect(page.locator("#search-delay")).to_have_count(0)
            expect(page.locator(".search-preview")).not_to_contain_text("80 ms")
            expect(page.locator(".search-preview .negative")).to_have_count(
                0 if not conflict else 2 if scenario == "B" else 1)
            assert not overflow(page)
    expect(page.locator("#search-choices")).to_contain_text("Same content, wrong writer")
    full = page.locator(".search-preview").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    press("rewind")
    page.locator("#search-step").focus()
    for i in range(6):
        page.keyboard.press("Enter")
        expect(page.locator("#search-step")).to_be_focused()
        expect(page.locator(".search-events li")).to_have_count(i + 1)
        if i < 5:
            last = page.locator(".search-events li").last.bounding_box()
            assert 0 <= last["y"] and last["y"] + last["height"] <= 844
        if i >= 3:
            expect(page.locator("#search-writer")).to_contain_text("R1" if i == 5 else "R3")
    assert page.locator(".search-preview").inner_text() == full
    for width in (390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        result, choices, timeline = [page.locator(".search-" + item).bounding_box()
                                     for item in ("preview", "choices", "timeline")]
        assert result["y"] < choices["y"] < timeline["y"] and not overflow(page)
        page.locator("#search-rewind").focus()
        page.keyboard.press("Tab")
        expect(page.locator("#search-keep")).to_be_focused()
    page.set_viewport_size({"width": 1280, "height": 900})
    assert page.locator(".search-timeline").bounding_box()["x"] < page.locator(".search-preview").bounding_box()["x"]
    shot("control-en")
    page.locator("#lang").click()
    expect(page.locator("#search-choices")).to_contain_text("内容相同")
    page.set_viewport_size({"width": 390, "height": 844})
    shot("mobile-conflict-zh")
    page.set_viewport_size({"width": 1280, "height": 900})
    press("skip")
    expect(page.locator("#search-evidence summary")).to_contain_text("1")
    for choice in ("decline", "later", "cancel"):
        press("review")
        press(choice)
        expect(page.locator("#search-goal")).to_have_text("在 200 ms 内显示搜索结果。")
    press("keep")
    press("reject")
    press("review")
    expect(page.locator("#search-diff")).to_be_focused()
    expect(page.locator("#search-diff")).to_contain_text("候选")
    shot("review-zh")
    page.locator("#search-approve").focus()
    page.keyboard.press("Enter")
    page.reload()
    expect(page.locator("#search-goal")).to_contain_text("旧请求不得覆盖")
    expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", "pending")
    expect(page.locator("#search-run")).to_have_text("历史回放 · Revision 1")
    expect(page.locator("#search-choices")).to_contain_text("保存验证结果")
    page.locator('a[href*="conversation-continuation"]').click()
    expect(page.locator("#brief-checks")).not_to_contain_text("120 ms")
    expect(page.locator("#brief-history")).to_contain_text("240 ms")
    page.go_back()
    page.locator("#search-evidence summary").click()
    expect(page.locator("#search-evidence")).to_contain_text("目标版本不同")
    expect(page.locator(".search-record")).to_have_count(2)
    shot("revision-zh")
    press("finish")
    expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", "fail")
    expect(page.locator("#search-run")).to_have_text("本次回放 · Revision 2")
    press("keep")
    expect(page.locator(".search-record").last).to_contain_text("不计入 · 写入来源错误")
    expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", "fail")
    press("compare")
    expect(page.locator("#search-writer")).to_contain_text("R3")
    press("keep")
    expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", "pass")
    expect(page.locator("#search-evidence")).to_contain_text("构建版本不同")
    shot("accepted-zh")
    page.set_viewport_size({"width": 390, "height": 844})
    assert not overflow(page), "search mobile overflow"
    shot("mobile-zh")
    page.locator('a[href*="conversation-continuation"]').click()
    expect(page).to_have_url(root + "demos/conversation-continuation/?case=search")
    expect(page.locator("#flow-title")).to_contain_text("模拟接续")
    expect(page.locator("#brief-checks")).to_contain_text("R3 · 120 ms")
    expect(page.locator("#brief-history")).to_contain_text("R1 · 240 ms")
    expect(page.locator("#brief-history")).to_contain_text("R3 → R2 → R1")
    page.locator("#windows-case summary").click()
    for term in ("80 ms", "R1", "R3", "已否决", "新鲜度", "不授予工具权限", "父环境", "Verifier", "退出 0"):
        expect(page.locator("#flow")).to_contain_text(term)
    assert not overflow(page), "handoff mobile overflow"
    page.set_viewport_size({"width": 1280, "height": 900})
    shot("handoff-zh")
    page.locator("#lang").click()
    expect(page.locator("#flow")).to_contain_text("Text-only matching rejected")
    page.locator('a[href*="intent-management/?case=search"]').click()
    page.go_back()
    expect(page.locator("#flow-title")).to_contain_text("Simulated handoff")
    page.go_forward()
    expect(page.locator("#search-goal")).to_contain_text("correct results")
    page.locator('a[href="?case=startup"]').click()
    page.locator('button[data-action="reset"]').click()
    page.locator("#reset-form button[type=submit]").click()
    page.locator("#propose-reassessment").click()
    page.locator('a[href="?case=search"]').click()
    page.set_viewport_size({"width": 320, "height": 760})
    expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", "pass")
    assert not overflow(page), "320px overflow"
    press("reset")
    page.locator('#search-reset-form [type="submit"]').click()
    expect(page.locator("#search-goal")).to_have_text("Show search results within 200 ms.")
    page.locator('a[href="?case=startup"]').click()
    expect(page.locator("#active-version")).to_have_text("v1")
    expect(page.locator("#governance-state")).to_have_attribute("data-governance", "reassessment")
    page.goto(root + "demos/conversation-continuation/")
    page.locator('[data-action="linked-start"]').click()
    page.locator('[data-action="confirm"]').click()
    page.locator('[data-source]').first.click()
    expect(page.locator("#source-access")).to_be_visible()


def handoff_coverage(page, root, captures):
    def capture(selector, name):
        if captures:
            captures.mkdir(exist_ok=True, parents=True)
            page.locator(selector).screenshot(path=captures / (name + ".png"))

    def act(name):
        page.locator("#search-" + name).click()

    def stored():
        return page.evaluate("JSON.parse(localStorage.getItem('demo-gallery:intent-management:v2')).search")

    brief = root + "demos/conversation-continuation/?case=search"
    page.goto(root + DEMO)
    page.select_option("#search-scenario", "C")
    for action in ("finish", "reject", "review", "approve", "keep"):
        act(action)
    page.reload()
    page.locator("#search-evidence summary").click()
    expect(page.locator(".search-record").last).to_contain_text("Ran under Rev 1 · Saved during Rev 2")
    expect(page.locator(".search-record").first).not_to_contain_text("Saved during")
    page.locator("#lang").click()
    expect(page.locator(".search-record").last).to_contain_text("执行于 Rev 1 · 保存于 Rev 2")
    capture("#search-evidence", "late-save")
    act("compare")
    page.goto(brief)
    expect(page.locator('[data-case="C"]')).to_have_attribute("data-status", "unsaved")
    page.goto(root + DEMO)
    page.locator("#search-keep").focus()
    page.keyboard.press("Enter")
    saved = stored()
    for scenario, verdict in (("C", "pass"), ("B", "pending"), ("C", "pass")):
        page.select_option("#search-scenario", scenario)
        expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", verdict)
        page.locator('a[href*="conversation-continuation"]').click()
        expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", verdict)
        expect(page.locator('[data-case="C"]')).to_have_attribute("data-status", "pass")
        expect(page.locator('[data-case="B"]')).to_have_attribute("data-status", "noRecord")
        expect(page.locator("#brief-history")).to_contain_text("保存于 Rev 2")
        expect(page.locator("#flow")).not_to_contain_text("下一项待验证场景")
        page.go_back()
    act("finish")
    act("keep")
    assert stored()["saved"] == saved["saved"]
    page.evaluate("""() => {
      const key = 'demo-gallery:intent-management:v2';
      const state = JSON.parse(localStorage.getItem(key));
      state.search.saved.forEach(record => delete record.savedRevision);
      localStorage.setItem(key, JSON.stringify(state));
    }""")
    page.reload()
    expect(page.locator("#search-acceptance")).to_have_attribute("data-verdict", "pass")
    page.goto(brief)
    expect(page.locator("#brief-history")).to_contain_text("保存版本未知")
    legacy = stored()
    page.goto(brief + "&fixture=bc")
    expect(page.locator("#brief-history")).to_contain_text("执行于 Rev 1 · 保存于 Rev 2")
    expect(page.locator("#flow")).to_contain_text("下一项待验证场景 · B")
    expect(page.locator("#case-coverage")).to_contain_text("A 非必做")
    capture("#flow", "brief")
    page.locator("#lang").click()
    expect(page.locator("#flow")).to_contain_text("Next case to verify · B")
    capture("#case-coverage", "coverage")
    for width in (390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        assert not overflow(page)
        if width == 390:
            capture("#brief-checks", "mobile")
        page.locator("#search-evidence summary").focus()
        page.keyboard.press("Enter")
        assert not overflow(page)
    assert stored() == legacy


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", default="chrome", choices=["chrome", "msedge", "chromium"])
    parser.add_argument("--figures", type=Path)
    parser.add_argument("--handoff-captures", type=Path)
    args = parser.parse_args()
    failures = []
    with local_gallery() as root, sync_playwright() as playwright:
        with playwright.chromium.launch(channel=args.channel, args=["--no-sandbox", "--disable-dev-shm-usage"]) as browser:
            print(f"{args.channel} {browser.version}", flush=True)
            cases = (
                ("core", core),
                ("governance", governance),
                ("stale_and_archive", lambda page: stale_and_archive(page, root)),
                ("persistence", lambda page: persistence(page, root)),
                ("languages", lambda page: languages(page, root)),
                ("keyboard_and_layout", lambda page: keyboard_and_layout(page, root)),
                ("navigation", lambda page: navigation(page, root)),
                ("search_flow", lambda page: search_flow(page, root, args.figures)),
                ("handoff_coverage", lambda page: handoff_coverage(page, root, args.handoff_captures)),
            )
            for name, case in cases:
                context = browser.new_context(viewport={"width": 1280, "height": 900})
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("console", lambda message: errors.append(message.text) if message.type in ("error", "warning") else None)
                try:
                    if name not in {"navigation", "search_flow", "handoff_coverage"}:
                        fresh(page, root)
                    case(page)
                    assert not errors, errors
                    print(f"PASS {name}", flush=True)
                except Exception:
                    failures.append(name)
                    print(f"FAIL {name}", flush=True)
                    traceback.print_exc()
                finally:
                    context.close()
    if failures:
        raise SystemExit(f"failed: {', '.join(failures)}")
    print("intent browser checks passed")


if __name__ == "__main__":
    main()
